-- Migración 003: Precios de galletas clásicas ($4) y rellenas ($4.5), y tabla venta_productos

UPDATE precios
SET activo = 0, updated_at = datetime('now')
WHERE producto_id IN (SELECT id FROM productos WHERE categoria IN ('clasicas', 'rellenas'))
  AND activo = 1;

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m003-' || id, id, 4.0, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'clasicas';

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m003-' || id, id, 4.5, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'rellenas';

CREATE TABLE IF NOT EXISTS venta_productos (
  id TEXT PRIMARY KEY,
  venta_id TEXT NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id TEXT REFERENCES productos(id) ON DELETE SET NULL,
  producto_nombre TEXT NOT NULL,
  cantidad INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_venta_productos_venta_id ON venta_productos(venta_id);
