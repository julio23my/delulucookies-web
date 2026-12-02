-- Migración 007: Precios de Ediciones Especiales ($5) y descripción actualizada de Nutella

UPDATE productos
SET descripcion = 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas, y sal maldon.',
    updated_at = datetime('now')
WHERE id = 'choco-chip-nutella';

UPDATE precios
SET activo = 0, updated_at = datetime('now')
WHERE producto_id IN (SELECT id FROM productos WHERE categoria = 'especiales')
  AND activo = 1;

INSERT INTO precios (id, producto_id, precio_usd, moneda, activo, created_at, updated_at)
SELECT 'precio-m007-' || id, id, 5.0, 'USD', 1, datetime('now'), datetime('now')
FROM productos
WHERE categoria = 'especiales';
