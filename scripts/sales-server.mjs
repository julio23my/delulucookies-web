#!/usr/bin/env node
/**
 * Servidor HTTP ligero (sin dependencias) para persistir registros de ventas en data/ventas.json.
 * Escucha en 127.0.0.1:3001 y es proxied por Nginx en /api/ventas.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SALES_FILE = path.join(DATA_DIR, 'ventas.json');
const PORT = Number(process.env.SALES_PORT) || 3001;

async function ensureSalesFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(SALES_FILE);
  } catch {
    await fs.writeFile(SALES_FILE, '[]\n', 'utf8');
  }
}

async function readSales() {
  await ensureSalesFile();
  try {
    const raw = await fs.readFile(SALES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeSales(sales) {
  await ensureSalesFile();
  await fs.writeFile(SALES_FILE, JSON.stringify(sales, null, 2) + '\n', 'utf8');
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
    if (req.method === 'POST' && urlPath === '/api/bcv/refresh') {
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

    if (req.method === 'GET' && urlPath === '/api/ventas') {
      const ventas = await readSales();
      return sendJson(res, 200, { ok: true, ventas });
    }

    if (req.method === 'POST' && urlPath === '/api/ventas') {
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
      const montoBs = Number((montoUsd * tasaBcv).toFixed(2));
      const nuevaVenta = {
        id: uuid,
        uuid,
        timestamp: now.toISOString(),
        fecha: fechaVe,
        hora: horaVe,
        fechaHoraExacta: `${fechaVe} ${horaVe}`,
        montoUsd: Number(montoUsd.toFixed(2)),
        tasaBcv: Number(tasaBcv.toFixed(2)),
        montoBs,
        pagoEnDolares,
        tipoDolares,
        ultimos4Digitos: rawDigits || null,
        nota: typeof data.nota === 'string' && data.nota.trim() ? data.nota.trim() : null,
      };

      const ventas = await readSales();
      const updated = [nuevaVenta, ...ventas];
      await writeSales(updated);

      return sendJson(res, 201, { ok: true, venta: nuevaVenta, ventas: updated });
    }

    if (req.method === 'DELETE' && urlPath.startsWith('/api/ventas/')) {
      const id = decodeURIComponent(urlPath.slice('/api/ventas/'.length));
      const ventas = await readSales();
      const updated = ventas.filter((v) => v.id !== id && v.uuid !== id);
      await writeSales(updated);
      return sendJson(res, 200, { ok: true, ventas: updated });
    }

    return sendJson(res, 404, { ok: false, error: 'Ruta no encontrada' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message || 'Error interno' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Delulu sales server escuchando en http://127.0.0.1:${PORT}`);
});
