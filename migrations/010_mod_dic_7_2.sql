-- Migración 010: Actualización mod-dic-7-2 (Dubai, Butter y Caja Navideña)

UPDATE productos
SET nombre = 'Dubai',
    descripcion = 'Galleta de chocolate 100%, chips de chocolate, rellena de pistacho y kadaif, y hojuelas de sal marina.',
    updated_at = datetime('now')
WHERE id = 'chocolate-dubai';

UPDATE productos
SET nombre = 'Butter',
    updated_at = datetime('now')
WHERE id = 'choco-chip-golden';

UPDATE productos
SET descripcion = '4 galletas: Navidad, Almendra, Nutella, Butter.',
    updated_at = datetime('now')
WHERE id = 'caja-navidena';
