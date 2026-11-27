// Configuración centralizada leída desde el archivo .env (delulucookies · Venezuela)
export const ENV_CONFIG = {
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '584242107505',
  whatsappDefaultMessage:
    import.meta.env.VITE_WHATSAPP_DEFAULT_MESSAGE ||
    '¡Hola DELULU! Me gustaría hacer un pedido de galletas recién horneadas.',
  brandName: import.meta.env.VITE_BRAND_NAME || 'delulucookies',
  brandTagline:
    import.meta.env.VITE_BRAND_TAGLINE ||
    'Delulu es una línea de galletas artesanales gorditas y absolutamente deliciosas, que nacen como reinterpretación de las famosas galletas de la ciudad de Nueva York.',
  brandHandle: import.meta.env.VITE_BRAND_HANDLE || '@delulucookies.ve',
  brandLocation:
    import.meta.env.VITE_BRAND_LOCATION ||
    'magia artesanal',
  instagramUrl:
    import.meta.env.VITE_INSTAGRAM_URL ||
    'https://www.instagram.com/delulucookies.ve/',
  tiktokUrl:
    import.meta.env.VITE_TIKTOK_URL || 'https://tiktok.com/@delulucookies.ve',
  mapsUrl: import.meta.env.VITE_MAPS_URL || 'https://maps.google.com',
  currencySymbol: import.meta.env.VITE_CURRENCY_SYMBOL || '$',
  bcvApiUrl:
    import.meta.env.VITE_BCV_API_URL || 'https://ve.dolarapi.com/v1/dolares/oficial',
  bcvFallbackRate: Number(import.meta.env.VITE_BCV_FALLBACK_RATE) || 896.12,
  loopVideoUrl: import.meta.env.VITE_LOOP_VIDEO_URL || '/images/delulu-video.mp4',
};

// Configuración única de Caja Delulu (4 galletas variadas a escoger)
export const BOX_DELULU_CONFIG = {
  id: 'caja-delulu',
  name: 'Caja Delulu',
  desc: 'Caja de 4 galletas a escoger del menú ¡Ármala tú mismo!',
  size: 4,
  priceUsd: 14,
};

/**
 * Formatea un monto en USD hacia Dólares ($ USD) o Bolívares a tasa BCV (Bs.)
 */
