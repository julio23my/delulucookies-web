import React, { useState, useEffect, useRef } from 'react';
import DeluluTakeoutStore from './components/DeluluTakeoutStore';
import LinkHubView from './components/LinkHubView';
import IngredientsSection from './components/IngredientsSection';
import BcvCalculatorView from './components/BcvCalculatorView';
import SalesDetailsView from './components/SalesDetailsView';
import InventoryView from './components/InventoryView';
import { trackPageView, trackEvent } from './lib/analytics';
import {
  ENV_CONFIG,
  BOX_DELULU_CONFIG,
  HOME_MENU_COOKIES,
  WEEKLY_EDITION_LABEL,
  buildWhatsAppUrl,
  formatCookiePrice,
  getStoreOpenStatus,
} from './data/cookiesData';

export default function App() {
  // Visualización de precios en Dólares ('USD') o Bolívares ('VES' a tasa BCV)
  const [currencyMode, setCurrencyMode] = useState('USD');
  const [bcvRate, setBcvRate] = useState(ENV_CONFIG.bcvFallbackRate);
  const [usdtRate, setUsdtRate] = useState(ENV_CONFIG.usdtFallbackRate);

  // Vista activa: 'linkhub' (vista inicial desde Instagram) | 'home' | 'store'
  // Si entra con hash directo (#menu, #story, #ingredientes, #visit), abre la web principal directo en esa sección
  const [viewMode, setViewMode] = useState(() => {
    const hash = window.location.hash;
    if (['#menu', '#story', '#ingredientes', '#visit', '#home'].includes(hash)) {
      return 'home';
    }
    if (hash === '#store') {
      return 'store';
    }
    return 'linkhub';
  });

  useEffect(() => {
    const hash = window.location.hash;
    if (hash && ['#menu', '#story', '#ingredientes', '#visit'].includes(hash)) {
      const targetId = hash.slice(1);
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }, []);

  // Pausa/reproducción del video en loop (.hero)
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const videoRef = useRef(null);

  // Cajas Delulu en construcción y armadas (personalización futura)
  const [boxes, setBoxes] = useState([
    { id: 'box-1', cookies: [], quantity: 1 },
  ]);

  // Carrito de Presentaciones pre-armadas ({ [boxId]: quantity })
  const [presetCart, setPresetCart] = useState({});

  const openStatus = getStoreOpenStatus();
  const totalCartCount = boxes
    .filter((b) => b.cookies.length === BOX_DELULU_CONFIG.size)
    .reduce((sum, b) => sum + b.quantity, 0);

  // Asegurar que el video esté siempre en loop, sin sonido (mute) y en slow motion (65%)
  useEffect(() => {
    trackPageView(viewMode);
    const vid = videoRef.current;
    if (vid) {
      vid.defaultMuted = true;
      vid.muted = true;
      vid.loop = true;
      vid.defaultPlaybackRate = 0.65;
      vid.playbackRate = 0.65;
      vid.play().catch(() => {});
    }
  }, [viewMode]);

  // Consulta automática de la tasa oficial del BCV (prioriza /bcv-rate.json actualizado desde bcv.org.ve)
  useEffect(() => {
    let isMounted = true;

    async function fetchBcvRate() {
      try {
        const localRes = await fetch('/bcv-rate.json', { cache: 'no-store' });
        if (localRes.ok) {
          const localData = await localRes.json();
          if (isMounted && localData?.usdtRate && !Number.isNaN(Number(localData.usdtRate))) {
            setUsdtRate(Number(localData.usdtRate));
          }
          if (isMounted && localData?.rate && !Number.isNaN(Number(localData.rate))) {
            setBcvRate(Number(localData.rate));
            return;
          }
        }
      } catch {
        // Continúa hacia la API de respaldo
      }

      try {
        const liveRes = await fetch(ENV_CONFIG.bcvApiUrl);
        if (liveRes.ok) {
          const liveData = await liveRes.json();
          const liveRate = Number(liveData?.promedio || liveData?.venta);
          if (isMounted && liveRate && !Number.isNaN(liveRate)) {
            setBcvRate(Number(liveRate.toFixed(2)));
          }
        }
      } catch {
        // Mantiene la tasa de respaldo
      }
    }

    fetchBcvRate();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleVideoPlay = () => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      vid.defaultPlaybackRate = 0.65;
      vid.playbackRate = 0.65;
      if (vid.paused) {
        vid.play();
        setIsVideoPaused(false);
        trackEvent('toggle_video', { action: 'play' });
      } else {
        vid.pause();
        setIsVideoPaused(true);
        trackEvent('toggle_video', { action: 'pause' });
      }
      return;
    }
    setIsVideoPaused((prev) => !prev);
  };

  const handleEnterMainSite = (sectionId = 'top') => {
    setViewMode('home');
    setTimeout(() => {
      if (sectionId && sectionId !== 'top') {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  const handleOpenStore = () => {
    setViewMode('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHome = () => {
    setViewMode('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Ruta dedicada para detalles y estadísticas de ventas (/calculadora/detalles)
  const normalizedPath =
    typeof window !== 'undefined'
      ? window.location.pathname.replace(/\/+$/, '')
      : '';

  if (normalizedPath === '/calculadora/detalles') {
    return <SalesDetailsView usdtRate={usdtRate} />;
  }

  if (normalizedPath === '/calculadora/inventario') {
    return <InventoryView />;
  }

  // Ruta dedicada para la calculadora BCV (/calculadora)
  const isCalculatorPath = normalizedPath === '/calculadora';

  if (isCalculatorPath) {
    return (
      <BcvCalculatorView
        bcvRate={bcvRate}
        onBcvRateUpdated={setBcvRate}
        usdtRate={usdtRate}
        onUsdtRateUpdated={setUsdtRate}
      />
    );
  }

  // Vista inicial tipo Linktree para quienes entran desde Instagram
  if (viewMode === 'linkhub') {
    return (
      <LinkHubView
        onEnterMainSite={handleEnterMainSite}
        onOpenStore={handleOpenStore}
        currencyMode={currencyMode}
        onToggleCurrency={setCurrencyMode}
        bcvRate={bcvRate}
      />
    );
  }

  // Si el usuario entra a la tienda ("Crear pedido"), mostramos la tienda de delulucookies
  if (viewMode === 'store') {
    return (
      <DeluluTakeoutStore
        onBackToHome={handleBackToHome}
        boxes={boxes}
        setBoxes={setBoxes}
        presetCart={presetCart}
        setPresetCart={setPresetCart}
        currencyMode={currencyMode}
        onToggleCurrency={setCurrencyMode}
        bcvRate={bcvRate}
      />
    );
  }

  return (
    <div className="site" id="top">
      {/* ====================================================================
          1. NAVBAR (4 columnas: logo, links, status, Crear pedido)
          ==================================================================== */}
      <div className="wrap">
        <nav className="delulu-top-nav" aria-label="Primary">
          <a href="#top" className="delulu-brand" aria-label={ENV_CONFIG.brandName}>
            <img
              src="/images/DELULU - transparent.png"
              alt={ENV_CONFIG.brandName}
              className="delulu-logo-img"
            />
          </a>

          <div className="links">
            <a href="#story" onClick={() => trackEvent('click_nav_link', { section: 'historia' })}>historia</a>
            <a href="#menu" onClick={() => trackEvent('click_nav_link', { section: 'menu' })}>menú</a>
            <a href="#ingredientes" onClick={() => trackEvent('click_nav_link', { section: 'ingredientes' })}>ingredientes</a>
            <a href="#visit" onClick={() => trackEvent('click_nav_link', { section: 'whatsapp' })}>whatsapp</a>
          </div>

          <div
            className={`status ${openStatus.isOpen ? 'on' : ''}`}
            id="status"
            aria-live="polite"
          >
            <b />
            <span>{openStatus.label}</span>
          </div>

          <button
            type="button"
            className="order"
            onClick={() => {
              trackEvent('click_open_store', { source: 'navbar' });
              handleOpenStore();
            }}
          >
            <span className="ot">Crear pedido</span>
          </button>
        </nav>
      </div>

      <main id="main">
        {/* ====================================================================
            2. FULL-BLEED LOOP VIDEO (100vw .hero en loop, sin sonido y slow-motion)
            ==================================================================== */}
        <div className="hero">
          <video
            ref={videoRef}
            id="hv"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label="delulu cookies loop video"
            onLoadedMetadata={(e) => {
              e.currentTarget.defaultPlaybackRate = 0.65;
              e.currentTarget.playbackRate = 0.65;
            }}
            onPlay={(e) => {
              e.currentTarget.playbackRate = 0.65;
            }}
          >
            <source src="/images/delulu-video.mp4" type="video/mp4" />
            <source src="/images/delulu-video.mov" type="video/quicktime" />
          </video>

          <button
            className="hvbtn"
            id="hvbtn"
            type="button"
            aria-label={isVideoPaused ? 'Play video' : 'Pause video'}
            aria-pressed={isVideoPaused}
            onClick={handleToggleVideoPlay}
          >
            <span aria-hidden="true">{isVideoPaused ? '▶' : '❚❚'}</span>
          </button>
        </div>

        <div className="wrap">
          {/* ==================================================================
              3. SHORT DESCRIPTION (.lede)
              ================================================================== */}
          <div className="lede">
            <div className="eyebrow">
              magia artesanal
            </div>

            <h1>Horneado con alma para saborear con calma</h1>

            <p>
              Sirviendo el confort de lo hecho a mano desde el primer bocado.
            </p>
          </div>

          {/* ==================================================================
              4. HISTORIA (#story — imagen delulu-nosotros-1)
              ================================================================== */}
          <section id="story">
            <h2>Historia</h2>
            <div className="story">
              <div className="ph">
                <img
                  src="/images/delulu-nosotros-1.JPG"
                  alt="Galletas recién horneadas de delulu cookies"
                  loading="lazy"
                  width="900"
                  height="1125"
                />
              </div>
              <div>
                <h3>Delulu es la solulu</h3>
                <p>
                  Delulu viene del inglés <em>delusional</em>, un término de
                  internet que describe el acto de abrazar fantasías que
                  desafían la realidad.
                </p>
                <p>
                  Aquí significa un refugio de optimismo terco contra todo
                  pronóstico: la decisión de soñar con la imaginación como único
                  límite.
                </p>
                <p style={{ marginBottom: 0 }}>
                  Hoy, esa fantasía y años de amor a la repostería toman forma
                  de artesanía apasionada, procesos pacientes, ingredientes de
                  calidad, experimentación continua, y detalles intencionales
                  que buscan crear un momento dulce y reconfortante.
                </p>
              </div>
            </div>
          </section>

          {/* ==================================================================
              5. MENÚ (#menu — Sin precios individuales, con sección Presentación)
              ================================================================== */}
          <section id="menu">
            <h2>Menú</h2>
            <div className="menuwrap">
              <div className="menu-controls-row">
                <div
                  className="currency-switch"
                  role="tablist"
                  aria-label="Moneda del menú"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={currencyMode === 'USD'}
                    onClick={() => {
                      setCurrencyMode('USD');
                      trackEvent('toggle_currency', { currency: 'USD' });
                    }}
                  >
                    $ USD
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={currencyMode === 'VES'}
                    onClick={() => {
                      setCurrencyMode('VES');
                      trackEvent('toggle_currency', { currency: 'VES' });
                    }}
                  >
                    Bs. BCV
                  </button>
                </div>
              </div>

              <div id="p-food" role="region" aria-label="Menú de galletas">
                <p className="blurb">{HOME_MENU_COOKIES.blurb}</p>
                {HOME_MENU_COOKIES.subBlurb && (
                  <p className="sub-blurb">{HOME_MENU_COOKIES.subBlurb}</p>
                )}

                {HOME_MENU_COOKIES.sections.map((sec, idx) => {
                  const catPriceLabel = sec.categoryPriceUsd
                    ? currencyMode === 'USD'
                      ? `$${sec.categoryPriceUsd}`
                      : formatCookiePrice(sec.categoryPriceUsd, currencyMode, bcvRate)
                    : null;
                  return (
                  <React.Fragment key={sec.title}>
                    {idx > 0 && <hr className="menu-sec-divider" aria-hidden="true" />}
                    <h3 className={`cat${sec.categoryBadge ? ' has-badge' : ''}`}>
                      <span>
                        {sec.title}
                        {catPriceLabel ? `: ${catPriceLabel}` : ''}
                      </span>
                      {sec.categoryBadge && (
                        <span className="cat-badge-brown">{sec.categoryBadge}</span>
                      )}
                    </h3>
                    {sec.subtitle && <p className="cat-sub">{sec.subtitle}</p>}
                    {sec.showWeeklyBadge && (
                      <div className="weekly-edition-wrap" style={{ marginTop: '10px' }}>
                        <span className="weekly-edition-badge">{WEEKLY_EDITION_LABEL}</span>
                      </div>
                    )}

                    {sec.items.map((item) => (
                      <div key={item.id} className="item">
                        <div className="row">
                          <span className="nm">
                            {item.name}
                            {item.badge && (
                              <small
                                className={
                                  item.badgeVariant === 'weekly'
                                    ? 'nm-tag-weekly'
                                    : item.badgeVariant === 'feria'
                                      ? 'nm-tag-feria'
                                      : 'nm-tag-muted'
                                }
                              >
                                {item.badge}
                              </small>
                            )}
                          </span>
                          {item.showPrice && (
                            <span className="pr">
                              {formatCookiePrice(
                                item.priceUsd,
                                currencyMode,
                                bcvRate
                              )}
                            </span>
                          )}
                        </div>
                        {item.desc && <p className="dsc">{item.desc}</p>}
                      </div>
                    ))}
                  </React.Fragment>
                  );
                })}
              </div>

              <p className="legend">Tasa BCV Bs. {bcvRate.toFixed(2)}</p>
              <p className="allergy">
                Por favor recuerda detallar cualquier alergia a frutos secos,
                lácteos o gluten al enviar tu pedido
              </p>
              <p className="mver">
                Menú y precios en USD ($) y bolívares (BCV) · Actualizado
                diariamente
              </p>
            </div>
          </section>

          {/* ==================================================================
              6. INGREDIENTES (#ingredientes — Inspiración Lavoratti)
              ================================================================== */}
          <IngredientsSection />

          {/* ==================================================================
              7. PEDIDOS (#visit — imagen delulu-esperamos-1)
              ================================================================== */}
          <section id="visit">
            <h2>Pedidos</h2>
            <div className="visit">
              <div>
                <p className="big">La puerta está abierta</p>
                <p>
                  Hacer tu pedido es muy fácil: usa el formulario para generar
                  tu mensaje de WhatsApp automáticamente o escribe directamente
                  al chat. Tu pedido estará listo para disfrutar en
                  aproximadamente 25 minutos.
                </p>

                <div className="acts">
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent('click_open_store', { source: 'visit' });
                      handleOpenStore();
                    }}
                  >
                    Crear pedido
                  </button>
                  <a
                    href={buildWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('click_whatsapp', { location: 'visit' })}
                  >
                    WhatsApp
                  </a>
                  <a
                    href="https://www.instagram.com/delulucookies.ve/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('click_instagram', { location: 'visit' })}
                  >
                    @delulucookies.ve
                  </a>
                </div>
              </div>

              <div className="ph">
                <img
                  src="/images/delulu-esperamos-1.JPG"
                  alt="Galleta recién horneada de delulucookies"
                  loading="lazy"
                  width="900"
                  height="900"
                />
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* ====================================================================
          7. FOOTER (sin "obrador artesanal", WhatsApp sin número y deshabilitado)
          ==================================================================== */}
      <div className="wrap">
        <footer>
          <a href="#top" className="footer-wordmark" aria-label={ENV_CONFIG.brandName}>
            <img
              src="/images/DELULU - transparent.png"
              alt={ENV_CONFIG.brandName}
              className="delulu-logo-img footer-logo-img"
            />
          </a>
          <p>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('click_whatsapp', { location: 'footer' })}
            >
              WhatsApp
            </a>{' '}
            ·{' '}
            <a
              href="https://www.instagram.com/delulucookies.ve/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('click_instagram', { location: 'footer' })}
            >
              @delulucookies.ve
            </a>
          </p>
          <p style={{ marginTop: '14px', opacity: 0.7 }}>
            © {new Date().getFullYear()} {ENV_CONFIG.brandName} · Precios en USD
            ($) y Bolívares (BCV Bs. {bcvRate.toFixed(2)})
          </p>
        </footer>
      </div>
    </div>
  );
}
