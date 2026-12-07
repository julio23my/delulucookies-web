-- Migración 009: Actualización mod-dic-7 (Chocolate Dubai sabor de la semana, bajas de especiales, cajas y hojuelas de sal marina)

UPDATE productos
SET activo = 0, updated_at = datetime('now')
WHERE id IN ('pistacho', 'choco-lotus', 'red-velvet');

UPDATE productos
SET badge = 'sabor de la semana', orden = 7, updated_at = datetime('now')
WHERE id = 'chocolate-dubai';

UPDATE productos
SET badge = NULL, orden = 8, updated_at = datetime('now')
WHERE id = 'cruasan-de-almendras';

UPDATE productos
SET descripcion = '4 galletas: Navidad, Almendra, Nutella, Choco Butter.',
    updated_at = datetime('now')
WHERE id = 'caja-navidena';

UPDATE productos
SET descripcion = '4 galletas: Sabor de la semana, Oreo, Lotus, Reese’s.',
    updated_at = datetime('now')
WHERE id = 'caja-nueva-york';

UPDATE productos
SET descripcion = REPLACE(descripcion, 'sal maldon', 'hojuelas de sal marina'),
    updated_at = datetime('now')
WHERE descripcion LIKE '%sal maldon%';
