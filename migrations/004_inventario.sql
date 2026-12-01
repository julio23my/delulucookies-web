-- Migración 004: Control de inventario (existencias en productos y registro de movimientos)

ALTER TABLE productos ADD COLUMN stock INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS inventario_movimientos (
  id TEXT PRIMARY KEY,
  producto_id TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  producto_nombre TEXT NOT NULL,
  delta INTEGER NOT NULL,
  stock_anterior INTEGER NOT NULL,
  stock_nuevo INTEGER NOT NULL,
  motivo TEXT,
  usuario_id TEXT,
  usuario_nombre TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inv_mov_producto_id ON inventario_movimientos(producto_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_mov_created_at ON inventario_movimientos(created_at DESC);
