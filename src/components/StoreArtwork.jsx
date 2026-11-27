import React from 'react';

const BROWN = '#da8a41';
const RED = '#d32240';

/**
 * Ilustraciones minimalistas hechas a mano para Presentaciones (ambientes en marrón)
 * y Galletas (trazo fino en #d32240 y #da8a41 sobre fondo #fdfbf9).
 */
export default function StoreArtwork({ id, alt }) {
  const envProps = {
    viewBox: '0 0 120 120',
    fill: 'none',
    stroke: BROWN,
    strokeWidth: '1.45',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'to-art-svg',
    role: 'img',
    'aria-label': alt,
  };

  const cookieProps = {
    viewBox: '0 0 120 120',
    fill: 'none',
    stroke: RED,
    strokeWidth: '1.45',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'to-art-svg',
    role: 'img',
    'aria-label': alt,
  };

  switch (id) {
    // =========================================================================
    // AMBIENTES DE PRESENTACIONES (en tonos marrón #da8a41)
    // =========================================================================
    case 'caja-navidena':
      // Bosque navideño en tonos marrón
      return (
        <svg {...envProps}>
          {/* Estrellas y copos suaves */}
          <path d="M26 22 V28 M23 25 H29" />
          <path d="M92 20 V26 M89 23 H95" />
          <circle cx="44" cy="18" r="1.2" fill={BROWN} />
          <circle cx="74" cy="28" r="1.1" fill={BROWN} />
          <circle cx="18" cy="44" r="1" fill={BROWN} />
          <circle cx="102" cy="42" r="1" fill={BROWN} />
          {/* Luna creciente */}
          <path d="M84 18 C79 20 79 27 84 29 C77 30 74 23 79 18 C80.5 16.5 82.5 17 84 18 Z" />
          {/* Colinas nevadas de fondo */}
          <path d="M10 88 Q36 74 62 86 Q88 76 110 88" />
          <path d="M14 98 Q60 90 106 98" strokeDasharray="3 3" />
          {/* Pino central protagonista con estrella */}
          <path d="M60 22 L61.5 25 L65 25.5 L62.5 28 L63 31 L60 29.5 L57 31 L57.5 28 L55 25.5 L58.5 25 Z" />
          <path d="M60 33 L46 52 H54 L41 70 H51 L38 88 H82 L69 70 H79 L66 52 H74 Z" />
          <line x1="60" y1="88" x2="60" y2="96" />
          {/* Esferas / luces en el pino */}
          <circle cx="57" cy="48" r="1.5" fill={BROWN} />
          <circle cx="64" cy="60" r="1.5" fill={BROWN} />
          <circle cx="52" cy="74" r="1.5" fill={BROWN} />
          <circle cx="67" cy="79" r="1.5" fill={BROWN} />
          {/* Pino izquierdo */}
          <path d="M28 46 L18 63 H24 L15 78 H22 L14 90 H42 L34 78 H41 L32 63 H38 Z" />
          <line x1="28" y1="90" x2="28" y2="96" />
          {/* Pino derecho */}
          <path d="M92 48 L83 64 H88 L80 78 H86 L79 90 H105 L98 78 H104 L96 64 H101 Z" />
          <line x1="92" y1="90" x2="92" y2="96" />
        </svg>
      );

    case 'caja-nueva-york':
      // Skyline de Nueva York en tonos marrón
      return (
        <svg {...envProps}>
          {/* Estrellas nocturnas */}
          <path d="M24 22 V27 M21.5 24.5 H26.5" />
          <path d="M96 24 V29 M93.5 26.5 H98.5" />
          <circle cx="44" cy="20" r="1.1" fill={BROWN} />
          <circle cx="78" cy="18" r="1.1" fill={BROWN} />
          {/* Edificio izquierdo (brownstone / torre) */}
          <rect x="14" y="64" width="16" height="34" />
          <line x1="18" y1="70" x2="18" y2="92" strokeDasharray="2 3" />
          <line x1="26" y1="70" x2="26" y2="92" strokeDasharray="2 3" />
          {/* One World Trade / torre estilizada izquierda */}
          <path d="M33 98 V50 L37 44 H45 L49 50 V98" />
          <line x1="41" y1="30" x2="41" y2="44" />
          <line x1="41" y1="50" x2="41" y2="94" strokeDasharray="2 2.5" />
          {/* Empire State Building central */}
          <line x1="60" y1="15" x2="60" y2="27" />
          <path d="M56 36 V29 L60 27 L64 29 V36" />
          <rect x="52" y="36" width="16" height="62" />
          <rect x="49" y="54" width="3" height="44" />
          <rect x="68" y="54" width="3" height="44" />
          <line x1="57" y1="42" x2="57" y2="94" strokeDasharray="2 3" />
          <line x1="63" y1="42" x2="63" y2="94" strokeDasharray="2 3" />
          {/* Chrysler Building derecho */}
          <line x1="82" y1="26" x2="82" y2="35" />
          <path d="M76 52 C76 42 82 35 82 35 C82 35 88 42 88 52" />
          <path d="M78 48 Q82 44 86 48" />
          <rect x="74" y="52" width="16" height="46" />
          <line x1="82" y1="56" x2="82" y2="94" strokeDasharray="2 3" />
          {/* Edificio derecho */}
          <rect x="93" y="68" width="14" height="30" />
          <line x1="97" y1="74" x2="103" y2="74" />
          <line x1="97" y1="81" x2="103" y2="81" />
          <line x1="97" y1="88" x2="103" y2="88" />
          {/* Línea de suelo / horizonte */}
          <line x1="10" y1="98" x2="110" y2="98" />
        </svg>
      );

    case 'caja-especial':
      // Zona al aire libre de una cafetería en tonos marrón
      return (
        <svg {...envProps}>
          {/* Guirnalda de luces de terraza */}
          <path d="M14 22 Q40 31 60 22 Q80 31 106 22" />
          <circle cx="28" cy="26" r="1.6" />
          <circle cx="44" cy="27" r="1.6" />
          <circle cx="76" cy="27" r="1.6" />
          <circle cx="92" cy="26" r="1.6" />
          {/* Toldo rayado de cafetería */}
          <path d="M22 36 H98 L104 49 H16 Z" />
          <path d="M16 49 Q21.5 55 27 49 Q32.5 55 38 49 Q43.5 55 49 49 Q54.5 55 60 49 Q65.5 55 71 49 Q76.5 55 82 49 Q87.5 55 93 49 Q98.5 55 104 49" />
          <line x1="34" y1="36" x2="31" y2="49" />
          <line x1="47" y1="36" x2="45" y2="49" />
          <line x1="60" y1="36" x2="60" y2="49" />
          <line x1="73" y1="36" x2="75" y2="49" />
          <line x1="86" y1="36" x2="89" y2="49" />
          {/* Mesa bistró central con taza humeante y platito */}
          <path d="M46 72 H74" />
          <line x1="60" y1="72" x2="60" y2="96" />
          <path d="M51 96 H69" />
          {/* Taza de café y vapor */}
          <path d="M55 64 H64 V69 C64 71 62 72 59.5 72 C57 72 55 71 55 69 Z" />
          <path d="M64 65.5 C66.5 65.5 66.5 68.5 64 68.5" />
          <path d="M58 61 C57 59 59 57 58 55" />
          <path d="M61.5 61 C60.5 59 62.5 57 61.5 55" />
          {/* Silla bistró izquierda */}
          <path d="M24 66 V96" />
          <path d="M24 79 H39 V96" />
          <path d="M24 66 C24 62 29 62 29 66" />
          {/* Silla bistró derecha */}
          <path d="M96 66 V96" />
          <path d="M96 79 H81 V96" />
          <path d="M96 66 C96 62 91 62 91 66" />
          {/* Maceta decorativa */}
          <path d="M12 86 H20 L18.5 96 H13.5 Z" />
          <path d="M16 86 C13 80 13 76 16 74 C19 76 19 80 16 86 Z" />
          {/* Suelo de terraza */}
          <line x1="10" y1="96" x2="110" y2="96" />
        </svg>
      );

    // =========================================================================
    // GALLETAS (estilo trazo fino hecho a mano en #d32240 y detalles #da8a41)
    // =========================================================================
    case 'choco-chip-golden':
      // Galleta chocolate chip de beurre noisette
      return (
        <svg {...cookieProps}>
          {/* Destellos de beurre noisette */}
          <path d="M22 26 V32 M19 29 H25" stroke={BROWN} />
          <circle cx="96" cy="28" r="1.4" fill={BROWN} stroke={BROWN} />
          {/* Silueta orgánica de galleta gruesa estilo NYC */}
          <path d="M60 22 C76 21 91 29 96 44 C101 58 98 76 85 87 C73 97 51 99 36 91 C22 83 18 65 22 48 C26 32 42 23 60 22 Z" />
          {/* Grietas de horneado artesanal */}
          <path d="M30 46 Q36 51 32 58" stroke={BROWN} />
          <path d="M84 48 Q79 54 84 61" stroke={BROWN} />
          <path d="M52 84 Q59 80 66 85" stroke={BROWN} />
          {/* Chips de chocolate */}
          <circle cx="45" cy="43" r="4.5" />
          <circle cx="72" cy="40" r="3.8" />
          <circle cx="60" cy="60" r="5" />
          <circle cx="42" cy="69" r="4.2" />
          <circle cx="76" cy="71" r="4" />
          {/* Chips de chocolate blanco */}
          <circle cx="58" cy="36" r="2.6" stroke={BROWN} />
          <circle cx="34" cy="57" r="2.5" stroke={BROWN} />
          <circle cx="79" cy="54" r="2.5" stroke={BROWN} />
          {/* Cristales de sal marina */}
          <polygon points="51,49 53.5,51.5 51,54 48.5,51.5" stroke={BROWN} />
          <polygon points="64,74 66.5,76.5 64,79 61.5,76.5" stroke={BROWN} />
        </svg>
      );

    case 'gingerbread':
      // Galleta chocolate chip de gingerbread
      return (
        <svg {...cookieProps}>
          {/* Estrellas de especias */}
          <path d="M24 26 L26 30 L30 32 L26 34 L24 38 L22 34 L18 32 L22 30 Z" stroke={BROWN} />
          <circle cx="94" cy="26" r="1.4" fill={BROWN} stroke={BROWN} />
          {/* Silueta de galleta gruesa */}
          <path d="M59 23 C77 22 92 31 96 47 C100 63 94 81 80 90 C65 98 44 97 32 86 C20 75 18 55 25 40 C32 27 45 24 59 23 Z" />
          {/* Mini silueta de jengibre / especia en relieve en la galleta */}
          <circle cx="60" cy="46" r="5" stroke={BROWN} />
          <path d="M55 52 L48 55 M65 52 L72 55 M57 52 V65 L52 72 M63 52 V65 L68 72" stroke={BROWN} />
          {/* Chips de chocolate blanco */}
          <circle cx="41" cy="42" r="3.6" />
          <circle cx="77" cy="42" r="3.4" />
          <circle cx="37" cy="65" r="3.8" />
          <circle cx="80" cy="66" r="3.5" />
          <circle cx="59" cy="81" r="3.5" />
          {/* Cristales de sal y canela */}
          <polygon points="48,76 50.5,78.5 48,81 45.5,78.5" stroke={BROWN} />
          <circle cx="71" cy="79" r="1.2" fill={RED} />
        </svg>
      );

    case 'oreo':
      // Galleta chocolate chip de cookies and cream
      return (
        <svg {...cookieProps}>
          <circle cx="24" cy="28" r="1.3" fill={BROWN} stroke={BROWN} />
          <path d="M94 26 V31 M91.5 28.5 H96.5" stroke={BROWN} />
          {/* Silueta de galleta */}
          <path d="M58 22 C76 21 91 30 96 45 C101 61 95 79 81 89 C67 98 46 97 33 87 C20 77 18 57 24 42 C30 28 44 23 58 22 Z" />
          {/* Trozo de galleta Oreo incrustado arriba */}
          <g transform="rotate(-14 54 44)">
            <rect x="41" y="37" width="26" height="14" rx="3" />
            <line x1="41" y1="44" x2="67" y2="44" stroke={BROWN} strokeWidth="2.2" />
            <circle cx="48" cy="40.5" r="1" fill={RED} />
            <circle cx="54" cy="40.5" r="1" fill={RED} />
            <circle cx="60" cy="40.5" r="1" fill={RED} />
          </g>
          {/* Chips de chocolate y chocolate blanco */}
          <circle cx="37" cy="61" r="4.2" />
          <circle cx="75" cy="54" r="4.5" />
          <circle cx="59" cy="68" r="3.8" stroke={BROWN} />
          <circle cx="44" cy="79" r="3.5" stroke={BROWN} />
          <circle cx="73" cy="76" r="4" />
          {/* Migajas de Oreo */}
          <polygon points="35,44 38,46 36,49 33,47" />
          <polygon points="62,82 65,84 63,87 60,85" />
        </svg>
      );

    case 'lotus':
      // Galleta chocolate chip de Lotus Biscoff
      return (
        <svg {...cookieProps}>
          <path d="M22 28 V33 M19.5 30.5 H24.5" stroke={BROWN} />
          {/* Silueta de galleta gruesa */}
          <path d="M59 25 C77 24 91 33 96 48 C100 64 93 82 79 90 C65 98 44 97 32 86 C20 76 19 56 25 41 C32 28 45 26 59 25 Z" />
          {/* Galleta Lotus Biscoff asomando coronando el centro */}
          <g transform="rotate(10 60 44)">
            <path d="M44 30 Q49 28 54 30 Q59 28 64 30 Q69 28 74 30 Q76 35 74 40 Q76 45 74 50 Q69 52 64 50 Q59 52 54 50 Q49 52 44 50 Q42 45 44 40 Q42 35 44 30 Z" stroke={BROWN} fill="#fdfbf9" />
            <rect x="48" y="34" width="22" height="12" rx="1.5" stroke={BROWN} />
            <ellipse cx="59" cy="40" rx="5" ry="3" stroke={BROWN} />
          </g>
          {/* Hilo de crema de galletas derretida */}
          <path d="M36 59 C46 53 58 63 72 56 C78 53 84 58 84 62" stroke={BROWN} />
          {/* Chips de chocolate blanco y sal marina */}
          <circle cx="38" cy="72" r="4" />
          <circle cx="57" cy="77" r="4.2" />
          <circle cx="76" cy="73" r="3.8" />
          <polygon points="48,66 50.5,68.5 48,71 45.5,68.5" stroke={BROWN} />
        </svg>
      );

    case 'choco-mani':
      // Galleta chocolate chip de mantequilla de maní
      return (
        <svg {...cookieProps}>
          <circle cx="24" cy="28" r="1.3" fill={BROWN} stroke={BROWN} />
          <circle cx="94" cy="28" r="1.3" fill={BROWN} stroke={BROWN} />
          {/* Galleta de cacao oscuro */}
          <path d="M60 23 C78 22 92 31 96 47 C100 63 94 81 80 90 C65 98 44 97 32 86 C20 75 18 55 25 40 C32 27 45 24 60 23 Z" />
          {/* Centro cremoso de mantequilla de maní */}
          <path d="M44 55 C44 46 56 43 64 46 C73 48 76 58 72 66 C67 74 52 75 46 68 C42 63 43 58 44 55 Z" stroke={BROWN} />
          <path d="M51 57 Q59 53 66 59 Q60 65 52 62" stroke={BROWN} />
          {/* Chips de chocolate */}
          <circle cx="43" cy="39" r="3.8" />
          <circle cx="75" cy="39" r="4" />
          <circle cx="35" cy="64" r="3.6" />
          <circle cx="82" cy="64" r="3.8" />
          <circle cx="60" cy="82" r="4.2" />
          {/* Mini maní decorativo */}
          <path d="M77 77 C74 79 75 83 78 84 C77 86 79 89 82 88 C85 87 85 84 83 82 C85 80 84 76 80 76 Z" stroke={BROWN} fill="#fdfbf9" />
        </svg>
      );

    case 'choco-chip-nutella':
      // Galleta chocolate chip de crema de avellanas
      return (
        <svg {...cookieProps}>
          <path d="M92 24 V30 M89 27 H95" stroke={BROWN} />
          {/* Galleta dorada */}
          <path d="M59 23 C77 22 91 31 96 46 C100 62 94 80 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 24 59 23 Z" />
          {/* Remolino central relleno de crema de avellanas */}
          <path d="M43 57 C43 45 57 41 68 46 C77 50 78 63 70 70 C62 77 48 75 44 65 C43 62 43 59 43 57 Z" />
          <path d="M52 57 C54 51 64 51 66 57 C67 62 60 66 55 63" />
          {/* Chips de chocolate */}
          <circle cx="42" cy="39" r="3.8" />
          <circle cx="76" cy="40" r="3.8" />
          <circle cx="35" cy="64" r="3.8" />
          <circle cx="82" cy="66" r="3.8" />
          <circle cx="59" cy="82" r="4" />
          {/* Avellana entera pequeña al pie */}
          <path d="M29 79 C24 83 25 89 30 91 C35 90 37 84 33 80 Z" stroke={BROWN} fill="#fdfbf9" />
          <path d="M27 83 Q30 85 34 83" stroke={BROWN} />
        </svg>
      );

    case 'cruasan-de-almendras':
      // Galleta chocolate chip de almendras (Edición de la semana)
      return (
        <svg {...cookieProps}>
          {/* Destello de amaretto y almendras */}
          <path d="M24 25 L26 29 L30 31 L26 33 L24 37 L22 33 L18 31 L22 29 Z" stroke={BROWN} />
          <circle cx="94" cy="27" r="1.4" fill={BROWN} stroke={BROWN} />
          {/* Silueta de galleta gruesa */}
          <path d="M60 22 C77 21 91 30 96 46 C100 62 94 80 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 23 60 22 Z" />
          {/* Crema frangipane suave en el centro */}
          <path d="M44 57 Q52 49 60 55 Q68 61 76 54" stroke={BROWN} />
          {/* Almendras fileteadas encima */}
          <path d="M43 38 C49 32 58 35 54 44 C49 46 43 43 43 38 Z" stroke={BROWN} />
          <path d="M64 35 C71 31 78 36 73 44 C68 45 64 41 64 35 Z" stroke={BROWN} />
          <path d="M46 66 C52 60 61 64 56 73 C50 74 45 71 46 66 Z" stroke={BROWN} />
          <path d="M65 65 C72 61 79 67 74 75 C69 76 64 71 65 65 Z" stroke={BROWN} />
          {/* Chips de chocolate */}
          <circle cx="35" cy="54" r="3.6" />
          <circle cx="82" cy="53" r="3.6" />
          <circle cx="59" cy="82" r="4" />
        </svg>
      );

    case 'pistacho':
      // Galleta chocolate chip de crema de pistacho
      return (
        <svg {...cookieProps}>
          <path d="M24 26 V32 M21 29 H27" stroke={BROWN} />
          {/* Galleta */}
          <path d="M59 23 C77 22 91 31 96 46 C100 62 94 80 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 24 59 23 Z" />
          {/* Crema de pistacho en el centro */}
          <path d="M44 56 C46 47 58 44 67 48 C75 51 76 62 69 69 C61 75 48 73 45 64 Z" stroke={BROWN} />
          <path d="M53 58 C56 54 63 55 65 60" stroke={BROWN} />
          {/* Chips de chocolate blanco */}
          <circle cx="42" cy="40" r="3.5" />
          <circle cx="75" cy="41" r="3.5" />
          <circle cx="36" cy="64" r="3.5" />
          <circle cx="81" cy="64" r="3.5" />
          <circle cx="57" cy="82" r="3.8" />
          {/* Pistacho abierto en esquina inferior derecha */}
          <path d="M77 88 C71 84 71 74 77 69 C79 75 79 82 77 88 Z" stroke={BROWN} fill="#fdfbf9" />
          <path d="M77 88 C83 84 83 74 77 69" stroke={BROWN} />
        </svg>
      );

    case 'choco-lotus':
      // Galleta chocolate chip de choco Lotus Biscoff
      return (
        <svg {...cookieProps}>
          <circle cx="24" cy="27" r="1.4" fill={BROWN} stroke={BROWN} />
          <circle cx="95" cy="27" r="1.4" fill={BROWN} stroke={BROWN} />
          {/* Galleta de chocolate */}
          <path d="M59 24 C77 23 91 32 96 47 C100 63 94 81 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 25 59 24 Z" />
          {/* Cuadro de galleta Lotus encima */}
          <g transform="rotate(-10 58 45)">
            <path d="M43 33 Q48 31 53 33 Q58 31 63 33 Q68 31 73 33 Q75 38 73 43 Q75 48 73 53 Q68 55 63 53 Q58 55 53 53 Q48 55 43 53 Q41 48 43 43 Q41 38 43 33 Z" stroke={BROWN} fill="#fdfbf9" />
            <rect x="47" y="37" width="22" height="12" rx="1.5" stroke={BROWN} />
          </g>
          {/* Chips mixtos: chocolate oscuro (#d32240) y chocolate blanco (#da8a41) */}
          <circle cx="38" cy="60" r="4" />
          <circle cx="77" cy="58" r="4" />
          <circle cx="52" cy="76" r="4.2" />
          <circle cx="67" cy="73" r="3.4" stroke={BROWN} />
          <circle cx="38" cy="75" r="3.2" stroke={BROWN} />
        </svg>
      );

    case 'red-velvet':
      // Galleta chocolate chip de red velvet
      return (
        <svg {...cookieProps}>
          {/* Destellos */}
          <path d="M23 26 V32 M20 29 H26" />
          <path d="M95 26 V32 M92 29 H98" />
          {/* Galleta red velvet con borde texturizado */}
          <path d="M60 22 C77 21 91 30 96 46 C100 62 94 80 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 23 60 22 Z" />
          {/* Corazón / espiral suave de relleno crema en el centro */}
          <path d="M46 57 C46 47 56 44 62 49 C69 45 76 51 74 59 C72 68 60 74 60 74 C60 74 46 67 46 57 Z" stroke={BROWN} />
          {/* Chips de chocolate blanco */}
          <circle cx="43" cy="39" r="3.6" stroke={BROWN} />
          <circle cx="76" cy="40" r="3.6" stroke={BROWN} />
          <circle cx="36" cy="64" r="3.6" stroke={BROWN} />
          <circle cx="82" cy="65" r="3.6" stroke={BROWN} />
          <circle cx="59" cy="83" r="3.8" stroke={BROWN} />
          {/* Migas aterciopeladas */}
          <circle cx="57" cy="35" r="1.2" fill={RED} />
          <circle cx="46" cy="78" r="1.2" fill={RED} />
          <circle cx="72" cy="79" r="1.2" fill={RED} />
        </svg>
      );

    case 'chocolate-dubai':
    default:
      // Galleta chocolate chip de chocolate Dubai (pistacho con kadaif)
      return (
        <svg {...cookieProps}>
          <path d="M22 26 L24 30 L28 32 L24 34 L22 38 L20 34 L16 32 L20 30 Z" stroke={BROWN} />
          <circle cx="95" cy="27" r="1.3" fill={BROWN} stroke={BROWN} />
          {/* Galleta de chocolate */}
          <path d="M59 23 C77 22 91 31 96 46 C100 62 94 80 80 89 C66 98 45 97 32 86 C20 76 19 56 25 41 C31 28 45 24 59 23 Z" />
          {/* Relleno central de crema de pistacho con finas hebras de kadaif crujiente */}
          <path d="M41 56 C41 46 55 43 66 46 C77 49 79 62 71 69 C62 75 45 73 42 63 Z" stroke={BROWN} />
          {/* Hebras doradas de kadaif entrelazadas */}
          <path d="M46 54 Q54 49 62 55 Q68 59 73 54" stroke={BROWN} />
          <path d="M45 60 Q53 65 61 59 Q67 55 72 61" stroke={BROWN} />
          <path d="M49 65 Q58 68 68 64" stroke={BROWN} />
          {/* Chips de chocolate */}
          <circle cx="43" cy="38" r="3.8" />
          <circle cx="75" cy="39" r="3.8" />
          <circle cx="35" cy="64" r="3.6" />
          <circle cx="82" cy="66" r="3.8" />
          <circle cx="59" cy="82" r="4" />
        </svg>
      );
  }
}
