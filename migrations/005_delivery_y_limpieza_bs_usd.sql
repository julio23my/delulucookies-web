-- Migración 005: Agregar ítem Delivery y limpiar monto_bs en ventas pagadas en USD

INSERT OR IGNORE INTO productos (
  id, slug, nombre, categoria, descripcion, imagen, tipo, badge, activo, orden, created_at, updated_at, stock
)
VALUES (
  'delivery',
  'delivery',
  'Delivery',
  'servicios',
  'Servicio de envío / delivery.',
  NULL,
  'servicio',
  NULL,
  1,
  14,
  datetime('now'),
  datetime('now'),
  0
);

UPDATE ventas
SET monto_bs = 0
WHERE pago_en_dolares = 1 AND monto_bs != 0;