export function formatCookiePrice(
  amountUsd,
  currencyMode = 'USD',
  bcvRate = ENV_CONFIG.bcvFallbackRate
) {
  const numUsd = Number(amountUsd) || 0;
  if (currencyMode === 'VES') {
    const amountVes = numUsd * (Number(bcvRate) || ENV_CONFIG.bcvFallbackRate);
    return `Bs. ${amountVes.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return Number.isInteger(numUsd) ? `$${numUsd}` : `$${numUsd.toFixed(2)}`;
}

/**
 * Devuelve ambas representaciones ($ USD y Bs. BCV) para los mensajes de WhatsApp
 */
export function formatDualPrice(amountUsd, bcvRate = ENV_CONFIG.bcvFallbackRate) {
  const usdStr = formatCookiePrice(amountUsd, 'USD', bcvRate);
  const vesStr = formatCookiePrice(amountUsd, 'VES', bcvRate);
  return `${usdStr} (${vesStr} BCV)`;
}

/**
 * Construye el enlace oficial de WhatsApp (api.whatsapp.com/send) con codificación UTF-8 limpia
 */
export function buildWhatsAppUrl(customMessage) {
  const cleanPhone = String(ENV_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  const rawMessage = customMessage || ENV_CONFIG.whatsappDefaultMessage;
  const normalizedMessage = String(rawMessage).normalize('NFC');
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
    normalizedMessage
  )}`;
}

/**
 * Evalúa si la tienda está Abierta (abierto) o Cerrada (cerrado) en horario 1:00 PM - 7:00 PM (Venezuela UTC-4)
 */
export function getStoreOpenStatus() {
  try {
    const now = new Date();
    const caracasTimeStr = now.toLocaleString('en-US', {
      timeZone: 'America/Caracas',
    });
    const caracasDate = new Date(caracasTimeStr);
    const day = caracasDate.getDay();
    const hour = caracasDate.getHours();

    const isOpen = hour >= 13 && hour < 19 && day !== 1;
    return {
      isOpen,
      label: isOpen ? 'abierto 1:00 pm - 7:00 pm' : 'cerrado · 1:00 pm - 7:00 pm',
    };
  } catch {
    return {
      isOpen: true,
      label: 'abierto 1:00 pm - 7:00 pm',
    };
  }
}

export const WEEKLY_EDITION_LABEL = 'Edición de la semana: Cruasán de Almendras';

// ============================================================================
// DATOS DEL MENÚ PRINCIPAL (#menu en la Home de delulucookies)
// ============================================================================
export const HOME_MENU_COOKIES = {
  blurb: 'Galletas estilo New York: gorditas y absolutamente deliciosas…',
  sections: [
    {
      title: 'Galletas Clásicas',
      items: [
        {
          id: 'choco-chip-golden',
          name: 'Choco Chip Golden',
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal marina.',
        },
        {
          id: 'gingerbread',
          name: 'Gingerbread',
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta de canela, jengibre, nuez moscada, chips de chocolate blanco, y sal marina.',
        },
        {
          id: 'oreo',
          name: 'Oreo',
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de Oreo, chips de chocolate, chips de chocolate blanco y trozos de Oreo.',
        },
      ],
    },
    {
      title: 'Galletas Rellenas',
      items: [
        {
          id: 'lotus',
          name: 'Lotus',
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de crema de galletas, y sal marina.',
        },
        {
          id: 'choco-mani',
          name: 'Choco Maní',
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta de chocolate 100%, chips de chocolate, rellena de mantequilla de maní, y sal marina.',
        },
        {
          id: 'choco-chip-nutella',
          name: 'Choco Chip Nutella',
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas.',
        },
      ],
    },
    {
      title: 'Ediciones Especiales',
      items: [
        {
          id: 'cruasan-de-almendras',
          name: 'Cruasán de Almendras',
          badge: 'edición de la semana',
          image: '/images/cookie-box.jpg',
          desc: 'Galleta de almendra, notas de amaretto, rellena de frangipane, y almendras fileteadas.',
        },
        {
          id: 'pistacho',
          name: 'Pistacho',
          image: '/images/cookie-pistachio.jpg',
          desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de pistacho, y sal marina.',
        },
        {
          id: 'choco-lotus',
          name: 'Choco Lotus',
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta de chocolate, chips de chocolate, chips de chocolate blanco, rellena de crema de galletas, y sal marina.',
        },
        {
          id: 'red-velvet',
          name: 'Red Velvet',
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta red velvet, chips de chocolate blanco, rellena de crema, y sal marina.',
        },
        {
          id: 'chocolate-dubai',
          name: 'Chocolate Dubai',
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta de chocolate, chips de chocolate, rellena de pistacho con kadaif, y sal marina.',
        },
      ],
    },
    {
      title: 'Presentaciones',
      subtitle: 'diciembre',
      items: [
        {
          id: 'caja-navidena',
          name: 'Caja Navideña',
          desc: '4 galletas: Gingerbread, Lotus, Choco Chip Nutella y Edición especial de la semana.',
          priceUsd: 14,
          showPrice: true,
        },
        {
          id: 'caja-nueva-york',
          name: 'Caja Nueva York',
          desc: '4 galletas: Choco Chip Golden, Oreo, Choco Maní y Edición especial de la semana.',
          priceUsd: 14,
          showPrice: true,
        },
        {
          id: 'caja-especial',
          name: 'Caja Especial',
          desc: '6 cake pops: ponqué de Butter Vainilla y cubierta de chocolate.',
          priceUsd: 10,
          showPrice: true,
        },
      ],
    },
  ],
};

// ============================================================================
// OPCIONES EXCLUSIVAS PARA EL MODAL DE REDIRECCIÓN (Sección "Galletas estilo NYC")
// ============================================================================
export const LINKHUB_FEATURED_COOKIES = [
  {
    id: 'choco-chip',
    name: 'Choco chip',
    image: '/images/cookie-classic.jpg',
  },
  {
    id: 'gingerbread',
    name: 'Gingerbread',
    image: '/images/hero-cookies.jpg',
  },
  {
    id: 'pistacho',
    name: 'Pistacho',
    image: '/images/cookie-pistachio.jpg',
  },
  {
    id: 'choco-avellana',
    name: 'Avellana',
    image: '/images/cookie-classic.jpg',
  },
];

// ============================================================================
// LISTA DE INGREDIENTES ("Los favoritos" — Inspiración Lavoratti)
// ============================================================================
export const INGREDIENTS_LIST = [
  { id: 'beurre-noisette', name: 'beurre noisette' },
  { id: 'sal-marina', name: 'sal marina' },
  { id: 'vainilla', name: 'vainilla' },
  { id: 'chocolate', name: 'chocolate' },
  { id: 'chocolate-blanco', name: 'chocolate blanco' },
  { id: 'cacao-100', name: 'cacao 100%' },
  { id: 'azucar-morena', name: 'azúcar morena' },
  { id: 'mantequilla', name: 'mantequilla' },
  { id: 'caramelo-salado', name: 'caramelo salado' },
  { id: 'almendras', name: 'almendras' },
  { id: 'frangipane', name: 'frangipane' },
  { id: 'avellana', name: 'avellana' },
  { id: 'pistacho', name: 'pistacho' },
  { id: 'mani', name: 'maní' },
  { id: 'lotus-biscoff', name: 'lotus biscoff' },
  { id: 'gingerbread', name: 'gingerbread' },
  { id: 'canela', name: 'canela' },
  { id: 'jengibre', name: 'jengibre' },
  { id: 'nuez-moscada', name: 'nuez moscada' },
  { id: 'amaretto', name: 'amaretto' },
];

// ============================================================================
// PRESENTACIONES PRE-ARMADAS PARA COMPRA DIRECTA EN TIENDA (Mes de Diciembre)
// ============================================================================
export const TAKEOUT_PRESENTACIONES = [
  {
    id: 'caja-navidena',
    name: 'Caja Navideña',
    image: '/images/cookie-box.jpg',
    desc: '4 galletas: Gingerbread, Lotus, Choco Chip Nutella y Edición especial de la semana.',
    priceUsd: 14,
  },
  {
    id: 'caja-nueva-york',
    name: 'Caja Nueva York',
    image: '/images/cookie-classic.jpg',
    desc: '4 galletas: Choco Chip Golden, Oreo, Choco Maní y Edición especial de la semana.',
    priceUsd: 14,
  },
  {
    id: 'caja-especial',
    name: 'Caja Especial',
    image: '/images/hero-cookies.jpg',
    desc: '6 cake pops: ponqué de Butter Vainilla y cubierta de chocolate.',
    priceUsd: 10,
  },
];

// ============================================================================
// DATOS DE LA TIENDA / CREA TU PEDIDO (Catálogo de sabores)
// ============================================================================
export const TAKEOUT_STORE_SECTIONS = [
  {
    id: 'clasicas',
    title: 'Galletas Clásicas',
    kind: 'cookies',
    tiles: [
      {
        id: 'choco-chip-golden',
        name: 'Choco Chip Golden',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal marina.',
      },
      {
        id: 'gingerbread',
        name: 'Gingerbread',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de canela, jengibre, nuez moscada, chips de chocolate blanco, y sal marina.',
      },
      {
        id: 'oreo',
        name: 'Oreo',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de Oreo, chips de chocolate, chips de chocolate blanco y trozos de Oreo.',
      },
    ],
    rows: [],
  },
  {
    id: 'rellenas',
    title: 'Galletas Rellenas',
    kind: 'cookies',
    tiles: [
      {
        id: 'lotus',
        name: 'Lotus',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de crema de galletas, y sal marina.',
      },
      {
        id: 'choco-mani',
        name: 'Choco Maní',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate 100%, chips de chocolate, rellena de mantequilla de maní, y sal marina.',
      },
      {
        id: 'choco-chip-nutella',
        name: 'Choco Chip Nutella',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas.',
      },
    ],
    rows: [],
  },
  {
    id: 'ediciones-especiales',
    title: 'Ediciones Especiales',
    kind: 'cookies',
    tiles: [
      {
        id: 'cruasan-de-almendras',
        name: 'Cruasán de Almendras',
        image: '/images/cookie-box.jpg',
        desc: 'Galleta de almendra, notas de amaretto, rellena de frangipane, y almendras fileteadas.',
      },
      {
        id: 'pistacho',
        name: 'Pistacho',
        image: '/images/cookie-pistachio.jpg',
        desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de pistacho, y sal marina.',
      },
      {
        id: 'choco-lotus',
        name: 'Choco Lotus',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate, chips de chocolate, chips de chocolate blanco, rellena de crema de galletas, y sal marina.',
      },
      {
        id: 'red-velvet',
        name: 'Red Velvet',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta red velvet, chips de chocolate blanco, rellena de crema, y sal marina.',
      },
      {
        id: 'chocolate-dubai',
        name: 'Chocolate Dubai',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate, chips de chocolate, rellena de pistacho con kadaif, y sal marina.',
      },
    ],
    rows: [],
  },
];
