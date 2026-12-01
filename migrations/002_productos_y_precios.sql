-- Migración 002: Tablas de productos y precios para el catálogo y futuro control de caja

CREATE TABLE IF NOT EXISTS productos (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  descripcion TEXT,
  imagen TEXT,
  tipo TEXT NOT NULL DEFAULT 'galleta',
  badge TEXT,
  activo INTEGER NOT NULL DEFAULT 1,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS precios (
  id TEXT PRIMARY KEY,
  producto_id TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  precio_usd REAL NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'USD',
  activo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria, orden);
CREATE INDEX IF NOT EXISTS idx_precios_producto_id ON precios(producto_id, activo);
