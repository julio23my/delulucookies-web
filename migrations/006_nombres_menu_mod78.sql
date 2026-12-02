-- Migración 006: Actualización de nombres y descripciones del menú (mod78)

UPDATE productos
SET nombre = 'Choco Butter',
    descripcion = 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal maldon.',
    updated_at = datetime('now')
WHERE id = 'choco-chip-golden';

UPDATE productos
SET nombre = 'Nutella',
    updated_at = datetime('now')
WHERE id = 'choco-chip-nutella';

UPDATE productos
SET descripcion = 'Galleta almendrada, rellena de crema densa a base de almendras, y almendras fileteadas.',
    updated_at = datetime('now')
WHERE id = 'cruasan-de-almendras';

UPDATE productos
SET descripcion = '4 galletas: Navidad, Choco Butter, Nutella + Sabor de la semana.',
    updated_at = datetime('now')
WHERE id = 'caja-navidena';

UPDATE productos
SET descripcion = '4 galletas: Oreo, Lotus, Reese’s + Sabor de la semana.',
    updated_at = datetime('now')
WHERE id = 'caja-nueva-york';

UPDATE productos
SET descripcion = REPLACE(descripcion, 'sal marina', 'sal maldon'),
    updated_at = datetime('now')
WHERE descripcion LIKE '%sal marina%';
