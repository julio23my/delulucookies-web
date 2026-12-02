#!/usr/bin/env node
/**
 * Servidor HTTP ligero con SQLite (node:sqlite) y autenticación JWT (HS256)
 * para la calculadora BCV, usuarios y registro de ventas en data/ventas.db.
 * Escucha en 127.0.0.1:3001 y es proxied por Nginx en /api/.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const MIGRATIONS_DIR = path.join(ROOT_DIR, 'migrations');
const DB_PATH = path.join(DATA_DIR, 'ventas.db');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'ventas.json');
const SECRET_PATH = path.join(DATA_DIR, '.jwt-secret');
const PORT = Number(process.env.SALES_PORT) || 3001;
const JWT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

fsSync.mkdirSync(DATA_DIR, { recursive: true });

function getOrCreateJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET;
  }
  try {
    if (fsSync.existsSync(SECRET_PATH)) {
      const existing = fsSync.readFileSync(SECRET_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
    // Genera uno nuevo
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fsSync.writeFileSync(SECRET_PATH, generated + '\n', { mode: 0o600 });
  return generated;
}

const JWT_SECRET = getOrCreateJwtSecret();

// ============================================================================
// BASE DE DATOS SQLITE + CONTROL DE MIGRACIONES (migrations/*.sql)
// ============================================================================
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS _migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    applied_at TEXT NOT NULL
  );
`);

function runMigrations() {
  if (!fsSync.existsSync(MIGRATIONS_DIR)) return;
  const files = fsSync
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const checkStmt = db.prepare('SELECT 1 FROM _migrations WHERE name = ?');
  const recordStmt = db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)');

  for (const file of files) {
    if (checkStmt.get(file)) continue;
    const sql = fsSync.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    db.exec('BEGIN;');
    try {
      db.exec(sql);
      recordStmt.run(file, new Date().toISOString());
      db.exec('COMMIT;');
      console.log(`Migración aplicada: ${file}`);
    } catch (err) {
      db.exec('ROLLBACK;');
      throw new Error(`Error aplicando migración ${file}: ${err.message}`);
    }
  }
}

runMigrations();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash).split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// Semilla inicial de usuario administrador si no existe ninguno
const userCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM usuarios').get();
if (userCountRow.cnt === 0) {
  const adminUser = (process.env.DELULU_ADMIN_USER || 'delulu').trim().toLowerCase();
  const adminPass = process.env.DELULU_ADMIN_PASS || 'Delulu2026!';
  const adminId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO usuarios (id, username, display_name, password_hash, role, active, created_at)
     VALUES (?, ?, ?, ?, 'admin', 1, ?)`
  ).run(adminId, adminUser, 'Administrador', hashPassword(adminPass), new Date().toISOString());
  console.log(`Usuario inicial creado: "${adminUser}"`);
}

// Migración automática de ventas previas en data/ventas.json si la tabla está vacía
const salesCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM ventas').get();
if (salesCountRow.cnt === 0 && fsSync.existsSync(LEGACY_JSON_PATH)) {
  try {
    const raw = fsSync.readFileSync(LEGACY_JSON_PATH, 'utf8');
    const legacy = JSON.parse(raw);
    if (Array.isArray(legacy) && legacy.length > 0) {
      const insertStmt = db.prepare(
        `INSERT OR IGNORE INTO ventas
         (id, uuid, timestamp, fecha, hora, fecha_hora_exacta, monto_usd, tasa_bcv, monto_bs, pago_en_dolares, tipo_dolares, ultimos_4_digitos, nota, usuario_id, usuario_nombre)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const v of legacy) {
        const id = v.uuid || v.id || crypto.randomUUID();
        const fecha = v.fecha || '';
        const hora = v.hora || '';
        insertStmt.run(
          id,
          v.uuid || id,
          v.timestamp || new Date().toISOString(),
          fecha,
          hora,
          v.fechaHoraExacta || `${fecha} ${hora}`.trim(),
          Number(v.montoUsd) || 0,
          Number(v.tasaBcv) || 0,
          Number(v.montoBs) || 0,
          v.pagoEnDolares ? 1 : 0,
          v.tipoDolares || null,
          v.ultimos4Digitos || null,
          v.nota || null,
          v.usuarioId || null,
          v.usuarioNombre || null
        );
      }
      console.log(`Migradas ${legacy.length} ventas desde ventas.json a SQLite.`);
    }
  } catch (err) {
    console.warn('No se pudo migrar ventas.json:', err.message);
  }
}

// Semilla inicial de productos y precios si la tabla productos está vacía
const productsCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM productos').get();
if (productsCountRow.cnt === 0) {
  const nowIso = new Date().toISOString();
  const INITIAL_PRODUCTS = [
    // Clásicas
    { id: 'choco-chip-golden', nombre: 'Choco Butter', categoria: 'clasicas', tipo: 'galleta', descripcion: 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal maldon.', imagen: '/images/cookie-classic.jpg', precioUsd: 4, orden: 1 },
    { id: 'gingerbread', nombre: 'Navidad', categoria: 'clasicas', tipo: 'galleta', descripcion: 'Galleta especiada estilo gingerbread, chips de chocolate blanco, y sal maldon.', imagen: '/images/hero-cookies.jpg', precioUsd: 4, orden: 2 },
    { id: 'oreo', nombre: 'Oreo', categoria: 'clasicas', tipo: 'galleta', descripcion: 'Galleta de Oreo, chips de chocolate, chips de chocolate blanco y trozos de Oreo.', imagen: '/images/cookie-classic.jpg', precioUsd: 4, orden: 3 },
    // Rellenas
    { id: 'lotus', nombre: 'Lotus', categoria: 'rellenas', tipo: 'galleta', descripcion: 'Galleta de vainilla, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.', imagen: '/images/cookie-classic.jpg', precioUsd: 4.5, orden: 4 },
    { id: 'choco-mani', nombre: 'Reese’s', categoria: 'rellenas', tipo: 'galleta', descripcion: 'Galleta de chocolate 100%, chips de chocolate, rellena de mantequilla de maní, y sal maldon.', imagen: '/images/hero-cookies.jpg', precioUsd: 4.5, orden: 5 },
    { id: 'choco-chip-nutella', nombre: 'Nutella', categoria: 'rellenas', tipo: 'galleta', descripcion: 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas, y sal maldon.', imagen: '/images/cookie-classic.jpg', precioUsd: 4.5, orden: 6 },
    // Ediciones Especiales
    { id: 'cruasan-de-almendras', nombre: 'Almendra', categoria: 'especiales', tipo: 'galleta', badge: 'Sabor de la semana', descripcion: 'Galleta almendrada, rellena de crema densa a base de almendras, y almendras fileteadas.', imagen: '/images/cookie-box.jpg', precioUsd: 5, orden: 7 },
    { id: 'pistacho', nombre: 'Pistacho', categoria: 'especiales', tipo: 'galleta', descripcion: 'Galleta de vainilla, chips de chocolate blanco, rellena de pistacho, y sal maldon.', imagen: '/images/cookie-pistachio.jpg', precioUsd: 5, orden: 8 },
    { id: 'choco-lotus', nombre: 'Choco Lotus', categoria: 'especiales', tipo: 'galleta', descripcion: 'Galleta de chocolate, chips de chocolate, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.', imagen: '/images/hero-cookies.jpg', precioUsd: 5, orden: 9 },
    { id: 'red-velvet', nombre: 'Red Velvet', categoria: 'especiales', tipo: 'galleta', descripcion: 'Galleta red velvet, chips de chocolate blanco, rellena de crema, y sal maldon.', imagen: '/images/cookie-classic.jpg', precioUsd: 5, orden: 10 },
    { id: 'chocolate-dubai', nombre: 'Chocolate Dubai', categoria: 'especiales', tipo: 'galleta', descripcion: 'Galleta de chocolate, chips de chocolate, rellena de pistacho con kadaif, y sal maldon.', imagen: '/images/hero-cookies.jpg', precioUsd: 5, orden: 11 },
    // Presentaciones (cajas con precio)
    { id: 'caja-navidena', nombre: 'Caja Navideña', categoria: 'presentaciones', tipo: 'caja', descripcion: '4 galletas: Navidad, Choco Butter, Nutella + Sabor de la semana.', imagen: '/images/cookie-box.jpg', precioUsd: 15, orden: 12 },
    { id: 'caja-nueva-york', nombre: 'Caja Nueva York', categoria: 'presentaciones', tipo: 'caja', descripcion: '4 galletas: Oreo, Lotus, Reese’s + Sabor de la semana.', imagen: '/images/cookie-classic.jpg', precioUsd: 15, orden: 13 },
    // Servicios
    { id: 'delivery', nombre: 'Delivery', categoria: 'servicios', tipo: 'servicio', descripcion: 'Servicio de envío / delivery.', imagen: null, orden: 14 },
  ];

  const insertProd = db.prepare(
    `INSERT INTO productos (id, slug, nombre, categoria, descripcion, imagen, tipo, badge, activo, orden, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
  );
  const insertPrice = db.prepare(
    `INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
     VALUES (?, ?, ?, 'USD', 1, ?, ?)`
  );

  db.exec('BEGIN;');
  try {
    for (const p of INITIAL_PRODUCTS) {
      insertProd.run(
        p.id,
        p.id,
        p.nombre,
        p.categoria,
        p.descripcion || null,
        p.imagen || null,
        p.tipo,
        p.badge || null,
        p.orden,
        nowIso,
        nowIso
      );
      if (typeof p.precioUsd === 'number' && p.precioUsd > 0) {
        insertPrice.run(crypto.randomUUID(), p.id, p.precioUsd, nowIso, nowIso);
      }
    }
    db.exec('COMMIT;');
    console.log(`Sembrados ${INITIAL_PRODUCTS.length} productos iniciales en SQLite.`);
  } catch (err) {
    db.exec('ROLLBACK;');
    console.warn('Error sembrando productos:', err.message);
  }
}

// ============================================================================
// JWT HS256 (sin dependencias externas)
// ============================================================================
function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function signJwt(payload) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + JWT_TTL_SECONDS,
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload?.exp || Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function requireAuth(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const decoded = verifyJwt(token);
  if (!decoded) {
    sendJson(res, 401, { ok: false, error: 'Sesión inválida o expirada. Inicia sesión.' });
    return null;
  }
  const user = db
    .prepare('SELECT id, username, display_name, role, active FROM usuarios WHERE id = ?')
    .get(decoded.sub);
  if (!user || !user.active) {
    sendJson(res, 401, { ok: false, error: 'Usuario inactivo o no encontrado.' });
    return null;
  }
  return {
    id: user.id,
    username: user.username,
    name: user.display_name,
    role: user.role,
  };
}

function mapSaleRow(row, productosMap) {
  return {
    id: row.id,
    uuid: row.uuid,
    timestamp: row.timestamp,
    fecha: row.fecha,
    hora: row.hora,
    fechaHoraExacta: row.fecha_hora_exacta,
    montoUsd: row.monto_usd,
    tasaBcv: row.tasa_bcv,
    montoBs: row.monto_bs,
    pagoEnDolares: Boolean(row.pago_en_dolares),
    tipoDolares: row.tipo_dolares,
    ultimos4Digitos: row.ultimos_4_digitos,
    nota: row.nota,
    usuarioId: row.usuario_id,
    usuarioNombre: row.usuario_nombre,
    productos: (productosMap && productosMap.get(row.id)) || [],
  };
}

function listAllSales() {
  const rows = db.prepare('SELECT * FROM ventas ORDER BY timestamp DESC').all();
  const prodRows = db
    .prepare('SELECT venta_id, producto_id, producto_nombre, cantidad FROM venta_productos')
    .all();
  const productosMap = new Map();
  for (const pr of prodRows) {
    if (!productosMap.has(pr.venta_id)) {
      productosMap.set(pr.venta_id, []);
    }
    productosMap.get(pr.venta_id).push({
      id: pr.producto_id,
      nombre: pr.producto_nombre,
      cantidad: pr.cantidad,
    });
  }
  return rows.map((r) => mapSaleRow(r, productosMap));
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '').split('?')[0];

  try {
    // =========================================================================
    // AUTH ENDPOINTS
    // =========================================================================
    if (req.method === 'POST' && urlPath === '/api/auth/login') {
      const rawBody = await readRequestBody(req);
      const data = JSON.parse(rawBody || '{}');
      const username = String(data.username || '').trim().toLowerCase();
      const password = String(data.password || '');

      if (!username || !password) {
        return sendJson(res, 400, { ok: false, error: 'Ingresa usuario y contraseña.' });
      }

      const user = db
        .prepare('SELECT * FROM usuarios WHERE username = ?')
        .get(username);

      if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { ok: false, error: 'Usuario o contraseña incorrectos.' });
      }

      const token = signJwt({
        sub: user.id,
        username: user.username,
        name: user.display_name,
        role: user.role,
      });

      return sendJson(res, 200, {
        ok: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.display_name,
          role: user.role,
        },
      });
    }

    if (req.method === 'GET' && urlPath === '/api/auth/me') {
      const user = requireAuth(req, res);
      if (!user) return;
      return sendJson(res, 200, { ok: true, user });
    }

    // =========================================================================
    // GESTIÓN DE USUARIOS (solo admin)
    // =========================================================================
    if (req.method === 'GET' && urlPath === '/api/users') {
      const user = requireAuth(req, res);
      if (!user) return;
      if (user.role !== 'admin') {
        return sendJson(res, 403, { ok: false, error: 'Acceso restringido a administradores.' });
      }
      const users = db
        .prepare('SELECT id, username, display_name, role, active, created_at FROM usuarios ORDER BY created_at ASC')
        .all();
      return sendJson(res, 200, { ok: true, users });
    }

    if (req.method === 'POST' && urlPath === '/api/users') {
      const user = requireAuth(req, res);
      if (!user) return;
      if (user.role !== 'admin') {
        return sendJson(res, 403, { ok: false, error: 'Acceso restringido a administradores.' });
      }
      const rawBody = await readRequestBody(req);
      const data = JSON.parse(rawBody || '{}');
      const username = String(data.username || '').trim().toLowerCase();
      const displayName = String(data.displayName || '').trim() || username;
      const password = String(data.password || '');
      const role = data.role === 'admin' ? 'admin' : 'staff';

      if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'El usuario debe tener 3-32 caracteres (letras, números, . _ -).',
        });
      }
      if (password.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'La contraseña debe tener al menos 6 caracteres.',
        });
      }

      const existing = db.prepare('SELECT id FROM usuarios WHERE username = ?').get(username);
      if (existing) {
        return sendJson(res, 409, { ok: false, error: 'Ese usuario ya existe.' });
      }

      const newId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO usuarios (id, username, display_name, password_hash, role, active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`
      ).run(newId, username, displayName, hashPassword(password), role, new Date().toISOString());

      const users = db
        .prepare('SELECT id, username, display_name, role, active, created_at FROM usuarios ORDER BY created_at ASC')
        .all();
      return sendJson(res, 201, { ok: true, users });
    }

    // =========================================================================
    // PRODUCTOS Y PRECIOS SQLITE
    // =========================================================================
    if (req.method === 'GET' && urlPath === '/api/productos') {
      const productos = db
        .prepare(
          `SELECT p.*, pr.precio_usd AS precio_usd, pr.moneda AS moneda
           FROM productos p
           LEFT JOIN precios pr ON pr.producto_id = p.id AND pr.activo = 1
           WHERE p.activo = 1
           ORDER BY p.orden ASC, p.nombre ASC`
        )
        .all();
      return sendJson(res, 200, { ok: true, productos });
    }

    if (req.method === 'POST' && urlPath === '/api/productos') {
      const user = requireAuth(req, res);
      if (!user) return;
      if (user.role !== 'admin') {
        return sendJson(res, 403, { ok: false, error: 'Acceso restringido a administradores.' });
      }
      const rawBody = await readRequestBody(req);
      const data = JSON.parse(rawBody || '{}');
      const nombre = String(data.nombre || '').trim();
      const categoria = String(data.categoria || 'clasicas').trim();
      const slug = String(data.slug || nombre)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      if (!nombre || !slug) {
        return sendJson(res, 400, { ok: false, error: 'Nombre de producto requerido.' });
      }

      const nowIso = new Date().toISOString();
      const existing = db.prepare('SELECT id FROM productos WHERE slug = ?').get(slug);
      const prodId = existing ? existing.id : slug;

      if (existing) {
        db.prepare(
          `UPDATE productos SET nombre = ?, categoria = ?, descripcion = ?, imagen = ?, tipo = ?, badge = ?, updated_at = ? WHERE id = ?`
        ).run(
          nombre,
          categoria,
          data.descripcion || null,
          data.imagen || null,
          data.tipo || 'galleta',
          data.badge || null,
          nowIso,
          prodId
        );
      } else {
        db.prepare(
          `INSERT INTO productos (id, slug, nombre, categoria, descripcion, imagen, tipo, badge, activo, orden, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
        ).run(
          prodId,
          slug,
          nombre,
          categoria,
          data.descripcion || null,
          data.imagen || null,
          data.tipo || 'galleta',
          data.badge || null,
          Number(data.orden) || 99,
          nowIso,
          nowIso
        );
      }

      if (data.precioUsd !== undefined && data.precioUsd !== null && Number(data.precioUsd) > 0) {
        db.prepare('UPDATE precios SET activo = 0, updated_at = ? WHERE producto_id = ?').run(nowIso, prodId);
        db.prepare(
          `INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
           VALUES (?, ?, ?, 'USD', 1, ?, ?)`
        ).run(crypto.randomUUID(), prodId, Number(data.precioUsd), nowIso, nowIso);
      }

      const productos = db
        .prepare(
          `SELECT p.*, pr.precio_usd AS precio_usd, pr.moneda AS moneda
           FROM productos p
           LEFT JOIN precios pr ON pr.producto_id = p.id AND pr.activo = 1
           WHERE p.activo = 1
           ORDER BY p.orden ASC, p.nombre ASC`
        )
        .all();
      return sendJson(res, 200, { ok: true, productos });
    }

    // =========================================================================
    // BCV REFRESH (protegido por JWT)
    // =========================================================================
    if (req.method === 'POST' && urlPath === '/api/bcv/refresh') {
      const user = requireAuth(req, res);
      if (!user) return;
      const scriptPath = path.join(ROOT_DIR, 'scripts', 'update-bcv-rate.mjs');
      await execFileAsync(process.execPath, [scriptPath], { cwd: ROOT_DIR, timeout: 15000 });
      const publicJson = path.join(ROOT_DIR, 'public', 'bcv-rate.json');
      const distDir = path.join(ROOT_DIR, 'dist');
      try {
        await fs.access(distDir);
        await fs.copyFile(publicJson, path.join(distDir, 'bcv-rate.json'));
      } catch {
        // dist no existe aún
      }
      const raw = await fs.readFile(publicJson, 'utf8');
      const payload = JSON.parse(raw);
      return sendJson(res, 200, { ok: true, ...payload });
    }

    // =========================================================================
    // VENTAS SQLITE (protegido por JWT)
    // =========================================================================
    if (req.method === 'GET' && urlPath === '/api/ventas') {
      const user = requireAuth(req, res);
      if (!user) return;
      return sendJson(res, 200, { ok: true, ventas: listAllSales() });
    }

    if (req.method === 'POST' && urlPath === '/api/ventas') {
      const user = requireAuth(req, res);
      if (!user) return;

      const rawBody = await readRequestBody(req);
      const data = JSON.parse(rawBody || '{}');
      const montoUsd = Number(data.montoUsd);
      const tasaBcv = Number(data.tasaBcv);

      if (!montoUsd || Number.isNaN(montoUsd) || montoUsd <= 0) {
        return sendJson(res, 400, { ok: false, error: 'Monto en USD inválido' });
      }
      if (!tasaBcv || Number.isNaN(tasaBcv) || tasaBcv <= 0) {
        return sendJson(res, 400, { ok: false, error: 'Tasa BCV inválida' });
      }

      const rawDigits = String(data.ultimos4Digitos ?? '').replace(/\D/g, '');
      if (rawDigits && rawDigits.length !== 4) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Los últimos dígitos deben ser exactamente 4 números o dejarse vacío',
        });
      }

      const ALLOWED_USD_TYPES = ['Efectivo', 'Binance', 'Zelle', 'PayPal'];
      const pagoEnDolares = Boolean(data.pagoEnDolares);
      let tipoDolares = null;
      if (pagoEnDolares) {
        if (!ALLOWED_USD_TYPES.includes(data.tipoDolares)) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Tipo de dólares inválido (Efectivo, Binance, Zelle o PayPal)',
          });
        }
        tipoDolares = data.tipoDolares;
      }

      const now = new Date();
      const fechaVe = now.toLocaleDateString('es-VE', {
        timeZone: 'America/Caracas',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const horaVe = now.toLocaleTimeString('es-VE', {
        timeZone: 'America/Caracas',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });

      const uuid = crypto.randomUUID();
      const montoBs = pagoEnDolares ? 0 : Number((montoUsd * tasaBcv).toFixed(2));
      const fechaHoraExacta = `${fechaVe} ${horaVe}`;
      const nota = typeof data.nota === 'string' && data.nota.trim() ? data.nota.trim() : null;
      const productosSeleccionados = Array.isArray(data.productos)
        ? data.productos
            .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim())
            .map((p) => ({
              id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : null,
              nombre: p.nombre.trim(),
              cantidad: Math.max(1, Math.floor(Number(p.cantidad) || 1)),
            }))
        : [];

      db.exec('BEGIN;');
      try {
        db.prepare(
          `INSERT INTO ventas
           (id, uuid, timestamp, fecha, hora, fecha_hora_exacta, monto_usd, tasa_bcv, monto_bs, pago_en_dolares, tipo_dolares, ultimos_4_digitos, nota, usuario_id, usuario_nombre)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          uuid,
          uuid,
          now.toISOString(),
          fechaVe,
          horaVe,
          fechaHoraExacta,
          Number(montoUsd.toFixed(2)),
          Number(tasaBcv.toFixed(2)),
          montoBs,
          pagoEnDolares ? 1 : 0,
          tipoDolares,
          rawDigits || null,
          nota,
          user.id,
          user.name
        );

        if (productosSeleccionados.length > 0) {
          const insertVp = db.prepare(
            `INSERT INTO venta_productos (id, venta_id, producto_id, producto_nombre, cantidad)
             VALUES (?, ?, ?, ?, ?)`
          );
          const getStockStmt = db.prepare('SELECT id, nombre, stock FROM productos WHERE id = ?');
          const updateStockStmt = db.prepare(
            'UPDATE productos SET stock = ?, updated_at = ? WHERE id = ?'
          );
          const insertMovStmt = db.prepare(
            `INSERT INTO inventario_movimientos
             (id, producto_id, producto_nombre, delta, stock_anterior, stock_nuevo, motivo, usuario_id, usuario_nombre, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );

          for (const prod of productosSeleccionados) {
            insertVp.run(crypto.randomUUID(), uuid, prod.id, prod.nombre, prod.cantidad);
            if (prod.id) {
              const row = getStockStmt.get(prod.id);
              if (row && Number(row.stock) > 0) {
                const prevStock = Number(row.stock);
                const nextStock = Math.max(0, prevStock - prod.cantidad);
                updateStockStmt.run(nextStock, now.toISOString(), prod.id);
                insertMovStmt.run(
                  crypto.randomUUID(),
                  prod.id,
                  row.nombre,
                  nextStock - prevStock,
                  prevStock,
                  nextStock,
                  'Venta registrada',
                  user.id,
                  user.name,
                  now.toISOString()
                );
              }
            }
          }
        }
        db.exec('COMMIT;');
      } catch (txErr) {
        db.exec('ROLLBACK;');
        throw txErr;
      }

      const ventas = listAllSales();
      const venta = ventas[0];
      return sendJson(res, 201, { ok: true, venta, ventas });
    }

    if (req.method === 'DELETE' && urlPath.startsWith('/api/ventas/')) {
      const user = requireAuth(req, res);
      if (!user) return;
      const id = decodeURIComponent(urlPath.slice('/api/ventas/'.length));
      const nowIso = new Date().toISOString();

      db.exec('BEGIN;');
      try {
        const saleRow = db.prepare('SELECT id FROM ventas WHERE id = ? OR uuid = ?').get(id, id);
        if (saleRow) {
          const vpRows = db
            .prepare('SELECT producto_id, producto_nombre, cantidad FROM venta_productos WHERE venta_id = ?')
            .all(saleRow.id);
          const getStockStmt = db.prepare('SELECT id, nombre, stock FROM productos WHERE id = ?');
          const updateStockStmt = db.prepare(
            'UPDATE productos SET stock = ?, updated_at = ? WHERE id = ?'
          );
          const insertMovStmt = db.prepare(
            `INSERT INTO inventario_movimientos
             (id, producto_id, producto_nombre, delta, stock_anterior, stock_nuevo, motivo, usuario_id, usuario_nombre, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );

          for (const vp of vpRows) {
            if (!vp.producto_id) continue;
            const pRow = getStockStmt.get(vp.producto_id);
            if (pRow) {
              const prevStock = Number(pRow.stock || 0);
              const nextStock = prevStock + Number(vp.cantidad || 0);
              updateStockStmt.run(nextStock, nowIso, vp.producto_id);
              insertMovStmt.run(
                crypto.randomUUID(),
                vp.producto_id,
                pRow.nombre,
                nextStock - prevStock,
                prevStock,
                nextStock,
                'Venta eliminada (reintegro)',
                user.id,
                user.name,
                nowIso
              );
            }
          }
        }

        db.prepare('DELETE FROM ventas WHERE id = ? OR uuid = ?').run(id, id);
        db.exec('COMMIT;');
      } catch (txErr) {
        db.exec('ROLLBACK;');
        throw txErr;
      }

      return sendJson(res, 200, { ok: true, ventas: listAllSales() });
    }

    // =========================================================================
    // INVENTARIO (protegido por JWT)
    // =========================================================================
    if (req.method === 'GET' && urlPath === '/api/inventario') {
      const user = requireAuth(req, res);
      if (!user) return;

      const productos = db
        .prepare(
          `SELECT p.id, p.nombre, p.categoria, p.tipo, p.stock, p.orden, p.updated_at, pr.precio_usd
           FROM productos p
           LEFT JOIN precios pr ON pr.producto_id = p.id AND pr.activo = 1
           WHERE p.activo = 1
           ORDER BY p.orden ASC, p.nombre ASC`
        )
        .all();
      const movimientos = db
        .prepare(
          `SELECT id, producto_id, producto_nombre, delta, stock_anterior, stock_nuevo, motivo, usuario_nombre, created_at
           FROM inventario_movimientos
           ORDER BY created_at DESC
           LIMIT 40`
        )
        .all();

      return sendJson(res, 200, { ok: true, productos, movimientos });
    }

    if (req.method === 'POST' && urlPath === '/api/inventario') {
      const user = requireAuth(req, res);
      if (!user) return;

      const rawBody = await readRequestBody(req);
      const data = JSON.parse(rawBody || '{}');
      const productoId = String(data.productoId || '').trim();
      const mode = data.mode === 'add' ? 'add' : 'set';
      const cantidad = Number(data.cantidad);
      const motivo =
        typeof data.motivo === 'string' && data.motivo.trim()
          ? data.motivo.trim()
          : mode === 'add'
            ? 'Ajuste rápido'
            : 'Conteo / actualización';

      if (!productoId || Number.isNaN(cantidad)) {
        return sendJson(res, 400, { ok: false, error: 'Datos de inventario inválidos.' });
      }

      const prod = db
        .prepare('SELECT id, nombre, stock FROM productos WHERE id = ? AND activo = 1')
        .get(productoId);
      if (!prod) {
        return sendJson(res, 404, { ok: false, error: 'Producto no encontrado.' });
      }

      const prevStock = Number(prod.stock || 0);
      const nextStock =
        mode === 'add'
          ? Math.max(0, Math.round(prevStock + cantidad))
          : Math.max(0, Math.round(cantidad));
      const delta = nextStock - prevStock;
      const nowIso = new Date().toISOString();

      db.exec('BEGIN;');
      try {
        db.prepare('UPDATE productos SET stock = ?, updated_at = ? WHERE id = ?').run(
          nextStock,
          nowIso,
          productoId
        );
        if (delta !== 0) {
          db.prepare(
            `INSERT INTO inventario_movimientos
             (id, producto_id, producto_nombre, delta, stock_anterior, stock_nuevo, motivo, usuario_id, usuario_nombre, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            productoId,
            prod.nombre,
            delta,
            prevStock,
            nextStock,
            motivo,
            user.id,
            user.name,
            nowIso
          );
        }
        db.exec('COMMIT;');
      } catch (txErr) {
        db.exec('ROLLBACK;');
        throw txErr;
      }

      const productos = db
        .prepare(
          `SELECT p.id, p.nombre, p.categoria, p.tipo, p.stock, p.orden, p.updated_at, pr.precio_usd
           FROM productos p
           LEFT JOIN precios pr ON pr.producto_id = p.id AND pr.activo = 1
           WHERE p.activo = 1
           ORDER BY p.orden ASC, p.nombre ASC`
        )
        .all();
      const movimientos = db
        .prepare(
          `SELECT id, producto_id, producto_nombre, delta, stock_anterior, stock_nuevo, motivo, usuario_nombre, created_at
           FROM inventario_movimientos
           ORDER BY created_at DESC
           LIMIT 40`
        )
        .all();

      return sendJson(res, 200, { ok: true, productos, movimientos });
    }

    return sendJson(res, 404, { ok: false, error: 'Ruta no encontrada' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message || 'Error interno' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Delulu sales SQLite + JWT server escuchando en http://127.0.0.1:${PORT}`);
});
