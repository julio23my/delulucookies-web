import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Cookie,
  DollarSign,
  Calendar,
  Clock,
  CreditCard,
  LogOut,
  Lock,
  Search,
  Download,
  Award,
  Layers,
  Truck,
} from 'lucide-react';
import { ENV_CONFIG } from '../data/cookiesData';

const JWT_STORAGE_KEY = 'delulu_calc_jwt';
const CARACAS_TZ = 'America/Caracas';

function getCaracasDateStr(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CARACAS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function getCaracasHour(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 0;
  const h = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: CARACAS_TZ,
      hour: 'numeric',
      hour12: false,
    }).format(d)
  );
  return h === 24 ? 0 : h;
}

function getWeekRangeFromDateStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = utc.getUTCDay(); // 0=Sun, 1=Mon...
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(utc);
  monday.setUTCDate(utc.getUTCDate() + diffToMon);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return {
    start: monday.toISOString().slice(0, 10),
    end: sunday.toISOString().slice(0, 10),
  };
}

function formatBs(amount) {
  return Number(amount || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const HISTORICAL_USDT_CUTOFF = '2026-11-30';
const HISTORICAL_USDT_RATE = 1087;

function getUsdtRateForDate(dateStr, liveUsdtRate) {
  if (dateStr && dateStr <= HISTORICAL_USDT_CUTOFF) {
    return HISTORICAL_USDT_RATE;
  }
  return liveUsdtRate;
}

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Lunes a Domingo

const CATEGORY_TITLES = {
  clasicas: 'Clásicas',
  rellenas: 'Rellenas',
  especiales: 'Ediciones Especiales',
  presentaciones: 'Presentaciones / Cajas',
  servicios: 'Servicios (Delivery)',
  otros: 'Otros',
};

function getCaracasWeekday(dateStr) {
  if (!dateStr || dateStr.length < 10) return 0;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function formatShortDate(dateStr) {
  if (!dateStr || dateStr.length < 10) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export default function SalesDetailsView({ usdtRate }) {
  const effectiveUsdtRate =
    Number(usdtRate) > 0 ? Number(usdtRate) : ENV_CONFIG.usdtFallbackRate;
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem(JWT_STORAGE_KEY) || ''
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filtros de período
  const todayStr = useMemo(() => getCaracasDateStr(new Date()), []);
  const [periodMode, setPeriodMode] = useState('dia'); // 'dia' | 'semana' | 'mes' | 'todo'
  const [selectedDay, setSelectedDay] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    document.title = 'Detalles de Ventas · Delulu Cookies';
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(JWT_STORAGE_KEY);
    setAuthToken('');
    setCurrentUser(null);
    setVentas([]);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      if (!authToken) {
        if (mounted) {
          setIsCheckingAuth(false);
          setIsLoading(false);
        }
        return;
      }

      try {
        const meRes = await fetch('/api/auth/me', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!meRes.ok) {
          throw new Error('Sesión expirada');
        }
        const meData = await meRes.json();
        if (mounted && meData?.user) {
          setCurrentUser(meData.user);
        }
        if (mounted) setIsCheckingAuth(false);

        const [ventasRes, prodRes] = await Promise.all([
          fetch('/api/ventas', {
            cache: 'no-store',
            headers: { Authorization: `Bearer ${authToken}` },
          }),
          fetch('/api/productos', { cache: 'no-store' }),
        ]);

        if (ventasRes.status === 401) {
          handleLogout();
          return;
        }
        if (ventasRes.ok) {
          const vData = await ventasRes.json();
          if (mounted && Array.isArray(vData?.ventas)) {
            setVentas(vData.ventas);
          }
        }
        if (prodRes.ok) {
          const pData = await prodRes.json();
          if (mounted && Array.isArray(pData?.productos)) {
            setProductos(pData.productos);
          }
        }
      } catch {
        if (mounted) {
          setErrorMsg('No se pudo cargar la información de ventas.');
          setIsCheckingAuth(false);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [authToken, handleLogout]);

  const weekRange = useMemo(
    () => getWeekRangeFromDateStr(selectedDay),
    [selectedDay]
  );

  // Ventas filtradas por el período activo
  const filteredSales = useMemo(() => {
    return ventas.filter((v) => {
      const dateStr = getCaracasDateStr(v.timestamp);
      if (!dateStr) return false;
      if (periodMode === 'dia') return dateStr === selectedDay;
      if (periodMode === 'semana') {
        return dateStr >= weekRange.start && dateStr <= weekRange.end;
      }
      if (periodMode === 'mes') {
        return dateStr.slice(0, 7) === selectedMonth;
      }
      return true;
    });
  }, [ventas, periodMode, selectedDay, weekRange, selectedMonth]);

  // Ventas filtradas también por buscador de texto para la tabla inferior
  const searchedSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredSales;
    return filteredSales.filter((v) => {
      const prodsText = Array.isArray(v.productos)
        ? v.productos.map((p) => p.nombre).join(' ')
        : '';
      return (
        String(v.nota || '').toLowerCase().includes(q) ||
        String(v.ultimos4Digitos || '').toLowerCase().includes(q) ||
        String(v.tipoDolares || '').toLowerCase().includes(q) ||
        String(v.usuarioNombre || '').toLowerCase().includes(q) ||
        prodsText.toLowerCase().includes(q)
      );
    });
  }, [filteredSales, searchQuery]);

  // Estadísticas generales del período
  const stats = useMemo(() => {
    const count = filteredSales.length;
    const totalUsd = filteredSales.reduce((s, v) => s + Number(v.montoUsd || 0), 0);
    const totalBs = filteredSales.reduce(
      (s, v) => s + (v.pagoEnDolares ? 0 : Number(v.montoBs || 0)),
      0
    );
    const avgTicketUsd = count > 0 ? totalUsd / count : 0;

    let usdPaymentsCount = 0;
    let usdPaymentsSum = 0;
    let bsPaymentsCount = 0;
    let bsPaymentsSumUsd = 0;
    let bsToUsdtTotal = 0;
    let bcvSum = 0;
    let usedHistorical = false;
    let usedLive = false;
    const usdTypeMap = new Map();
    const hourBuckets = new Array(24).fill(0);
    const sellerMap = new Map();
    const dayTotalsMap = new Map();
    const weekdayBuckets = WEEKDAY_ORDER.map((dayIdx) => ({
      dayIdx,
      label: WEEKDAY_NAMES[dayIdx],
      count: 0,
      usdEquiv: 0,
    }));

    for (const v of filteredSales) {
      const amtUsd = Number(v.montoUsd || 0);
      const dStr = getCaracasDateStr(v.timestamp);
      bcvSum += Number(v.tasaBcv || 0);

      let saleRealUsd = amtUsd;
      if (v.pagoEnDolares) {
        usdPaymentsCount += 1;
        usdPaymentsSum += amtUsd;
        const tipo = v.tipoDolares || 'USD';
        const prev = usdTypeMap.get(tipo) || { label: tipo, count: 0, usd: 0 };
        prev.count += 1;
        prev.usd += amtUsd;
        usdTypeMap.set(tipo, prev);
      } else {
        bsPaymentsCount += 1;
        bsPaymentsSumUsd += amtUsd;
        const rateUsed = getUsdtRateForDate(dStr, effectiveUsdtRate);
        if (dStr && dStr <= HISTORICAL_USDT_CUTOFF) usedHistorical = true;
        else usedLive = true;
        if (rateUsed > 0) {
          const usdtVal = Number(v.montoBs || 0) / rateUsed;
          bsToUsdtTotal += usdtVal;
          saleRealUsd = usdtVal;
        }
      }

      if (dStr) {
        const dtPrev = dayTotalsMap.get(dStr) || { dateStr: dStr, count: 0, realUsd: 0 };
        dtPrev.count += 1;
        dtPrev.realUsd += saleRealUsd;
        dayTotalsMap.set(dStr, dtPrev);

        const wd = getCaracasWeekday(dStr);
        const wb = weekdayBuckets.find((b) => b.dayIdx === wd);
        if (wb) {
          wb.count += 1;
          wb.usdEquiv += saleRealUsd;
        }
      }

      const h = getCaracasHour(v.timestamp);
      hourBuckets[h] += 1;

      const seller = v.usuarioNombre || 'Sin usuario';
      const sPrev = sellerMap.get(seller) || { name: seller, count: 0, usd: 0 };
      sPrev.count += 1;
      sPrev.usd += amtUsd;
      sellerMap.set(seller, sPrev);
    }

    let peakHour = null;
    let peakHourCount = 0;
    hourBuckets.forEach((c, h) => {
      if (c > peakHourCount) {
        peakHourCount = c;
        peakHour = h;
      }
    });

    const paymentMethods = [
      { label: 'Bolívares (BCV / Pago Móvil)', count: bsPaymentsCount, usd: bsPaymentsSumUsd },
      ...Array.from(usdTypeMap.values()),
    ].filter((m) => m.count > 0);

    const rateHint =
      usedHistorical && usedLive
        ? `Ref. Bs. ${HISTORICAL_USDT_RATE} ant. / Bs. ${effectiveUsdtRate.toFixed(2)} hoy`
        : usedHistorical
          ? `Ref. Bs. ${HISTORICAL_USDT_RATE.toFixed(2)} / USDT`
          : `Ref. Bs. ${effectiveUsdtRate.toFixed(2)} / USDT`;

    const bestDay =
      Array.from(dayTotalsMap.values()).sort((a, b) => b.realUsd - a.realUsd)[0] || null;
    const maxWeekdayUsd = Math.max(1, ...weekdayBuckets.map((b) => b.usdEquiv));
    const avgBcv = count > 0 ? bcvSum / count : 0;
    const bsSharePct = count > 0 ? Math.round((bsPaymentsCount / count) * 100) : 0;
    const usdSharePct = count > 0 ? 100 - bsSharePct : 0;

    return {
      count,
      totalUsd,
      totalBs,
      bsToUsdtTotal,
      usdPlusUsdtTotal: usdPaymentsSum + bsToUsdtTotal,
      rateHint,
      avgTicketUsd,
      avgBcv,
      bsSharePct,
      usdSharePct,
      bestDay,
      weekdayBuckets,
      maxWeekdayUsd,
      usdPaymentsCount,
      usdPaymentsSum,
      bsPaymentsCount,
      bsPaymentsSumUsd,
      paymentMethods,
      peakHour,
      peakHourCount,
      sellers: Array.from(sellerMap.values()).sort((a, b) => b.usd - a.usd),
    };
  }, [filteredSales, effectiveUsdtRate]);

  // Ranking de galletas / productos más y menos llevados en el período
  const productAnalytics = useMemo(() => {
    const countsMap = new Map();

    for (const p of productos) {
      countsMap.set(p.id, {
        id: p.id,
        nombre: p.nombre,
        categoria: p.categoria || 'otros',
        unidades: 0,
        ventasCount: 0,
      });
    }

    for (const v of filteredSales) {
      if (!Array.isArray(v.productos)) continue;
      for (const item of v.productos) {
        const key = item.id || item.nombre;
        const existing = countsMap.get(key) || {
          id: key,
          nombre: item.nombre,
          categoria: 'otros',
          unidades: 0,
          ventasCount: 0,
        };
        existing.unidades += Number(item.cantidad || 1);
        existing.ventasCount += 1;
        countsMap.set(key, existing);
      }
    }

    const list = Array.from(countsMap.values()).sort(
      (a, b) => b.unidades - a.unidades || a.nombre.localeCompare(b.nombre)
    );

    const totalUnits = list.reduce((s, p) => s + p.unidades, 0);
    const withSales = list.filter((p) => p.unidades > 0);
    const mostBought = withSales.length > 0 ? withSales[0] : null;
    const leastBoughtWithSales =
      withSales.length > 0 ? withSales[withSales.length - 1] : null;
    const zeroSales = list.filter((p) => p.unidades === 0);

    const catMap = new Map();
    let deliveryCount = 0;
    let nonServiceUnits = 0;
    for (const p of list) {
      if (p.id === 'delivery' || p.categoria === 'servicios') {
        deliveryCount += p.unidades;
      } else {
        nonServiceUnits += p.unidades;
      }
      if (p.unidades <= 0) continue;
      const catKey = p.categoria || 'otros';
      const prev = catMap.get(catKey) || {
        key: catKey,
        label: CATEGORY_TITLES[catKey] || catKey,
        unidades: 0,
      };
      prev.unidades += p.unidades;
      catMap.set(catKey, prev);
    }

    const categoryBreakdown = Array.from(catMap.values()).sort(
      (a, b) => b.unidades - a.unidades
    );
    const avgUnitsPerSale =
      filteredSales.length > 0 ? nonServiceUnits / filteredSales.length : 0;

    return {
      list,
      totalUnits,
      nonServiceUnits,
      deliveryCount,
      avgUnitsPerSale,
      categoryBreakdown,
      mostBought,
      leastBoughtWithSales,
      zeroSales,
      maxUnits: mostBought ? mostBought.unidades : 1,
    };
  }, [productos, filteredSales]);

  // Serie comparativa agrupada por Día, Semana o Mes (sobre todo el historial)
  const timelineBreakdown = useMemo(() => {
    const map = new Map();

    for (const v of ventas) {
      const dStr = getCaracasDateStr(v.timestamp);
      if (!dStr) continue;
      let key = dStr;
      let label = formatShortDate(dStr);

      if (periodMode === 'semana') {
        const wr = getWeekRangeFromDateStr(dStr);
        key = wr.start;
        label = `${formatShortDate(wr.start)} – ${formatShortDate(wr.end)}`;
      } else if (periodMode === 'mes') {
        key = dStr.slice(0, 7);
        const [y, m] = key.split('-');
        label = `${m}/${y}`;
      }

      const prev = map.get(key) || {
        key,
        label,
        count: 0,
        onlyUsd: 0,
        bs: 0,
        bsToUsdt: 0,
      };
      prev.count += 1;
      if (v.pagoEnDolares) {
        prev.onlyUsd += Number(v.montoUsd || 0);
      } else {
        const bsVal = Number(v.montoBs || 0);
        const rateUsed = getUsdtRateForDate(dStr, effectiveUsdtRate);
        prev.bs += bsVal;
        if (rateUsed > 0) prev.bsToUsdt += bsVal / rateUsed;
      }
      map.set(key, prev);
    }

    return Array.from(map.values())
      .sort((a, b) => b.key.localeCompare(a.key))
      .slice(0, 14);
  }, [ventas, periodMode, effectiveUsdtRate]);

  const handleExportCsv = () => {
    const escapeCsv = (val) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = [
      'Fecha',
      'Hora',
      'Monto USD',
      'Tasa BCV',
      'Monto Bs',
      'Forma de Pago',
      'Ref',
      'Productos',
      'Nota',
      'Usuario',
    ];
    const rows = searchedSales.map((v) => [
      v.fecha,
      v.hora,
      Number(v.montoUsd || 0).toFixed(2),
      Number(v.tasaBcv || 0).toFixed(2),
      v.pagoEnDolares ? '0.00' : Number(v.montoBs || 0).toFixed(2),
      v.pagoEnDolares ? `USD (${v.tipoDolares || 'Efectivo'})` : 'Bolívares (BCV)',
      v.ultimos4Digitos ? `****${v.ultimos4Digitos}` : '',
      Array.isArray(v.productos)
        ? v.productos.map((p) => `${p.nombre} x${p.cantidad}`).join(' | ')
        : '',
      v.nota || '',
      v.usuarioNombre || '',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ventas-delulu-${periodMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isCheckingAuth) {
    return (
      <div className="calc-page">
        <div className="calc-wrap">
          <div className="calc-card">
            <p className="calc-empty">Verificando sesión...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="calc-page">
        <div className="calc-wrap calc-login-wrap">
          <div className="calc-card calc-login-card">
            <div className="calc-kicker">
              <Lock size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
              Acceso Privado
            </div>
            <h1 className="calc-title">Inicia sesión primero</h1>
            <p className="calc-empty" style={{ padding: '8px 0 18px' }}>
              Para ver los detalles y estadísticas de ventas debes iniciar sesión en la calculadora.
            </p>
            <a href="/calculadora" className="calc-submit-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
              Ir a Calculadora
            </a>
          </div>
        </div>
      </div>
    );
  }

  const periodTitle =
    periodMode === 'dia'
      ? `Día ${formatShortDate(selectedDay)}`
      : periodMode === 'semana'
        ? `Semana ${formatShortDate(weekRange.start)} al ${formatShortDate(weekRange.end)}`
        : periodMode === 'mes'
          ? `Mes ${selectedMonth.split('-').reverse().join('/')}`
          : 'Todo el historial';

  return (
    <div className="calc-page">
      <div className="calc-wrap calc-details-wrap">
        <header className="calc-header">
          <a href="/" className="delulu-brand" aria-label="Volver al inicio">
            <img
              src="/images/DELULU - transparent.png"
              alt={ENV_CONFIG.brandName}
              className="delulu-logo-img"
            />
          </a>
          <div className="calc-header-actions">
            <div className="calc-user-pill">
              <span>{currentUser.name}</span>
              <button
                type="button"
                className="calc-icon-btn"
                onClick={handleLogout}
                title="Cerrar sesión"
              >
                <LogOut size={14} />
              </button>
            </div>
            <a href="/calculadora" className="calc-refresh-btn" style={{ textDecoration: 'none' }}>
              <ArrowLeft size={14} />
              <span>Volver a Calculadora</span>
            </a>
          </div>
        </header>

        {/* Controles de período */}
        <section className="calc-card" aria-label="Filtros de análisis">
          <div className="calc-details-top">
            <div>
              <div className="calc-kicker">
                <BarChart3 size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
                Analítica de Caja · Delulu Cookies
              </div>
              <h1 className="calc-title" style={{ marginBottom: 4 }}>
                Detalles de Ventas y Estadísticas
              </h1>
              <p className="calc-storage-note">Mostrando: {periodTitle}</p>
            </div>

            <div className="calc-period-controls">
              <div className="calc-period-tabs" role="tablist">
                {[
                  { id: 'dia', label: 'Día' },
                  { id: 'semana', label: 'Semana' },
                  { id: 'mes', label: 'Mes' },
                  { id: 'todo', label: 'Todo' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={periodMode === tab.id}
                    className={`calc-period-tab ${periodMode === tab.id ? 'is-active' : ''}`}
                    onClick={() => setPeriodMode(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {(periodMode === 'dia' || periodMode === 'semana') && (
                <label className="calc-period-picker">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={selectedDay}
                    onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
                  />
                </label>
              )}

              {periodMode === 'mes' && (
                <label className="calc-period-picker">
                  <Calendar size={14} />
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                  />
                </label>
              )}
            </div>
          </div>

          {errorMsg && <p className="calc-msg is-error">{errorMsg}</p>}

          {/* KPIs principales */}
          <div className="calc-kpi-grid">
            <div className="calc-kpi-card">
              <span className="calc-kpi-label">
                <DollarSign size={13} /> Ingresos USD
              </span>
              <strong className="calc-kpi-value">${stats.usdPaymentsSum.toFixed(2)}</strong>
              <small>
                {stats.usdPaymentsCount} {stats.usdPaymentsCount === 1 ? 'venta' : 'ventas'} en USD
              </small>
            </div>

            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Total Bolívares</span>
              <strong className="calc-kpi-value">Bs. {formatBs(stats.totalBs)}</strong>
              <small>
                {stats.bsPaymentsCount} {stats.bsPaymentsCount === 1 ? 'venta' : 'ventas'} en Bs.
              </small>
            </div>

            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Bs. → USDT (aprox.)</span>
              <strong className="calc-kpi-value">
                ≈ ${stats.bsToUsdtTotal.toFixed(2)}
              </strong>
              <small>{stats.rateHint}</small>
            </div>

            <div className="calc-kpi-card is-accent-kpi">
              <span className="calc-kpi-label">Ingresos USD + USDT</span>
              <strong className="calc-kpi-value">
                ≈ ${stats.usdPlusUsdtTotal.toFixed(2)}
              </strong>
              <small>Solo USD + Bs. en USDT</small>
            </div>

            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Ticket Promedio</span>
              <strong className="calc-kpi-value">${stats.avgTicketUsd.toFixed(2)}</strong>
              <small>Promedio por venta</small>
            </div>

            <div className="calc-kpi-card">
              <span className="calc-kpi-label">
                <Clock size={13} /> Hora Pico
              </span>
              <strong className="calc-kpi-value">
                {stats.peakHour !== null
                  ? `${String(stats.peakHour).padStart(2, '0')}:00`
                  : '—'}
              </strong>
              <small>
                {stats.peakHourCount > 0
                  ? `${stats.peakHourCount} ${stats.peakHourCount === 1 ? 'venta' : 'ventas'}`
                  : 'Sin datos'}
              </small>
            </div>
          </div>

          {/* Indicadores rápidos adicionales */}
          <div className="calc-insights-strip">
            <div className="calc-insight-pill">
              <Award size={14} />
              <span>
                Mejor día:{' '}
                <strong>
                  {stats.bestDay
                    ? `${formatShortDate(stats.bestDay.dateStr)} ($${stats.bestDay.realUsd.toFixed(2)})`
                    : '—'}
                </strong>
              </span>
            </div>
            <div className="calc-insight-pill">
              <Cookie size={14} />
              <span>
                Promedio/orden:{' '}
                <strong>{productAnalytics.avgUnitsPerSale.toFixed(1)} uds.</strong>
              </span>
            </div>
            <div className="calc-insight-pill">
              <Truck size={14} />
              <span>
                Deliveries: <strong>{productAnalytics.deliveryCount}</strong>
              </span>
            </div>
            <div className="calc-insight-pill">
              <span>
                Tasa BCV prom.: <strong>Bs. {stats.avgBcv.toFixed(2)}</strong>
              </span>
            </div>
            <div className="calc-insight-pill">
              <span>
                Mix cobros: <strong>{stats.bsSharePct}% Bs. · {stats.usdSharePct}% USD</strong>
              </span>
            </div>
          </div>
        </section>

        {/* Ranking de galletas / productos */}
        <section className="calc-card" aria-label="Análisis de galletas y productos">
          <div className="calc-kicker">
            <Cookie size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
            Rendimiento por Producto
          </div>
          <h2 className="calc-section-subtitle">
            Galletas más y menos llevadas ({productAnalytics.totalUnits} uds.)
          </h2>

          <div className="calc-highlight-grid">
            <div className="calc-highlight-card is-top">
              <div className="calc-highlight-badge">
                <TrendingUp size={14} /> Más llevada
              </div>
              {productAnalytics.mostBought ? (
                <>
                  <strong>{productAnalytics.mostBought.nombre}</strong>
                  <span>
                    {productAnalytics.mostBought.unidades}{' '}
                    {productAnalytics.mostBought.unidades === 1 ? 'unidad' : 'unidades'} ·{' '}
                    {productAnalytics.totalUnits > 0
                      ? `${Math.round((productAnalytics.mostBought.unidades / productAnalytics.totalUnits) * 100)}%`
                      : '0%'}
                  </span>
                </>
              ) : (
                <span>Sin productos registrados en este período</span>
              )}
            </div>

            <div className="calc-highlight-card is-low">
              <div className="calc-highlight-badge">
                <TrendingDown size={14} /> Menos llevada
              </div>
              {productAnalytics.zeroSales.length > 0 ? (
                <>
                  <strong>
                    {productAnalytics.zeroSales.slice(0, 2).map((p) => p.nombre).join(', ')}
                    {productAnalytics.zeroSales.length > 2
                      ? ` (+${productAnalytics.zeroSales.length - 2})`
                      : ''}
                  </strong>
                  <span>0 unidades en este período</span>
                </>
              ) : productAnalytics.leastBoughtWithSales ? (
                <>
                  <strong>{productAnalytics.leastBoughtWithSales.nombre}</strong>
                  <span>
                    {productAnalytics.leastBoughtWithSales.unidades}{' '}
                    {productAnalytics.leastBoughtWithSales.unidades === 1 ? 'unidad' : 'unidades'}
                  </span>
                </>
              ) : (
                <span>Sin datos suficientes</span>
              )}
            </div>
          </div>

          {productAnalytics.list.length > 0 && (
            <ul className="calc-bars-list">
              {productAnalytics.list.map((prod) => {
                const pct =
                  productAnalytics.maxUnits > 0
                    ? Math.round((prod.unidades / productAnalytics.maxUnits) * 100)
                    : 0;
                const sharePct =
                  productAnalytics.totalUnits > 0
                    ? ((prod.unidades / productAnalytics.totalUnits) * 100).toFixed(1)
                    : '0.0';
                return (
                  <li key={prod.id} className="calc-bar-item">
                    <div className="calc-bar-meta">
                      <div>
                        <strong>{prod.nombre}</strong>
                        <span className="calc-bar-cat">{prod.categoria}</span>
                      </div>
                      <span className="calc-bar-num">
                        {prod.unidades} uds. ({sharePct}%)
                      </span>
                    </div>
                    <div className="calc-bar-track">
                      <div
                        className="calc-bar-fill"
                        style={{ width: `${prod.unidades > 0 ? Math.max(4, pct) : 0}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Desglose por categoría y por día de la semana */}
        <div className="calc-details-two-col">
          <section className="calc-card" aria-label="Ventas por categoría">
            <div className="calc-kicker">
              <Layers size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
              Categorías
            </div>
            <h2 className="calc-section-subtitle">Unidades por categoría</h2>

            {productAnalytics.categoryBreakdown.length === 0 ? (
              <p className="calc-empty">Sin productos registrados en este período.</p>
            ) : (
              <ul className="calc-bars-list">
                {productAnalytics.categoryBreakdown.map((cat) => {
                  const pct =
                    productAnalytics.totalUnits > 0
                      ? Math.round((cat.unidades / productAnalytics.totalUnits) * 100)
                      : 0;
                  return (
                    <li key={cat.key} className="calc-bar-item">
                      <div className="calc-bar-meta">
                        <strong>{cat.label}</strong>
                        <span className="calc-bar-num">
                          {cat.unidades} uds. ({pct}%)
                        </span>
                      </div>
                      <div className="calc-bar-track">
                        <div className="calc-bar-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="calc-card" aria-label="Ventas por día de la semana">
            <div className="calc-kicker">
              <Calendar size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
              Días Fuertes
            </div>
            <h2 className="calc-section-subtitle">Ventas por día de la semana</h2>

            {stats.count === 0 ? (
              <p className="calc-empty">No hay ventas en este período.</p>
            ) : (
              <ul className="calc-bars-list">
                {stats.weekdayBuckets.map((wb) => {
                  const pct = Math.round((wb.usdEquiv / stats.maxWeekdayUsd) * 100);
                  return (
                    <li key={wb.dayIdx} className="calc-bar-item">
                      <div className="calc-bar-meta">
                        <strong>{wb.label}</strong>
                        <span className="calc-bar-num">
                          ≈ ${wb.usdEquiv.toFixed(2)} ({wb.count} v.)
                        </span>
                      </div>
                      <div className="calc-bar-track">
                        <div
                          className="calc-bar-fill"
                          style={{ width: `${wb.count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Desglose por métodos de pago y comparativa temporal */}
        <div className="calc-details-two-col">
          <section className="calc-card" aria-label="Métodos de pago">
            <div className="calc-kicker">
              <CreditCard size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
              Formas de Cobro
            </div>
            <h2 className="calc-section-subtitle">Desglose por método de pago</h2>

            {stats.paymentMethods.length === 0 ? (
              <p className="calc-empty">No hay ventas en este período.</p>
            ) : (
              <ul className="calc-bars-list">
                {stats.paymentMethods.map((m) => {
                  const pct =
                    stats.totalUsd > 0 ? Math.round((m.usd / stats.totalUsd) * 100) : 0;
                  return (
                    <li key={m.label} className="calc-bar-item">
                      <div className="calc-bar-meta">
                        <strong>{m.label}</strong>
                        <span className="calc-bar-num">
                          ${m.usd.toFixed(2)} · {m.count} ({pct}%)
                        </span>
                      </div>
                      <div className="calc-bar-track">
                        <div className="calc-bar-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {stats.sellers.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <div className="calc-kicker">Por Usuario</div>
                <ul className="calc-mini-list">
                  {stats.sellers.map((s) => (
                    <li key={s.name}>
                      <span>{s.name}</span>
                      <strong>
                        ${s.usd.toFixed(2)} ({s.count})
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="calc-card" aria-label="Comparativa por período">
            <div className="calc-kicker">Histórico Comparativo</div>
            <h2 className="calc-section-subtitle">
              Resumen por{' '}
              {periodMode === 'semana' ? 'semana' : periodMode === 'mes' ? 'mes' : 'día'}
            </h2>

            {timelineBreakdown.length === 0 ? (
              <p className="calc-empty">Aún no hay ventas registradas.</p>
            ) : (
              <ul className="calc-mini-list">
                {timelineBreakdown.map((row) => (
                  <li key={row.key}>
                    <span>
                      {row.label} · <small>{row.count} v.</small>
                    </span>
                    <strong>
                      USD: ${row.onlyUsd.toFixed(2)} / Bs. {formatBs(row.bs)}
                      <small style={{ display: 'block', textAlign: 'right', fontWeight: 600 }}>
                        USD + USDT ≈ ${(row.onlyUsd + row.bsToUsdt).toFixed(2)}
                      </small>
                    </strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Detalle de ventas del período */}
        <section className="calc-card" aria-label="Listado detallado de ventas">
          <div className="calc-history-head">
            <div>
              <h2>Ventas del período ({searchedSales.length})</h2>
              <p className="calc-storage-note">{periodTitle}</p>
            </div>

            <div className="calc-details-list-tools">
              <div className="calc-search-wrap calc-search-compact" style={{ flex: '1 1 220px' }}>
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Buscar nota, producto, ref..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="calc-download-btn"
                style={{ width: 'auto' }}
                onClick={handleExportCsv}
                disabled={searchedSales.length === 0}
              >
                <Download size={14} />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <p className="calc-empty">Cargando ventas...</p>
          ) : searchedSales.length === 0 ? (
            <p className="calc-empty">No hay ventas para mostrar en este período.</p>
          ) : (
            <ul className="calc-sales-list">
              {searchedSales.map((v) => (
                <li key={v.id} className="calc-sale-item">
                  <div className="calc-sale-main">
                    <div className="calc-sale-amounts">
                      <strong>${Number(v.montoUsd).toFixed(2)}</strong>
                      {!v.pagoEnDolares && (
                        <span className="calc-sale-bs">Bs. {formatBs(v.montoBs)}</span>
                      )}
                    </div>
                    <div className="calc-sale-meta">
                      <span>
                        {v.fechaHoraExacta || `${v.fecha} ${v.hora}`} · Tasa{' '}
                        {Number(v.tasaBcv).toFixed(2)}
                      </span>
                      {v.pagoEnDolares && v.tipoDolares && (
                        <span className="calc-sale-usd-type">USD · {v.tipoDolares}</span>
                      )}
                      {v.ultimos4Digitos && (
                        <span className="calc-sale-ref">Ref: ****{v.ultimos4Digitos}</span>
                      )}
                      {Array.isArray(v.productos) && v.productos.length > 0 && (
                        <span className="calc-sale-products">
                          {v.productos
                            .map((p) => (p.cantidad > 1 ? `${p.nombre} ×${p.cantidad}` : p.nombre))
                            .join(', ')}
                        </span>
                      )}
                      {v.nota && <span className="calc-sale-note">{v.nota}</span>}
                      {v.usuarioNombre && (
                        <span className="calc-sale-ref">Por: {v.usuarioNombre}</span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
