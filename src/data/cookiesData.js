// Configuración centralizada leída desde el archivo .env (delulucookies · Venezuela)
export const ENV_CONFIG = {
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '584242107505',
  whatsappDefaultMessage:
    import.meta.env.VITE_WHATSAPP_DEFAULT_MESSAGE ||
    '¡Hola delulu! Me gustaría hacer un pedido.',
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
  usdtFallbackRate: Number(import.meta.env.VITE_USDT_FALLBACK_RATE) || 1064.86,
  loopVideoUrl: import.meta.env.VITE_LOOP_VIDEO_URL || '/images/delulu-video.mp4',
};

// Configuración de Medios de Pago (leída desde variables de entorno .env)
export const PAYMENT_METHODS_CONFIG = [
  {
    id: 'pago-movil',
    label: 'Pago Móvil',
    fields: [
      {
        label: 'Teléfono',
        value: import.meta.env.VITE_PAGO_MOVIL_PHONE || '04242107505',
      },
      {
        label: 'Cédula',
        value: import.meta.env.VITE_PAGO_MOVIL_CI || '25579558',
      },
      {
        label: 'Banco',
        value: import.meta.env.VITE_PAGO_MOVIL_BANK || 'Bancaribe',
      },
    ],
    qrEnabled: true,
    qrUrl: import.meta.env.VITE_PAGO_MOVIL_QR || '/images/qr/pago-movil-bancaribe.png',
  },
  {
    id: 'binance',
    label: 'Binance',
    fields: [
      {
        label: 'Usuario',
        value: import.meta.env.VITE_BINANCE_USER || 'User-12994',
      },
      {
        label: 'Correo / Binance Pay',
        value: import.meta.env.VITE_BINANCE_EMAIL || 'marianatorrensf@gmail.com',
      },
    ],
    qrEnabled: true,
    qrUrl: import.meta.env.VITE_BINANCE_QR || '/images/qr/binance-mariana-sin-bordes.png',
  },
  {
    id: 'zelle',
    label: 'Zelle',
    fields: [
      {
        label: 'Correo Zelle',
        value: import.meta.env.VITE_ZELLE_EMAIL || 'marianatorrensf@gmail.com',
      },
    ],
    qrEnabled: false,
    qrUrl: '',
  },
  {
    id: 'paypal',
    label: 'PayPal',
    fields: [
      {
        label: 'Correo PayPal',
        value: import.meta.env.VITE_PAYPAL_EMAIL || 'marianatorrensf@gmail.com',
      },
    ],
    qrEnabled: false,
    qrUrl: '',
  },
];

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

export function getCurrentMonthName(capitalize = false) {
  const month = new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    month: 'long',
  })
    .format(new Date())
    .toLowerCase();
  if (!capitalize) return month;
  return month.charAt(0).toUpperCase() + month.slice(1);
}

export const WEEKLY_SPECIAL_ID = 'cruasan-de-almendras';
export const WEEKLY_EDITION_LABEL = 'Sabor de la semana: Almendra';

const SPECIAL_EDITIONS_ORDER = [
  'cruasan-de-almendras',
  'chocolate-dubai',
  'pistacho',
  'choco-lotus',
  'red-velvet',
];

function sortSpecialEditions(items, weeklyId = WEEKLY_SPECIAL_ID, withSoonBadge = false) {
  return [...items]
    .sort((a, b) => {
      if (a.id === weeklyId) return -1;
      if (b.id === weeklyId) return 1;
      const idxA = SPECIAL_EDITIONS_ORDER.indexOf(a.id);
      const idxB = SPECIAL_EDITIONS_ORDER.indexOf(b.id);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    })
    .map((item) => {
      if (item.id === weeklyId) {
        return { ...item, badge: 'sabor de la semana', badgeSoon: false };
      }
      return withSoonBadge
        ? { ...item, badge: 'Próximamente', badgeSoon: true }
        : item;
    });
}

