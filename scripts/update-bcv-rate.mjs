#!/usr/bin/env node
/**
 * Script de consulta de la tasa oficial del BCV (Banco Central de Venezuela) USD -> Bs.
 * Fuente primaria: directamente https://www.bcv.org.ve/ (con fallback a DolarApi y OpenER).
 * Guarda el resultado en `public/bcv-rate.json` y actualiza `VITE_BCV_FALLBACK_RATE` en `.env`.
 */

import fs from 'node:fs/promises';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_JSON_PATH = path.join(ROOT_DIR, 'public', 'bcv-rate.json');
const ENV_PATH = path.join(ROOT_DIR, '.env');

function fetchHtmlInsecure(url, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        rejectUnauthorized: false,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DeluluCookiesBot/1.0)',
          Accept: 'text/html',
        },
      },
      (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`BCV respondió con status ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve(body));
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Timeout consultando bcv.org.ve'));
    });
    req.on('error', reject);
  });
}

async function fetchFromBcvDirect() {
  const html = await fetchHtmlInsecure('https://www.bcv.org.ve/');
  const dolarSection = html.match(/id=["']dolar["'][\s\S]{0,1000}?<strong[^>]*>\s*([\d.,]+)\s*<\/strong>/i);
  if (!dolarSection) {
    throw new Error('No se encontró el valor USD en bcv.org.ve');
  }
  const normalized = dolarSection[1].replace(/\./g, '').replace(',', '.');
  const rate = Number(normalized);
  if (!rate || Number.isNaN(rate)) {
    throw new Error(`Valor USD inválido en bcv.org.ve: ${dolarSection[1]}`);
  }

  const dateMatch = html.match(/property=["']dc:date["'][^>]*content=["']([^"']+)["']/i);
  return {
    rate: Number(rate.toFixed(2)),
    source: 'BCV Oficial (bcv.org.ve)',
    updatedAt: dateMatch ? dateMatch[1] : new Date().toISOString(),
  };
}

async function fetchFromDolarApi() {
  const response = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`DolarApi respondió con status ${response.status}`);
  }
  const data = await response.json();
  const rate = Number(data?.promedio || data?.venta);
  if (!rate || Number.isNaN(rate)) {
    throw new Error('Respuesta inválida de DolarApi');
  }
  return {
    rate: Number(rate.toFixed(2)),
    source: 'BCV Oficial (vía ve.dolarapi.com)',
    updatedAt: data?.fechaActualizacion || new Date().toISOString(),
  };
}

async function fetchFromOpenErApi() {
  const response = await fetch('https://open.er-api.com/v6/latest/USD', {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`ExchangeRate API respondió con status ${response.status}`);
  }
  const data = await response.json();
  const rate = Number(data?.rates?.VES);
  if (!rate || Number.isNaN(rate)) {
    throw new Error('No se encontró tasa VES en ExchangeRate API');
  }
  return {
    rate: Number(rate.toFixed(2)),
    source: 'BCV Oficial (vía open.er-api.com)',
    updatedAt: data?.time_last_update_utc || new Date().toISOString(),
  };
}

async function fetchUsdtFromDolarApiParalelo() {
  const response = await fetch('https://ve.dolarapi.com/v1/dolares/paralelo', {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`DolarApi paralelo respondió con status ${response.status}`);
  }
  const data = await response.json();
  const rate = Number(data?.promedio || data?.venta);
  if (!rate || Number.isNaN(rate)) {
    throw new Error('Respuesta inválida de DolarApi paralelo');
  }
  return {
    rate: Number(rate.toFixed(2)),
    source: 'USDT Paralelo (ve.dolarapi.com)',
    updatedAt: data?.fechaActualizacion || new Date().toISOString(),
  };
}

async function fetchUsdtFromBinanceP2P() {
  const response = await fetch(
    'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        asset: 'USDT',
        fiat: 'VES',
        tradeType: 'BUY',
        transAmount: 50000,
        page: 1,
        rows: 10,
      }),
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!response.ok) {
    throw new Error(`Binance P2P respondió con status ${response.status}`);
  }
  const data = await response.json();
  const prices = (data?.data || [])
    .filter((item) => item?.privilegeDesc == null) // Excluye anuncios promocionados si los hubiera
    .map((item) => Number(item?.adv?.price))
    .filter((p) => !Number.isNaN(p) && p > 0)
    .slice(0, 8)
    .sort((a, b) => a - b);
  if (prices.length === 0) {
    throw new Error('Sin anuncios válidos en Binance P2P');
  }
  const median = prices[Math.floor(prices.length / 2)];
  return {
    rate: Number(median.toFixed(2)),
    source: 'Binance P2P Compra (USDT/VES)',
    updatedAt: new Date().toISOString(),
  };
}

async function getCurrentFallbackFromEnv(varName = 'VITE_BCV_FALLBACK_RATE', defaultVal = 928.55) {
  try {
    const envContent = await fs.readFile(ENV_PATH, 'utf-8');
    const regex = new RegExp(`^${varName}=(.+)$`, 'm');
    const match = envContent.match(regex);
    if (match && !Number.isNaN(Number(match[1]))) {
      return Number(match[1]);
    }
  } catch {
    // Ignorar si no existe
  }
  return defaultVal;
}

async function updateEnvFile(newRate, newUsdtRate) {
  try {
    let envContent = await fs.readFile(ENV_PATH, 'utf-8');
    const upsertVar = (key, val) => {
      const rx = new RegExp(`^${key}=.*`, 'm');
      if (rx.test(envContent)) {
        envContent = envContent.replace(rx, `${key}=${val}`);
      } else {
        envContent += `\n${key}=${val}\n`;
      }
    };
    upsertVar('VITE_BCV_FALLBACK_RATE', newRate);
    if (newUsdtRate) {
      upsertVar('VITE_USDT_FALLBACK_RATE', newUsdtRate);
    }
    await fs.writeFile(ENV_PATH, envContent, 'utf-8');
  } catch (err) {
    console.warn('No se pudo actualizar .env:', err.message);
  }
}

async function main() {
  console.log('🇻🇪 Consultando tasa oficial del BCV (USD -> Bs.)...');
  let result = null;

  try {
    result = await fetchFromBcvDirect();
  } catch (err0) {
    console.warn(`⚠️ bcv.org.ve falló (${err0.message}). Probando DolarApi...`);
    try {
      result = await fetchFromDolarApi();
    } catch (err1) {
      console.warn(`⚠️ DolarApi falló (${err1.message}). Probando respaldo...`);
      try {
        result = await fetchFromOpenErApi();
      } catch (err2) {
        const fallbackRate = await getCurrentFallbackFromEnv('VITE_BCV_FALLBACK_RATE', 928.55);
        console.warn(
          `⚠️ Sin conexión externa (${err2.message}). Usando tasa de respaldo configurada: Bs. ${fallbackRate}`
        );
        result = {
          rate: fallbackRate,
          source: 'Tasa BCV (Respaldo Local .env)',
          updatedAt: new Date().toISOString(),
        };
      }
    }
  }

  console.log('💱 Consultando tasa aproximada de compra USDT -> Bs...');
  let usdtResult = null;
  try {
    usdtResult = await fetchUsdtFromBinanceP2P();
  } catch (errU1) {
    console.warn(`⚠️ Binance P2P falló (${errU1.message}). Probando DolarApi paralelo...`);
    try {
      usdtResult = await fetchUsdtFromDolarApiParalelo();
    } catch (errU2) {
      const fallbackUsdt = await getCurrentFallbackFromEnv(
        'VITE_USDT_FALLBACK_RATE',
        result.rate
      );
      console.warn(
        `⚠️ No se pudo consultar USDT (${errU2.message}). Usando respaldo: Bs. ${fallbackUsdt}`
      );
      usdtResult = {
        rate: fallbackUsdt,
        source: 'USDT (Respaldo Local .env)',
        updatedAt: new Date().toISOString(),
      };
    }
  }

  const payload = {
    currencyPair: 'USD/VES',
    rate: result.rate,
    source: result.source,
    updatedAt: result.updatedAt,
    usdtRate: usdtResult.rate,
    usdtSource: usdtResult.source,
    usdtUpdatedAt: usdtResult.updatedAt,
    fetchedAt: new Date().toISOString(),
  };

  await fs.writeFile(PUBLIC_JSON_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  await updateEnvFile(result.rate, usdtResult.rate);

  console.log(`✅ Tasa BCV actualizada: 1 USD = Bs. ${result.rate} (${result.source})`);
  console.log(`✅ Tasa USDT aproximada: 1 USDT = Bs. ${usdtResult.rate} (${usdtResult.source})`);
  console.log(`📄 Guardado en: ${PUBLIC_JSON_PATH}`);
}

main();
