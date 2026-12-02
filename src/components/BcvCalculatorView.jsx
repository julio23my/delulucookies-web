import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  Trash2,
  Check,
  Copy,
  RotateCcw,
  RefreshCw,
  LogOut,
  UserPlus,
  Lock,
  QrCode,
  X,
  Package,
  Search,
  BarChart3,
  Boxes,
  Eye,
} from 'lucide-react';
import {
  ENV_CONFIG,
  PAYMENT_METHODS_CONFIG,
  formatCookiePrice,
} from '../data/cookiesData';

const JWT_STORAGE_KEY = 'delulu_calc_jwt';

function getCaracasDateStr(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export default function BcvCalculatorView({
  bcvRate,
  onBcvRateUpdated,
  usdtRate,
  onUsdtRateUpdated,
}) {
  const effectiveUsdtRate =
    Number(usdtRate) > 0 ? Number(usdtRate) : ENV_CONFIG.usdtFallbackRate;
  // Estado de autenticación JWT
  const [authToken, setAuthToken] = useState(() => localStorage.getItem(JWT_STORAGE_KEY) || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Gestión de usuarios (solo admin)
  const [showUsersPanel, setShowUsersPanel] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [userFormMsg, setUserFormMsg] = useState('');

  // Calculadora y ventas
  const [usdInput, setUsdInput] = useState('');
  const [selectedAmounts, setSelectedAmounts] = useState([]);
  const [customRate, setCustomRate] = useState(String(bcvRate || ENV_CONFIG.bcvFallbackRate));
  const [last4Digits, setLast4Digits] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [pagoEnDolares, setPagoEnDolares] = useState(false);
  const [tipoDolares, setTipoDolares] = useState('Efectivo');

  const [ventas, setVentas] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshingBcv, setIsRefreshingBcv] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedBs, setCopiedBs] = useState(false);

  // Modal de medios de pago
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentTab, setSelectedPaymentTab] = useState(
    PAYMENT_METHODS_CONFIG[0].id
  );
  const [copiedFieldKey, setCopiedFieldKey] = useState('');

  // Selector de productos desde SQLite
  const [showProductsPicker, setShowProductsPicker] = useState(false);
  const [productos, setProductos] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  // Productos seleccionados en la venta (sin precio)
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [bottomProductSearch, setBottomProductSearch] = useState('');

  // Confirmación para eliminar registro
  const [saleToDelete, setSaleToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modal Preview de la orden
  const [showOrderPreview, setShowOrderPreview] = useState(false);
  const [copiedOrderPreview, setCopiedOrderPreview] = useState(false);

  useEffect(() => {
    document.title = 'Calculadora BCV & Ventas · Delulu Cookies';
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');
  }, []);

  useEffect(() => {
    if (bcvRate) {
      setCustomRate(String(bcvRate));
    }
  }, [bcvRate]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(JWT_STORAGE_KEY);
    setAuthToken('');
    setCurrentUser(null);
    setVentas([]);
    setShowUsersPanel(false);
  }, []);

  const loadSales = useCallback(
    async (token) => {
      if (!token) return;
      setIsLoading(true);
      try {
        const res = await fetch('/api/ventas', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          handleLogout();
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.ventas)) {
            setVentas(data.ventas);
          }
        }
      } catch {
        setErrorMessage('No se pudo conectar con la base de datos SQLite.');
      } finally {
        setIsLoading(false);
      }
    },
    [handleLogout]
  );

  // Verifica el JWT guardado al entrar a /calculadora
  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      if (!authToken) {
        if (isMounted) setIsCheckingAuth(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data?.user) {
            setCurrentUser(data.user);
            setIsCheckingAuth(false);
            loadSales(authToken);
            return;
          }
        }
      } catch {
        // Error de red o token inválido
      }

      if (isMounted) {
        localStorage.removeItem(JWT_STORAGE_KEY);
        setAuthToken('');
        setCurrentUser(null);
        setIsCheckingAuth(false);
      }
    }

    verifySession();
    return () => {
      isMounted = false;
    };
  }, [authToken, loadSales]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        setLoginError(data.error || 'No se pudo iniciar sesión.');
        setIsLoggingIn(false);
        return;
      }

      localStorage.setItem(JWT_STORAGE_KEY, data.token);
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setLoginPassword('');
      setIsLoggingIn(false);
    } catch {
      setLoginError('Error de conexión con el servidor.');
      setIsLoggingIn(false);
    }
  };

  const loadUsers = async () => {
    if (!authToken || currentUser?.role !== 'admin') return;
    try {
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.users)) setUsersList(data.users);
      }
    } catch {
      // Ignora
    }
  };

  const handleToggleUsersPanel = () => {
    const next = !showUsersPanel;
    setShowUsersPanel(next);
    if (next) loadUsers();
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserFormMsg('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          username: newUsername.trim(),
          displayName: newDisplayName.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUserFormMsg(data.error || 'No se pudo crear el usuario.');
        return;
      }
      setUsersList(data.users || []);
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setNewRole('staff');
      setUserFormMsg('Usuario creado correctamente.');
    } catch {
      setUserFormMsg('Error de red al crear usuario.');
    }
  };

  const parsedInputUsd = Number(String(usdInput).replace(',', '.'));
  const validInputUsd = !Number.isNaN(parsedInputUsd) && parsedInputUsd > 0 ? parsedInputUsd : 0;
  const selectedSumUsd = selectedAmounts.reduce((sum, item) => sum + item.amount, 0);
  const totalUsd = Number((selectedSumUsd + validInputUsd).toFixed(2));

  const parsedRate = Number(String(customRate).replace(',', '.'));
  const isValidAmount = totalUsd > 0;
  const isValidRate = !Number.isNaN(parsedRate) && parsedRate > 0;
  const calculatedBs = isValidAmount && isValidRate ? totalUsd * parsedRate : 0;

  const formattedBs = calculatedBs.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleAddPresetAmount = (amount) => {
    setSelectedAmounts((prev) => [...prev, { amount, label: null }]);
  };

  const handleAddCustomAmount = () => {
    if (validInputUsd <= 0) return;
    setSelectedAmounts((prev) => [
      ...prev,
      { amount: Number(validInputUsd.toFixed(2)), label: null },
    ]);
    setUsdInput('');
  };

  const handleRemoveSelectedAt = (idx) => {
    setSelectedAmounts((prev) => prev.filter((_, i) => i !== idx));
  };

  const loadProducts = useCallback(async () => {
    if (productos.length > 0) return;
    setIsLoadingProducts(true);
    try {
      const res = await fetch('/api/productos', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.productos)) {
          setProductos(data.productos);
        }
      }
    } catch {
      // Ignora
    } finally {
      setIsLoadingProducts(false);
    }
  }, [productos.length]);

  useEffect(() => {
    if (currentUser) {
      loadProducts();
    }
  }, [currentUser, loadProducts]);

  const handleOpenProductsPicker = async () => {
    setShowProductsPicker(true);
    await loadProducts();
  };

  const handleAddPurchasedProduct = (prod) => {
    setSelectedProducts((prev) => {
      const existing = prev.find((item) => item.id === prod.id);
      if (existing) {
        return prev.map((item) =>
          item.id === prod.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { id: prod.id, nombre: prod.nombre, cantidad: 1 }];
    });
  };

  const handleDecrementPurchasedProduct = (prodId) => {
    setSelectedProducts((prev) =>
      prev
        .map((item) =>
          item.id === prodId ? { ...item, cantidad: item.cantidad - 1 } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const handleSelectProduct = (prod) => {
    const price = Number(prod.precio_usd);
    if (price && !Number.isNaN(price) && price > 0) {
      setSelectedAmounts((prev) => [...prev, { amount: price, label: prod.nombre }]);
    }
    handleAddPurchasedProduct(prod);
  };

  const filteredProducts = productos.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.nombre || '').toLowerCase().includes(q) ||
      String(p.categoria || '').toLowerCase().includes(q) ||
      String(p.descripcion || '').toLowerCase().includes(q)
    );
  });

  const filteredBottomProducts = productos.filter((p) => {
    const q = bottomProductSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.nombre || '').toLowerCase().includes(q) ||
      String(p.categoria || '').toLowerCase().includes(q)
    );
  });

  const handleRefreshBcv = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsRefreshingBcv(true);

    try {
      const res = await fetch('/api/bcv/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.usdtRate && !Number.isNaN(Number(data.usdtRate))) {
          if (onUsdtRateUpdated) onUsdtRateUpdated(Number(data.usdtRate));
        }
        if (data?.rate && !Number.isNaN(Number(data.rate))) {
          const nextRate = Number(data.rate);
          setCustomRate(String(nextRate));
          if (onBcvRateUpdated) onBcvRateUpdated(nextRate);
          setStatusMessage(
            `Tasas actualizadas · BCV: Bs. ${nextRate.toFixed(2)}${
              data?.usdtRate ? ` · USDT ≈ Bs. ${Number(data.usdtRate).toFixed(2)}` : ''
            }`
          );
          setTimeout(() => setStatusMessage(''), 3000);
          setIsRefreshingBcv(false);
          return;
        }
      }
    } catch {
      // Fallback
    }

    setErrorMessage('No se pudo actualizar la tasa BCV en este momento.');
    setIsRefreshingBcv(false);
  };

  const handleDigitsChange = (e) => {
    const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 4);
    setLast4Digits(onlyDigits);
  };

  const handleCopyBs = async () => {
    if (!isValidAmount || !isValidRate) return;
    try {
      await navigator.clipboard.writeText(calculatedBs.toFixed(2));
      setCopiedBs(true);
      setTimeout(() => setCopiedBs(false), 1800);
    } catch {
      // Ignora
    }
  };

  const handleCopyPaymentValue = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFieldKey(key);
      setTimeout(() => setCopiedFieldKey(''), 1800);
    } catch {
      // Ignora
    }
  };

  const handleCopyOrderPreview = async () => {
    const lines = ['🍪 *Resumen de Orden · Delulu Cookies*'];
    if (selectedProducts.length > 0) {
      lines.push('');
      lines.push('*Productos:*');
      for (const p of selectedProducts) {
        lines.push(`• ${p.nombre}${p.cantidad > 1 ? ` ×${p.cantidad}` : ''}`);
      }
    }
    lines.push('');
    lines.push(`*Total USD:* $${totalUsd.toFixed(2)}`);
    if (pagoEnDolares) {
      lines.push(`*Forma de pago:* Dólares (${tipoDolares})`);
      lines.push(`*Total a pagar:* $${totalUsd.toFixed(2)} USD`);
    } else {
      lines.push(`*Tasa BCV:* Bs. ${Number(parsedRate || 0).toFixed(2)}`);
      lines.push(`*Total a pagar:* Bs. ${formattedBs}`);
    }
    if (last4Digits) {
      lines.push(`*Ref.:* ****${last4Digits}`);
    }
    if (noteInput.trim()) {
      lines.push(`*Nota:* ${noteInput.trim()}`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedOrderPreview(true);
      setTimeout(() => setCopiedOrderPreview(false), 1800);
    } catch {
      // Ignora
    }
  };

  const handleSaveSale = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!isValidAmount) {
      setErrorMessage('Ingresa un monto válido en USD mayor a 0.');
      return;
    }
    if (!isValidRate) {
      setErrorMessage('Ingresa una tasa BCV válida mayor a 0.');
      return;
    }
    if (last4Digits && last4Digits.length !== 4) {
      setErrorMessage('Si ingresas dígitos de transferencia, deben ser exactamente 4.');
      return;
    }

    setIsSaving(true);

    try {
      const res = await fetch('/api/ventas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          montoUsd: totalUsd,
          tasaBcv: Number(parsedRate.toFixed(2)),
          pagoEnDolares,
          tipoDolares: pagoEnDolares ? tipoDolares : null,
          ultimos4Digitos: last4Digits || null,
          nota: noteInput.trim() || null,
          productos: selectedProducts,
        }),
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ventas)) {
          setVentas(data.ventas);
          setUsdInput('');
          setSelectedAmounts([]);
          setSelectedProducts([]);
          setBottomProductSearch('');
          setLast4Digits('');
          setNoteInput('');
          setPagoEnDolares(false);
          setTipoDolares('Efectivo');
          setStatusMessage('Venta guardada');
          setIsSaving(false);
          setTimeout(() => setStatusMessage(''), 3000);
          return;
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMessage(errData.error || 'No se pudo guardar la venta.');
      }
    } catch {
      setErrorMessage('Error de conexión con el servidor.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDeleteSale = async () => {
    if (!saleToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/ventas/${encodeURIComponent(saleToDelete.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ventas)) {
          setVentas(data.ventas);
        }
        setSaleToDelete(null);
      }
    } catch {
      setErrorMessage('No se pudo eliminar el registro.');
    } finally {
      setIsDeleting(false);
    }
  };

  const todayCaracasStr = getCaracasDateStr(new Date());
  const todayVentas = ventas.filter(
    (v) => getCaracasDateStr(v.timestamp) === todayCaracasStr
  );

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(todayVentas, null, 2) + '\n'], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ventas-${todayCaracasStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSalesUsd = todayVentas.reduce((sum, v) => sum + (Number(v.montoUsd) || 0), 0);
  const totalSalesBs = todayVentas.reduce(
    (sum, v) => sum + (v.pagoEnDolares ? 0 : Number(v.montoBs) || 0),
    0
  );

  // Pantalla de carga inicial / Login JWT
  if (isCheckingAuth || !currentUser) {
    return (
      <div className="calc-page">
        <div className="calc-wrap">
          <header className="calc-header">
            <a href="/" className="delulu-brand" aria-label="Volver al inicio">
              <img
                src="/images/DELULU - transparent.png"
                alt={ENV_CONFIG.brandName}
                className="delulu-logo-img"
              />
            </a>
          </header>

          <section className="calc-card calc-login-card" aria-label="Acceso a Calculadora">
            <div className="calc-kicker">
              <Lock size={12} style={{ verticalAlign: '-1px', marginRight: '6px' }} />
              Acceso Privado · Control de Caja
            </div>
            <h1 className="calc-title">Iniciar Sesión</h1>

            {isCheckingAuth ? (
              <p className="calc-empty">Verificando sesión...</p>
            ) : (
              <form onSubmit={handleLogin} className="calc-form">
                <label className="calc-field">
                  <span>Usuario</span>
                  <input
                    type="text"
                    autoComplete="username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    autoFocus
                  />
                </label>

                <label className="calc-field">
                  <span>Contraseña</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </label>

                {loginError && <p className="calc-msg is-error">{loginError}</p>}

                <button
                  type="submit"
                  className="calc-submit-btn"
                  disabled={isLoggingIn || !loginUsername.trim() || !loginPassword}
                >
                  {isLoggingIn ? 'Ingresando...' : 'Entrar a Calculadora'}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="calc-page">
      <div className="calc-wrap">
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
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  className="calc-icon-btn"
                  onClick={handleToggleUsersPanel}
                  title="Gestionar usuarios"
                >
                  <UserPlus size={14} />
                </button>
              )}
              <button
                type="button"
                className="calc-icon-btn"
                onClick={handleLogout}
                title="Cerrar sesión"
              >
                <LogOut size={14} />
              </button>
            </div>
            <div className="calc-bcv-row">
              <div className="calc-badge">
                Tasa BCV: Bs. {Number(bcvRate).toFixed(2)}
              </div>
              <div className="calc-badge calc-badge-usdt" title="Referencia aproximada USDT/VES">
                USDT ≈ Bs. {effectiveUsdtRate.toFixed(2)}
              </div>
              <button
                type="button"
                className="calc-refresh-btn"
                onClick={handleRefreshBcv}
                disabled={isRefreshingBcv}
                title="Consultar tasa actual en bcv.org.ve"
              >
                <RefreshCw size={14} className={isRefreshingBcv ? 'spin' : ''} />
                <span>{isRefreshingBcv ? 'Actualizando...' : 'Actualizar BCV'}</span>
              </button>
            </div>
            <div className="calc-header-links-row">
              <a href="/calculadora/inventario" className="calc-payment-btn">
                <Boxes size={14} />
                <span>Inventario</span>
              </a>
              <button
                type="button"
                className="calc-payment-btn"
                onClick={() => setShowPaymentModal(true)}
              >
                <QrCode size={14} />
                <span>Medios de pago</span>
              </button>
            </div>
          </div>
        </header>

        {showUsersPanel && currentUser.role === 'admin' && (
          <section className="calc-card" aria-label="Gestión de Usuarios">
            <div className="calc-kicker">Administración · JWT + SQLite</div>
            <h2 className="calc-title" style={{ fontSize: '22px' }}>
              Usuarios con acceso
            </h2>

            <form onSubmit={handleCreateUser} className="calc-form">
              <div className="calc-grid">
                <label className="calc-field">
                  <span>Usuario</span>
                  <input
                    type="text"
                    placeholder="Ej. caja1"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                  />
                </label>
                <label className="calc-field">
                  <span>Nombre visible</span>
                  <input
                    type="text"
                    placeholder="Ej. Mariana"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                  />
                </label>
                <label className="calc-field">
                  <span>Contraseña (mín. 6)</span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <label className="calc-field">
                  <span>Rol</span>
                  <select
                    className="calc-select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  >
                    <option value="staff">Caja / Staff</option>
                    <option value="admin">Administrador</option>
                  </select>
                </label>
              </div>
              {userFormMsg && <p className="calc-msg is-ok">{userFormMsg}</p>}
              <button type="submit" className="calc-submit-btn">
                Crear Usuario
              </button>
            </form>

            {usersList.length > 0 && (
              <ul className="calc-sales-list" style={{ marginTop: '14px' }}>
                {usersList.map((u) => (
                  <li key={u.id} className="calc-sale-item">
                    <div>
                      <strong>{u.display_name}</strong>{' '}
                      <span className="calc-sale-meta" style={{ display: 'inline' }}>
                        (@{u.username} · {u.role})
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="calc-card" aria-label="Calculadora BCV y Registro de Ventas">
          <div className="calc-kicker">Herramienta Interna · Control de Caja</div>
          <h1 className="calc-title">Calculadora BCV &amp; Ventas</h1>

          <form onSubmit={handleSaveSale} className="calc-form">
            {!showProductsPicker ? (
              <div className="calc-presets" role="group" aria-label="Montos rápidos en USD">
                {[1, 2, 3.5, 4, 4.5, 14, 15].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="calc-preset-btn"
                    onClick={() => handleAddPresetAmount(preset)}
                  >
                    + ${preset}
                  </button>
                ))}
                <button
                  type="button"
                  className="calc-products-toggle-btn"
                  onClick={handleOpenProductsPicker}
                >
                  <Package size={14} />
                  <span>Productos</span>
                </button>
              </div>
            ) : (
              <div className="calc-products-panel" aria-label="Selector de productos">
                <div className="calc-products-head">
                  <span className="calc-products-title">Seleccionar productos</span>
                  <button
                    type="button"
                    className="calc-products-back-btn"
                    onClick={() => {
                      setShowProductsPicker(false);
                      setProductSearch('');
                    }}
                  >
                    ← Volver a precios
                  </button>
                </div>

                <div className="calc-search-wrap">
                  <Search size={15} />
                  <input
                    type="text"
                    placeholder="Buscar producto..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    autoFocus
                  />
                </div>

                {isLoadingProducts ? (
                  <p className="calc-empty">Cargando productos...</p>
                ) : filteredProducts.length === 0 ? (
                  <p className="calc-empty">No se encontraron productos.</p>
                ) : (
                  <ul className="calc-products-list">
                    {filteredProducts.map((prod) => (
                      <li key={prod.id}>
                        <button
                          type="button"
                          className="calc-product-row"
                          onClick={() => handleSelectProduct(prod)}
                        >
                          <div className="calc-product-info">
                            <strong>{prod.nombre}</strong>
                            <span>
                              {prod.categoria}
                              {Number(prod.stock) > 0 ? ` · Stock: ${prod.stock}` : ''}
                            </span>
                          </div>
                          <span className="calc-product-price">
                            {prod.precio_usd ? `+ $${Number(prod.precio_usd)}` : '+ Producto'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {selectedAmounts.length > 0 && (
              <div className="calc-selected-bar" aria-label="Montos seleccionados para sumar">
                <div className="calc-selected-chips">
                  {selectedAmounts.map((item, idx) => (
                    <button
                      key={`${item.amount}-${idx}`}
                      type="button"
                      className="calc-selected-chip"
                      onClick={() => handleRemoveSelectedAt(idx)}
                      title="Quitar este monto"
                    >
                      {item.label ? `${item.label} · $${item.amount}` : `$${item.amount}`} ×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="calc-clear-chips"
                  onClick={() => setSelectedAmounts([])}
                >
                  Limpiar
                </button>
              </div>
            )}

            <div className="calc-grid">
              <label className="calc-field">
                <span>Monto en Dólares ($ USD)</span>
                <div className="calc-input-add-row">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    placeholder="Ej. 15.00"
                    value={usdInput}
                    onChange={(e) => setUsdInput(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="calc-add-btn"
                    onClick={handleAddCustomAmount}
                    disabled={validInputUsd <= 0}
                    title="Sumar monto personalizado"
                  >
                    + Sumar
                  </button>
                </div>
              </label>

              <label className="calc-field">
                <span>
                  Tasa BCV (Bs.)
                  {Number(customRate) !== Number(bcvRate) && (
                    <button
                      type="button"
                      className="calc-reset-rate"
                      onClick={() => setCustomRate(String(bcvRate))}
                      title="Restaurar tasa oficial BCV"
                    >
                      <RotateCcw size={12} /> BCV ({Number(bcvRate).toFixed(2)})
                    </button>
                  )}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                />
              </label>
            </div>

            <div className="calc-result-box">
              <div>
                <span className="calc-result-label">
                  {pagoEnDolares
                    ? `Pago en Dólares (${tipoDolares}) · No suma en Bs.`
                    : `Total a cobrar en Bolívares${isValidAmount ? ` · $${totalUsd.toFixed(2)} USD` : ''}`}
                </span>
                <div className="calc-result-value">
                  {pagoEnDolares ? `$${totalUsd.toFixed(2)} USD` : `Bs. ${formattedBs}`}
                </div>
                {!pagoEnDolares && calculatedBs > 0 && effectiveUsdtRate > 0 && (
                  <span className="calc-result-usdt">
                    ≈ ${(calculatedBs / effectiveUsdtRate).toFixed(2)} USDT (tasa ref. Bs.{' '}
                    {effectiveUsdtRate.toFixed(2)})
                  </span>
                )}
              </div>
              <button
                type="button"
                className="calc-copy-btn"
                onClick={handleCopyBs}
                disabled={pagoEnDolares || !isValidAmount || !isValidRate}
                title="Copiar monto en Bolívares"
              >
                {copiedBs ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedBs ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            <div className="calc-grid">
              <label className="calc-field">
                <span>Últimos 4 dígitos transferencia (opcional)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Ej. 4829"
                  value={last4Digits}
                  onChange={handleDigitsChange}
                />
              </label>

              <label className="calc-field">
                <span>Nota / Referencia (opcional)</span>
                <input
                  type="text"
                  placeholder="Ej. Caja Navideña"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
              </label>
            </div>

            <div className="calc-usd-row">
              <label className="calc-checkbox-label">
                <input
                  type="checkbox"
                  checked={pagoEnDolares}
                  onChange={(e) => setPagoEnDolares(e.target.checked)}
                />
                <span>¿Pagó en dólares?</span>
              </label>

              {pagoEnDolares && (
                <label className="calc-field">
                  <span>Tipo de dólares</span>
                  <select
                    className="calc-select"
                    value={tipoDolares}
                    onChange={(e) => setTipoDolares(e.target.value)}
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Binance">Binance</option>
                    <option value="Zelle">Zelle</option>
                    <option value="PayPal">PayPal</option>
                  </select>
                </label>
              )}
            </div>

            <div className="calc-purchased-box" aria-label="Productos comprados sin precio">
              <div className="calc-purchased-head">
                <span>Productos comprados (opcional · sin precio)</span>
                {selectedProducts.length > 0 && (
                  <button
                    type="button"
                    className="calc-clear-chips"
                    onClick={() => setSelectedProducts([])}
                  >
                    Limpiar ({selectedProducts.reduce((s, p) => s + p.cantidad, 0)})
                  </button>
                )}
              </div>

              <div className="calc-search-wrap calc-search-compact">
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Buscar producto..."
                  value={bottomProductSearch}
                  onChange={(e) => setBottomProductSearch(e.target.value)}
                />
              </div>

              {isLoadingProducts ? (
                <p className="calc-empty" style={{ padding: '8px 0' }}>
                  Cargando productos...
                </p>
              ) : filteredBottomProducts.length === 0 ? (
                <p className="calc-empty" style={{ padding: '8px 0' }}>
                  No se encontraron productos.
                </p>
              ) : (
                <div className="calc-purchased-pills">
                  {filteredBottomProducts.map((prod) => {
                    const selected = selectedProducts.find((p) => p.id === prod.id);
                    const qty = selected ? selected.cantidad : 0;
                    return (
                      <div
                        key={prod.id}
                        className={`calc-purchased-pill ${qty > 0 ? 'is-selected' : ''}`}
                      >
                        <button
                          type="button"
                          className="calc-purchased-pill-add"
                          onClick={() => handleAddPurchasedProduct(prod)}
                        >
                          <span>{prod.nombre}</span>
                          {qty > 0 && <strong>×{qty}</strong>}
                        </button>
                        {qty > 0 && (
                          <button
                            type="button"
                            className="calc-purchased-pill-sub"
                            onClick={() => handleDecrementPurchasedProduct(prod.id)}
                            aria-label={`Quitar ${prod.nombre}`}
                            title="Quitar 1"
                          >
                            −
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {errorMessage && <p className="calc-msg is-error">{errorMessage}</p>}
            {statusMessage && <p className="calc-msg is-ok">{statusMessage}</p>}

            <button
              type="button"
              className="calc-preview-btn"
              onClick={() => setShowOrderPreview(true)}
              disabled={!isValidAmount || (!pagoEnDolares && !isValidRate)}
            >
              <Eye size={15} />
              <span>Preview</span>
            </button>

            <button
              type="submit"
              className="calc-submit-btn"
              disabled={isSaving || !isValidAmount || !isValidRate}
            >
              {isSaving ? 'Guardando...' : 'Guardar venta'}
            </button>
          </form>
        </section>

        <section className="calc-card calc-history-card" aria-label="Registro de Ventas">
          <div className="calc-history-head">
            <div>
              <h2>Registro de Ventas de Hoy ({todayVentas.length})</h2>
              <p className="calc-storage-note">
                Solo ventas del día ({todayCaracasStr.split('-').reverse().join('/')})
              </p>
            </div>

            <div className="calc-history-actions">
              <button
                type="button"
                className="calc-download-btn"
                onClick={handleDownloadJson}
                disabled={todayVentas.length === 0}
              >
                <Download size={15} />
                <span>Exportar JSON</span>
              </button>

              <a href="/calculadora/detalles" className="calc-details-btn">
                <BarChart3 size={15} />
                <span>Ver detalles y estadísticas</span>
              </a>
            </div>
          </div>

          <div className="calc-totals-row calc-totals-3col">
            <div>
              <span>Total USD</span>
              <strong>{formatCookiePrice(totalSalesUsd, 'USD', bcvRate)}</strong>
            </div>
            <div>
              <span>Total Bolívares</span>
              <strong>
                Bs.{' '}
                {totalSalesBs.toLocaleString('es-VE', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>
            <div>
              <span>Bs. → USDT (aprox.)</span>
              <strong>
                ≈ ${(effectiveUsdtRate > 0 ? totalSalesBs / effectiveUsdtRate : 0).toFixed(2)} USDT
              </strong>
            </div>
          </div>

          {isLoading ? (
            <p className="calc-empty">Cargando ventas...</p>
          ) : todayVentas.length === 0 ? (
            <p className="calc-empty">Aún no hay ventas registradas hoy.</p>
          ) : (
            <ul className="calc-sales-list">
              {todayVentas.map((v) => (
                <li key={v.id} className="calc-sale-item">
                  <div className="calc-sale-main">
                    <div className="calc-sale-amounts">
                      <strong>${Number(v.montoUsd).toFixed(2)}</strong>
                      {!v.pagoEnDolares && (
                        <span className="calc-sale-bs">
                          Bs.{' '}
                          {Number(v.montoBs).toLocaleString('es-VE', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      )}
                    </div>
                    <div className="calc-sale-meta">
                      <span>
                        {v.fechaHoraExacta || `${v.fecha} ${v.hora}`} · Tasa{' '}
                        {Number(v.tasaBcv).toFixed(2)}
                      </span>
                      {v.pagoEnDolares && v.tipoDolares && (
                        <span className="calc-sale-usd-type">
                          USD · {v.tipoDolares}
                        </span>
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
                      <span className="calc-sale-uuid" title={v.uuid || v.id}>
                        UUID: {v.uuid || v.id}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="calc-delete-btn"
                    onClick={() => setSaleToDelete(v)}
                    aria-label="Eliminar venta"
                    title="Eliminar registro"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {showPaymentModal && (
        <div
          className="calc-modal-shade"
          onClick={() => setShowPaymentModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Medios de pago"
        >
          <div className="calc-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="calc-modal-close"
              onClick={() => setShowPaymentModal(false)}
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>

            <div className="calc-kicker">Datos para cobrar</div>
            <h2 className="calc-title" style={{ fontSize: '24px', marginBottom: '14px' }}>
              Medios de pago
            </h2>

            <div className="calc-payment-tabs" role="tablist">
              {PAYMENT_METHODS_CONFIG.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedPaymentTab === method.id}
                  className={`calc-payment-tab ${
                    selectedPaymentTab === method.id ? 'is-active' : ''
                  }`}
                  onClick={() => setSelectedPaymentTab(method.id)}
                >
                  {method.label}
                </button>
              ))}
            </div>

            {(() => {
              const activeMethod =
                PAYMENT_METHODS_CONFIG.find((m) => m.id === selectedPaymentTab) ||
                PAYMENT_METHODS_CONFIG[0];
              const allDataText = activeMethod.fields
                .map((f) => `${f.label}: ${f.value}`)
                .join(' · ');

              return (
                <div className="calc-payment-body">
                  <div className="calc-payment-fields">
                    {activeMethod.fields.map((field) => {
                      const key = `${activeMethod.id}-${field.label}`;
                      const isCopied = copiedFieldKey === key;
                      return (
                        <div key={key} className="calc-payment-field-row">
                          <div>
                            <span className="calc-payment-field-label">
                              {field.label}
                            </span>
                            <strong className="calc-payment-field-value">
                              {field.value}
                            </strong>
                          </div>
                          <button
                            type="button"
                            className="calc-copy-btn"
                            onClick={() => handleCopyPaymentValue(key, field.value)}
                          >
                            {isCopied ? <Check size={14} /> : <Copy size={14} />}
                            <span>{isCopied ? 'Copiado' : 'Copiar'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {activeMethod.fields.length > 1 && (
                    <button
                      type="button"
                      className="calc-copy-all-btn"
                      onClick={() =>
                        handleCopyPaymentValue(`${activeMethod.id}-all`, allDataText)
                      }
                    >
                      {copiedFieldKey === `${activeMethod.id}-all` ? (
                        <Check size={14} />
                      ) : (
                        <Copy size={14} />
                      )}
                      <span>
                        {copiedFieldKey === `${activeMethod.id}-all`
                          ? 'Datos copiados'
                          : 'Copiar todos los datos'}
                      </span>
                    </button>
                  )}

                  {activeMethod.qrEnabled !== false && (
                    <div className="calc-qr-slot">
                      {activeMethod.qrUrl ? (
                        <img
                          src={activeMethod.qrUrl}
                          alt={`QR de ${activeMethod.label}`}
                          className="calc-qr-img"
                        />
                      ) : (
                        <div className="calc-qr-placeholder">
                          <QrCode size={42} />
                          <span>QR escaneable de {activeMethod.label}</span>
                          <small>Espacio listo para colocar la imagen QR</small>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
      {showOrderPreview && (
        <div
          className="calc-modal-shade"
          onClick={() => setShowOrderPreview(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Preview de la orden"
        >
          <div className="calc-modal calc-preview-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="calc-modal-close"
              onClick={() => setShowOrderPreview(false)}
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>

            <div className="calc-kicker">Resumen de la Orden</div>
            <h2 className="calc-title" style={{ fontSize: '24px', marginBottom: '14px' }}>
              Preview del Pedido
            </h2>

            <div className="calc-preview-section">
              <span className="calc-preview-label">Galletas / Productos</span>
              {selectedProducts.length > 0 ? (
                <ul className="calc-preview-list">
                  {selectedProducts.map((item) => {
                    const catalogProd = productos.find((p) => p.id === item.id);
                    const unitPrice =
                      catalogProd && Number(catalogProd.precio_usd) > 0
                        ? Number(catalogProd.precio_usd)
                        : null;
                    return (
                      <li key={item.id}>
                        <span>
                          {item.nombre}
                          {item.cantidad > 1 ? ` ×${item.cantidad}` : ''}
                        </span>
                        <strong>
                          {unitPrice !== null
                            ? `$${(unitPrice * item.cantidad).toFixed(2)}`
                            : 'Sin precio fijo'}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="calc-preview-empty">Sin productos específicos seleccionados</p>
              )}
            </div>

            {selectedAmounts.length > 0 && (
              <div className="calc-preview-section">
                <span className="calc-preview-label">Montos sumados</span>
                <div className="calc-preview-chips">
                  {selectedAmounts.map((item, idx) => (
                    <span key={`${item.amount}-${idx}`} className="calc-preview-chip">
                      {item.label ? `${item.label} ($${item.amount})` : `$${item.amount}`}
                    </span>
                  ))}
                  {validInputUsd > 0 && (
                    <span className="calc-preview-chip">+ ${validInputUsd.toFixed(2)}</span>
                  )}
                </div>
              </div>
            )}

            <div className="calc-preview-totals">
              <div className="calc-preview-row">
                <span>Total en Dólares</span>
                <strong>${totalUsd.toFixed(2)} USD</strong>
              </div>

              {pagoEnDolares ? (
                <>
                  <div className="calc-preview-row">
                    <span>Opción de pago</span>
                    <strong>Dólares · {tipoDolares}</strong>
                  </div>
                  <div className="calc-preview-row is-highlight">
                    <span>Total a cobrar</span>
                    <strong>${totalUsd.toFixed(2)} USD</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="calc-preview-row">
                    <span>Tasa BCV aplicada</span>
                    <strong>Bs. {Number(parsedRate || 0).toFixed(2)}</strong>
                  </div>
                  <div className="calc-preview-row is-highlight">
                    <span>Total a cobrar (BCV)</span>
                    <strong>Bs. {formattedBs}</strong>
                  </div>
                </>
              )}

              {last4Digits && (
                <div className="calc-preview-row">
                  <span>Últimos 4 dígitos</span>
                  <strong>****{last4Digits}</strong>
                </div>
              )}

              {noteInput.trim() && (
                <div className="calc-preview-row">
                  <span>Nota</span>
                  <strong>{noteInput.trim()}</strong>
                </div>
              )}
            </div>

            <div className="calc-confirm-actions" style={{ marginTop: '16px' }}>
              <button
                type="button"
                className="calc-download-btn"
                onClick={handleCopyOrderPreview}
              >
                {copiedOrderPreview ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedOrderPreview ? 'Copiado' : 'Copiar resumen'}</span>
              </button>
              <button
                type="button"
                className="calc-submit-btn"
                onClick={() => setShowOrderPreview(false)}
                style={{ marginTop: 0 }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {saleToDelete && (
        <div
          className="calc-modal-shade"
          onClick={() => !isDeleting && setSaleToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar eliminación"
        >
          <div className="calc-modal calc-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="calc-modal-close"
              onClick={() => !isDeleting && setSaleToDelete(null)}
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>

            <div className="calc-kicker">Confirmar acción</div>
            <h2 className="calc-title" style={{ fontSize: '22px', marginBottom: '8px' }}>
              ¿Eliminar registro de venta?
            </h2>
            <p className="calc-storage-note" style={{ fontSize: '14px', marginBottom: '16px', color: '#444' }}>
              Vas a eliminar la venta de <strong>${Number(saleToDelete.montoUsd).toFixed(2)}</strong>
              {!saleToDelete.pagoEnDolares &&
                ` (Bs. ${Number(saleToDelete.montoBs).toLocaleString('es-VE', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })})`}
              {saleToDelete.fechaHoraExacta ? ` del ${saleToDelete.fechaHoraExacta}` : ''}. Esta
              acción no se puede deshacer.
            </p>

            <div className="calc-confirm-actions">
              <button
                type="button"
                className="calc-download-btn"
                onClick={() => setSaleToDelete(null)}
                disabled={isDeleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="calc-submit-btn"
                onClick={handleConfirmDeleteSale}
                disabled={isDeleting}
                style={{ marginTop: 0 }}
              >
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
