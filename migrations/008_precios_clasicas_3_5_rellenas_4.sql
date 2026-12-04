-- Migración 008: Actualizar precios vigentes de Clásicas ($3.5) y Rellenas ($4) sin alterar ventas pasadas

UPDATE precios
SET activo = 0, updated_at = datetime('now')
WHERE producto_id IN (SELECT id FROM productos WHERE categoria IN ('clasicas', 'rellenas'))
  AND activo = 1;

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m008-' || id, id, 3.5, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'clasicas';

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m008-' || id, id, 4.0, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'rellenas';
