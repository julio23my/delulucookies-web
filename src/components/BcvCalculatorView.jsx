import React, { useState, useEffect } from 'react';
import { Download, Trash2, Check, Copy, RotateCcw, RefreshCw } from 'lucide-react';
import { ENV_CONFIG, formatCookiePrice } from '../data/cookiesData';

const LOCAL_STORAGE_KEY = 'delulu_ventas_json';

export default function BcvCalculatorView({ bcvRate, onBcvRateUpdated }) {
  const [usdInput, setUsdInput] = useState('');
  const [selectedAmounts, setSelectedAmounts] = useState([]);
  const [customRate, setCustomRate] = useState(String(bcvRate || ENV_CONFIG.bcvFallbackRate));
  const [last4Digits, setLast4Digits] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [pagoEnDolares, setPagoEnDolares] = useState(false);
  const [tipoDolares, setTipoDolares] = useState('Efectivo');

  const [ventas, setVentas] = useState([]);
  const [storageMode, setStorageMode] = useState('server'); // 'server' | 'local'
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshingBcv, setIsRefreshingBcv] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedBs, setCopiedBs] = useState(false);

  // Sincroniza tasa BCV cuando llega del servidor
  useEffect(() => {
    if (bcvRate) {
      setCustomRate(String(bcvRate));
    }
  }, [bcvRate]);

  // Carga inicial de ventas desde /api/ventas (con respaldo en localStorage si es dev local)
  useEffect(() => {
    let isMounted = true;

    async function loadSales() {
      try {
        const res = await fetch('/api/ventas', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data?.ventas)) {
            setVentas(data.ventas);
            setStorageMode('server');
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Fallback a localStorage en modo local sin backend
      }

      if (isMounted) {
        try {
          const cached = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
          setVentas(Array.isArray(cached) ? cached : []);
        } catch {
          setVentas([]);
        }
        setStorageMode('local');
        setIsLoading(false);
      }
    }

    loadSales();
    return () => {
      isMounted = false;
    };
  }, []);

  const parsedInputUsd = Number(String(usdInput).replace(',', '.'));
  const validInputUsd = !Number.isNaN(parsedInputUsd) && parsedInputUsd > 0 ? parsedInputUsd : 0;
  const selectedSumUsd = selectedAmounts.reduce((sum, val) => sum + val, 0);
  const totalUsd = Number((selectedSumUsd + validInputUsd).toFixed(2));

  const parsedRate = Number(String(customRate).replace(',', '.'));
  const isValidAmount = totalUsd > 0;
  const isValidRate = !Number.isNaN(parsedRate) && parsedRate > 0;
  const calculatedBs = isValidAmount && isValidRate ? totalUsd * parsedRate : 0;

  const handleAddPresetAmount = (amount) => {
    setSelectedAmounts((prev) => [...prev, amount]);
  };

  const handleAddCustomAmount = () => {
    if (validInputUsd <= 0) return;
    setSelectedAmounts((prev) => [...prev, Number(validInputUsd.toFixed(2))]);
    setUsdInput('');
  };

  const handleRemoveSelectedAt = (idx) => {
    setSelectedAmounts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRefreshBcv = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsRefreshingBcv(true);

    try {
      const res = await fetch('/api/bcv/refresh', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data?.rate && !Number.isNaN(Number(data.rate))) {
          const nextRate = Number(data.rate);
          setCustomRate(String(nextRate));
          if (onBcvRateUpdated) onBcvRateUpdated(nextRate);
          setStatusMessage(`Tasa BCV actualizada: Bs. ${nextRate.toFixed(2)}`);
          setTimeout(() => setStatusMessage(''), 3000);
          setIsRefreshingBcv(false);
          return;
        }
      }
    } catch {
      // Fallback: re-leer /bcv-rate.json sin caché
    }

    try {
      const localRes = await fetch('/bcv-rate.json', { cache: 'no-store' });
      if (localRes.ok) {
        const localData = await localRes.json();
        if (localData?.rate && !Number.isNaN(Number(localData.rate))) {
          const nextRate = Number(localData.rate);
          setCustomRate(String(nextRate));
          if (onBcvRateUpdated) onBcvRateUpdated(nextRate);
          setStatusMessage(`Tasa BCV leída: Bs. ${nextRate.toFixed(2)}`);
          setTimeout(() => setStatusMessage(''), 3000);
          setIsRefreshingBcv(false);
          return;
        }
      }
    } catch {
      // Ignora
    }

    setErrorMessage('No se pudo actualizar la tasa BCV en este momento.');
    setIsRefreshingBcv(false);
  };

  const formattedBs = calculatedBs.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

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
      // Ignora si el portapapeles no está disponible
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          montoUsd: totalUsd,
          tasaBcv: Number(parsedRate.toFixed(2)),
          pagoEnDolares,
          tipoDolares: pagoEnDolares ? tipoDolares : null,
          ultimos4Digitos: last4Digits || null,
          nota: noteInput.trim() || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ventas)) {
          setVentas(data.ventas);
          setStorageMode('server');
          setUsdInput('');
          setSelectedAmounts([]);
          setLast4Digits('');
          setNoteInput('');
          setPagoEnDolares(false);
          setTipoDolares('Efectivo');
          setStatusMessage('Venta guardada en ventas.json');
          setIsSaving(false);
          setTimeout(() => setStatusMessage(''), 3000);
          return;
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMessage(errData.error || 'No se pudo guardar la venta en el servidor.');
        setIsSaving(false);
        return;
      }
    } catch {
      // Fallback local si no hay API disponible
    }

    const now = new Date();
    const fechaVe = now.toLocaleDateString('es-VE', {
      timeZone: 'America/Caracas',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const horaVe = now.toLocaleTimeString('es-VE', {
      timeZone: 'America/Caracas',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    const uuid =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `venta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const localSale = {
      id: uuid,
      uuid,
      timestamp: now.toISOString(),
      fecha: fechaVe,
      hora: horaVe,
      fechaHoraExacta: `${fechaVe} ${horaVe}`,
      montoUsd: totalUsd,
      tasaBcv: Number(parsedRate.toFixed(2)),
      montoBs: Number(calculatedBs.toFixed(2)),
      pagoEnDolares,
      tipoDolares: pagoEnDolares ? tipoDolares : null,
      ultimos4Digitos: last4Digits || null,
      nota: noteInput.trim() || null,
    };

    const nextVentas = [localSale, ...ventas];
    setVentas(nextVentas);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextVentas));
    setStorageMode('local');
    setUsdInput('');
    setSelectedAmounts([]);
    setLast4Digits('');
    setNoteInput('');
    setPagoEnDolares(false);
    setTipoDolares('Efectivo');
    setStatusMessage('Venta guardada en JSON local');
    setIsSaving(false);
    setTimeout(() => setStatusMessage(''), 3000);
  };

  const handleDeleteSale = async (id) => {
    try {
      const res = await fetch(`/api/ventas/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.ventas)) {
          setVentas(data.ventas);
          return;
        }
      }
    } catch {
      // Fallback local
    }

    const nextVentas = ventas.filter((v) => v.id !== id);
    setVentas(nextVentas);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextVentas));
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(ventas, null, 2) + '\n'], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ventas.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSalesUsd = ventas.reduce((sum, v) => sum + (Number(v.montoUsd) || 0), 0);
  const totalSalesBs = ventas.reduce((sum, v) => sum + (Number(v.montoBs) || 0), 0);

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
            <div className="calc-badge">
              Tasa BCV: Bs. {Number(bcvRate).toFixed(2)}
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
        </header>

        <section className="calc-card" aria-label="Calculadora BCV y Registro de Ventas">
          <div className="calc-kicker">Herramienta Interna · Control de Caja</div>
          <h1 className="calc-title">Calculadora BCV &amp; Ventas</h1>

          <form onSubmit={handleSaveSale} className="calc-form">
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
            </div>

            {selectedAmounts.length > 0 && (
              <div className="calc-selected-bar" aria-label="Montos seleccionados para sumar">
                <div className="calc-selected-chips">
                  {selectedAmounts.map((amt, idx) => (
                    <button
                      key={`${amt}-${idx}`}
                      type="button"
                      className="calc-selected-chip"
                      onClick={() => handleRemoveSelectedAt(idx)}
                      title="Quitar este monto"
                    >
                      ${amt} ×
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
                  Total a cobrar en Bolívares
                  {isValidAmount && ` · $${totalUsd.toFixed(2)} USD`}
                </span>
                <div className="calc-result-value">Bs. {formattedBs}</div>
              </div>
              <button
                type="button"
                className="calc-copy-btn"
                onClick={handleCopyBs}
                disabled={!isValidAmount || !isValidRate}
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

            {errorMessage && <p className="calc-msg is-error">{errorMessage}</p>}
            {statusMessage && <p className="calc-msg is-ok">{statusMessage}</p>}

            <button
              type="submit"
              className="calc-submit-btn"
              disabled={isSaving || !isValidAmount || !isValidRate}
            >
              {isSaving ? 'Guardando...' : 'Guardar venta en JSON'}
            </button>
          </form>
        </section>

        <section className="calc-card calc-history-card" aria-label="Registro de Ventas">
          <div className="calc-history-head">
            <div>
              <h2>Registro de Ventas ({ventas.length})</h2>
              <p className="calc-storage-note">
                {storageMode === 'server'
                  ? 'Guardado en servidor (data/ventas.json)'
                  : 'Modo local (localStorage)'}
              </p>
            </div>

            <button
              type="button"
              className="calc-download-btn"
              onClick={handleDownloadJson}
              disabled={ventas.length === 0}
            >
              <Download size={15} />
              <span>Descargar JSON</span>
            </button>
          </div>

          <div className="calc-totals-row">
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
          </div>

          {isLoading ? (
            <p className="calc-empty">Cargando ventas...</p>
          ) : ventas.length === 0 ? (
            <p className="calc-empty">Aún no hay ventas registradas.</p>
          ) : (
            <ul className="calc-sales-list">
              {ventas.map((v) => (
                <li key={v.id} className="calc-sale-item">
                  <div className="calc-sale-main">
                    <div className="calc-sale-amounts">
                      <strong>${Number(v.montoUsd).toFixed(2)}</strong>
                      <span className="calc-sale-bs">
                        Bs.{' '}
                        {Number(v.montoBs).toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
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
                      {v.nota && <span className="calc-sale-note">{v.nota}</span>}
                      <span className="calc-sale-uuid" title={v.uuid || v.id}>
                        UUID: {v.uuid || v.id}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="calc-delete-btn"
                    onClick={() => handleDeleteSale(v.id)}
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
    </div>
  );
}
