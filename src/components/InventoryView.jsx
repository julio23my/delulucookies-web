import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  Boxes,
  Search,
  LogOut,
  Lock,
  Check,
  Plus,
  Minus,
  History,
} from 'lucide-react';
import { ENV_CONFIG } from '../data/cookiesData';

const JWT_STORAGE_KEY = 'delulu_calc_jwt';

const CATEGORY_LABELS = {
  todas: 'Todas',
  clasicas: 'Clásicas',
  rellenas: 'Rellenas',
  especiales: 'Especiales',
  presentaciones: 'Presentaciones',
  servicios: 'Servicios',
};

function formatCaracasDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('es-VE', {
    timeZone: 'America/Caracas',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function InventoryView() {
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem(JWT_STORAGE_KEY) || ''
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [productos, setProductos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [draftStocks, setDraftStocks] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [motivoInput, setMotivoInput] = useState('');

  useEffect(() => {
    document.title = 'Inventario · Delulu Cookies';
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
    setProductos([]);
    setMovimientos([]);
  }, []);

  const syncDrafts = useCallback((list) => {
    const next = {};
    for (const p of list) {
      next[p.id] = String(Number(p.stock || 0));
    }
    setDraftStocks(next);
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

        const invRes = await fetch('/api/inventario', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (invRes.status === 401) {
          handleLogout();
          return;
        }
        if (invRes.ok) {
          const data = await invRes.json();
          if (mounted && Array.isArray(data?.productos)) {
            setProductos(data.productos);
            syncDrafts(data.productos);
          }
          if (mounted && Array.isArray(data?.movimientos)) {
            setMovimientos(data.movimientos);
          }
        }
      } catch {
        if (mounted) {
          setErrorMsg('No se pudo cargar el inventario.');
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
  }, [authToken, handleLogout, syncDrafts]);

  const updateStock = async (productoId, mode, cantidad) => {
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(productoId);
    try {
      const res = await fetch('/api/inventario', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          productoId,
          mode,
          cantidad,
          motivo: motivoInput.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo actualizar el inventario.');
        return;
      }
      if (Array.isArray(data?.productos)) {
        setProductos(data.productos);
        syncDrafts(data.productos);
      }
      if (Array.isArray(data?.movimientos)) {
        setMovimientos(data.movimientos);
      }
      setStatusMsg('Inventario actualizado');
      setTimeout(() => setStatusMsg(''), 2500);
    } catch {
      setErrorMsg('Error de red al actualizar inventario.');
    } finally {
      setSavingId('');
    }
  };

  const handleSaveExactStock = (e, prod) => {
    e.preventDefault();
    const val = Number(draftStocks[prod.id]);
    if (Number.isNaN(val) || val < 0) {
      setErrorMsg('Ingresa una cantidad válida mayor o igual a 0.');
      return;
    }
    updateStock(prod.id, 'set', Math.round(val));
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoryFilter !== 'todas' && p.categoria !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(p.nombre || '').toLowerCase().includes(q) ||
        String(p.categoria || '').toLowerCase().includes(q)
      );
    });
  }, [productos, categoryFilter, searchQuery]);

  const totals = useMemo(() => {
    const totalUnits = productos.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const inStockCount = productos.filter((p) => Number(p.stock || 0) > 0).length;
    const outOfStockCount = productos.length - inStockCount;
    return { totalUnits, inStockCount, outOfStockCount };
  }, [productos]);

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
              Para gestionar el inventario debes iniciar sesión en la calculadora.
            </p>
            <a
              href="/calculadora"
              className="calc-submit-btn"
              style={{ textDecoration: 'none', textAlign: 'center' }}
            >
              Ir a Calculadora
            </a>
          </div>
        </div>
      </div>
    );
  }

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
            <a
              href="/calculadora"
              className="calc-refresh-btn"
              style={{ textDecoration: 'none' }}
            >
              <ArrowLeft size={14} />
              <span>Volver a Calculadora</span>
            </a>
          </div>
        </header>

        <section className="calc-card" aria-label="Resumen de Inventario">
          <div className="calc-kicker">
            <Boxes size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
            Control de Existencias · Delulu Cookies
          </div>
          <h1 className="calc-title" style={{ marginBottom: 6 }}>
            Inventario de Productos
          </h1>
          <p className="calc-storage-note" style={{ marginBottom: 16 }}>
            Las ventas con productos seleccionados descuentan automáticamente de la existencia.
          </p>

          <div className="calc-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Total Existencia</span>
              <strong className="calc-kpi-value">{totals.totalUnits}</strong>
              <small>unidades disponibles</small>
            </div>
            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Con Stock</span>
              <strong className="calc-kpi-value">{totals.inStockCount}</strong>
              <small>productos disponibles</small>
            </div>
            <div className="calc-kpi-card">
              <span className="calc-kpi-label">Sin Stock</span>
              <strong className="calc-kpi-value">{totals.outOfStockCount}</strong>
              <small>en 0 unidades</small>
            </div>
          </div>
        </section>

        <section className="calc-card" aria-label="Listado de Inventario">
          <div className="calc-inv-toolbar">
            <div className="calc-search-wrap calc-search-compact" style={{ flex: '1 1 220px' }}>
              <Search size={14} />
              <input
                type="text"
                placeholder="Buscar producto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <input
              type="text"
              className="calc-inv-motivo-input"
              placeholder="Motivo opcional (ej. Horneado)"
              value={motivoInput}
              onChange={(e) => setMotivoInput(e.target.value)}
            />
          </div>

          <div className="calc-inv-cats" role="tablist">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={categoryFilter === key}
                className={`calc-period-tab ${categoryFilter === key ? 'is-active' : ''}`}
                onClick={() => setCategoryFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {errorMsg && <p className="calc-msg is-error">{errorMsg}</p>}
          {statusMsg && <p className="calc-msg is-ok">{statusMsg}</p>}

          {isLoading ? (
            <p className="calc-empty">Cargando inventario...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="calc-empty">No se encontraron productos.</p>
          ) : (
            <ul className="calc-inv-list">
              {filteredProducts.map((prod) => {
                const stock = Number(prod.stock || 0);
                const isSavingThis = savingId === prod.id;
                const draftVal = draftStocks[prod.id] ?? String(stock);
                const hasChanged = Number(draftVal) !== stock;

                return (
                  <li key={prod.id} className="calc-inv-item">
                    <div className="calc-inv-info">
                      <div className="calc-inv-name-row">
                        <strong>{prod.nombre}</strong>
                        <span
                          className={`calc-inv-stock-badge ${
                            stock > 0 ? 'has-stock' : 'no-stock'
                          }`}
                        >
                          {stock} {stock === 1 ? 'ud.' : 'uds.'}
                        </span>
                      </div>
                      <span className="calc-inv-cat">
                        {CATEGORY_LABELS[prod.categoria] || prod.categoria}
                      </span>
                    </div>

                    <div className="calc-inv-controls">
                      <div className="calc-inv-quick-btns">
                        <button
                          type="button"
                          className="calc-inv-step-btn"
                          disabled={isSavingThis || stock <= 0}
                          onClick={() => updateStock(prod.id, 'add', -1)}
                          title="Restar 1"
                        >
                          <Minus size={13} />1
                        </button>
                        <button
                          type="button"
                          className="calc-inv-step-btn"
                          disabled={isSavingThis}
                          onClick={() => updateStock(prod.id, 'add', 1)}
                          title="Sumar 1"
                        >
                          <Plus size={13} />1
                        </button>
                        <button
                          type="button"
                          className="calc-inv-step-btn"
                          disabled={isSavingThis}
                          onClick={() => updateStock(prod.id, 'add', 6)}
                          title="Sumar 6"
                        >
                          +6
                        </button>
                        <button
                          type="button"
                          className="calc-inv-step-btn"
                          disabled={isSavingThis}
                          onClick={() => updateStock(prod.id, 'add', 12)}
                          title="Sumar 12"
                        >
                          +12
                        </button>
                      </div>

                      <form
                        className="calc-inv-exact-form"
                        onSubmit={(e) => handleSaveExactStock(e, prod)}
                      >
                        <input
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={draftVal}
                          onChange={(e) =>
                            setDraftStocks((prev) => ({
                              ...prev,
                              [prod.id]: e.target.value,
                            }))
                          }
                          aria-label={`Cantidad exacta de ${prod.nombre}`}
                        />
                        <button
                          type="submit"
                          className="calc-inv-save-btn"
                          disabled={isSavingThis || !hasChanged}
                        >
                          <Check size={14} />
                          <span>{isSavingThis ? '...' : 'Guardar'}</span>
                        </button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="calc-card" aria-label="Movimientos recientes de inventario">
          <div className="calc-kicker">
            <History size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
            Historial
          </div>
          <h2 className="calc-section-subtitle">Últimos movimientos</h2>

          {movimientos.length === 0 ? (
            <p className="calc-empty">Aún no hay movimientos registrados.</p>
          ) : (
            <ul className="calc-mini-list">
              {movimientos.map((m) => (
                <li key={m.id}>
                  <div>
                    <strong>{m.producto_nombre}</strong>{' '}
                    <small>
                      ({m.stock_anterior} → {m.stock_nuevo}) · {m.motivo || 'Ajuste'}
                    </small>
                    <div style={{ fontSize: 11, color: '#777', marginTop: 2 }}>
                      {formatCaracasDateTime(m.created_at)}
                      {m.usuario_nombre ? ` · ${m.usuario_nombre}` : ''}
                    </div>
                  </div>
                  <strong
                    style={{
                      color: m.delta >= 0 ? '#1b7a3d' : 'var(--accent)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {m.delta >= 0 ? `+${m.delta}` : m.delta}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
