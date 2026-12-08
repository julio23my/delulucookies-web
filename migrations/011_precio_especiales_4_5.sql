-- Migración 011: Actualizar precio vigente de Ediciones Especiales a $4.5 sin alterar ventas pasadas

UPDATE precios
SET activo = 0, updated_at = datetime('now')
WHERE producto_id IN (SELECT id FROM productos WHERE categoria = 'especiales')
  AND activo = 1;

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m011-' || id, id, 4.5, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'especiales';