// ============================================================================
// DATOS DEL MENÚ PRINCIPAL (#menu en la Home de delulucookies)
// ============================================================================
export const HOME_MENU_COOKIES = {
  blurb: 'Galletas estilo New York: gorditas y absolutamente deliciosas…',
  subBlurb: 'Horneadas a diario en pequeñas cantidades con procesos 100% artesanales',
  sections: [
    {
      title: 'Galletas Clásicas',
      items: [
        {
          id: 'choco-chip-golden',
          name: 'Choco Butter',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal maldon.',
          priceUsd: 4,
          showPrice: true,
        },
        {
          id: 'gingerbread',
          name: 'Navidad',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta especiada estilo gingerbread, chips de chocolate blanco, y sal maldon.',
          priceUsd: 4,
          showPrice: true,
        },
        {
          id: 'oreo',
          name: 'Oreo',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de Oreo, chips de chocolate, chips de chocolate blanco y trozos de Oreo.',
          priceUsd: 4,
          showPrice: true,
        },
      ],
    },
    {
      title: 'Galletas Rellenas',
      items: [
        {
          id: 'lotus',
          name: 'Lotus',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.',
          priceUsd: 4.5,
          showPrice: true,
        },
        {
          id: 'choco-mani',
          name: 'Reese’s',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/hero-cookies.jpg',
          desc: 'Galleta de chocolate 100%, chips de chocolate, rellena de mantequilla de maní, y sal maldon.',
          priceUsd: 4.5,
          showPrice: true,
        },
        {
          id: 'choco-chip-nutella',
          name: 'Nutella',
          badge: 'Venta única en feria',
          badgeSoon: true,
          image: '/images/cookie-classic.jpg',
          desc: 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas, y sal maldon.',
          priceUsd: 4.5,
          showPrice: true,
        },
      ],
    },
    {
      title: 'Ediciones Especiales',
      items: sortSpecialEditions(
        [
          {
            id: 'cruasan-de-almendras',
            name: 'Almendra',
            image: '/images/cookie-box.jpg',
            desc: 'Galleta almendrada, rellena de crema densa a base de almendras, y almendras fileteadas.',
            priceUsd: 5,
            showPrice: true,
          },
          {
            id: 'pistacho',
            name: 'Pistacho',
            image: '/images/cookie-pistachio.jpg',
            desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de pistacho, y sal maldon.',
            priceUsd: 5,
            showPrice: true,
          },
          {
            id: 'choco-lotus',
            name: 'Choco Lotus',
            image: '/images/hero-cookies.jpg',
            desc: 'Galleta de chocolate, chips de chocolate, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.',
            priceUsd: 5,
            showPrice: true,
          },
          {
            id: 'red-velvet',
            name: 'Red Velvet',
            image: '/images/cookie-classic.jpg',
            desc: 'Galleta red velvet, chips de chocolate blanco, rellena de crema, y sal maldon.',
            priceUsd: 5,
            showPrice: true,
          },
          {
            id: 'chocolate-dubai',
            name: 'Chocolate Dubai',
            image: '/images/hero-cookies.jpg',
            desc: 'Galleta de chocolate, chips de chocolate, rellena de pistacho con kadaif, y sal maldon.',
            priceUsd: 5,
            showPrice: true,
          },
        ],
        WEEKLY_SPECIAL_ID,
        true
      ),
    },
    {
      title: `Presentaciones: ${getCurrentMonthName(false)}`,
      showWeeklyBadge: true,
      items: [
        {
          id: 'caja-navidena',
          name: 'Caja Navideña',
          desc: '4 galletas: Navidad, Choco Butter, Nutella + Sabor de la semana.',
          priceUsd: 15,
          showPrice: true,
        },
        {
          id: 'caja-nueva-york',
          name: 'Caja Nueva York',
          desc: '4 galletas: Oreo, Lotus, Reese’s + Sabor de la semana.',
          priceUsd: 15,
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
  { id: 'chocolate', name: 'chocolate' },
  { id: 'chocolate-blanco', name: 'chocolate blanco' },
  { id: 'cacao-100', name: 'cacao 100%' },
  { id: 'beurre-noisette', name: 'beurre noisette' },
  { id: 'vainilla', name: 'vainilla' },
  { id: 'butter-vainilla', name: 'butter vainilla' },
  { id: 'caramelo-salado', name: 'caramelo salado' },
  { id: 'sal-marina', name: 'sal maldon' },
  { id: 'almendras', name: 'almendras' },
  { id: 'frangipane', name: 'frangipane' },
  { id: 'avellana', name: 'avellana' },
  { id: 'pistacho', name: 'pistacho' },
  { id: 'mani', name: 'maní' },
  { id: 'azucar-morena', name: 'azúcar morena' },
  { id: 'mantequilla', name: 'mantequilla' },
  { id: 'lotus-biscoff', name: 'lotus biscoff' },
  { id: 'oreo', name: 'oreo' },
  { id: 'gingerbread', name: 'gingerbread' },
  { id: 'canela', name: 'canela' },
  { id: 'jengibre', name: 'jengibre' },
  { id: 'nuez-moscada', name: 'nuez moscada' },
  { id: 'amaretto', name: 'amaretto' },
  { id: 'tiempo', name: 'tiempo' },
];

// ============================================================================
// PRESENTACIONES PRE-ARMADAS PARA COMPRA DIRECTA EN TIENDA
// ============================================================================
export const TAKEOUT_PRESENTACIONES = [
  {
    id: 'caja-navidena',
    name: 'Caja Navideña',
    image: '/images/cookie-box.jpg',
    desc: '4 galletas: Navidad, Choco Butter, Nutella + Sabor de la semana.',
    priceUsd: 15,
  },
  {
    id: 'caja-nueva-york',
    name: 'Caja Nueva York',
    image: '/images/cookie-classic.jpg',
    desc: '4 galletas: Oreo, Lotus, Reese’s + Sabor de la semana.',
    priceUsd: 15,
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
        name: 'Choco Butter',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de beurre noisette, chips de chocolate, chips de chocolate blanco y sal maldon.',
      },
      {
        id: 'gingerbread',
        name: 'Navidad',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta especiada estilo gingerbread, chips de chocolate blanco, y sal maldon.',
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
        desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.',
      },
      {
        id: 'choco-mani',
        name: 'Reese’s',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate 100%, chips de chocolate, rellena de mantequilla de maní, y sal maldon.',
      },
      {
        id: 'choco-chip-nutella',
        name: 'Nutella',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta de vainilla, chips de chocolate, rellena de crema de avellanas, y sal maldon.',
      },
    ],
    rows: [],
  },
  {
    id: 'ediciones-especiales',
    title: 'Ediciones Especiales',
    kind: 'cookies',
    tiles: sortSpecialEditions([
      {
        id: 'cruasan-de-almendras',
        name: 'Almendra',
        image: '/images/cookie-box.jpg',
        desc: 'Galleta almendrada, rellena de crema densa a base de almendras, y almendras fileteadas.',
      },
      {
        id: 'pistacho',
        name: 'Pistacho',
        image: '/images/cookie-pistachio.jpg',
        desc: 'Galleta de vainilla, chips de chocolate blanco, rellena de pistacho, y sal maldon.',
      },
      {
        id: 'choco-lotus',
        name: 'Choco Lotus',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate, chips de chocolate, chips de chocolate blanco, rellena de crema de galletas, y sal maldon.',
      },
      {
        id: 'red-velvet',
        name: 'Red Velvet',
        image: '/images/cookie-classic.jpg',
        desc: 'Galleta red velvet, chips de chocolate blanco, rellena de crema, y sal maldon.',
      },
      {
        id: 'chocolate-dubai',
        name: 'Chocolate Dubai',
        image: '/images/hero-cookies.jpg',
        desc: 'Galleta de chocolate, chips de chocolate, rellena de pistacho con kadaif, y sal maldon.',
      },
    ]),
    rows: [],
  },
];
