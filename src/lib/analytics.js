import { initializeApp, getApps } from 'firebase/app';
import { getAnalytics, isSupported, logEvent } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

let analyticsPromise = null;

/**
 * Inicializa Firebase Analytics solo si las variables VITE_FIREBASE_* están configuradas
 * y el navegador soporta Analytics.
 */
async function getAnalyticsInstance() {
  if (!firebaseConfig.apiKey || !firebaseConfig.appId || !firebaseConfig.measurementId) {
    return null;
  }

  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const supported = await isSupported();
        if (!supported) return null;

        const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
        return getAnalytics(app);
      } catch {
        return null;
      }
    })();
  }

  return analyticsPromise;
}

/**
 * Registra una visita / cambio de vista en la aplicación (linkhub, home, store).
 */
export async function trackPageView(viewName) {
  const analytics = await getAnalyticsInstance();
  if (!analytics) return;

  logEvent(analytics, 'page_view', {
    page_title: `delulucookies - ${viewName}`,
    page_location: window.location.href,
    page_path: `/${viewName === 'linkhub' ? '' : viewName}`,
    view_name: viewName,
  });
}

/**
 * Registra un evento personalizado de clic o interacción en Firebase Analytics.
 */
export async function trackEvent(eventName, params = {}) {
  const analytics = await getAnalyticsInstance();
  if (!analytics) return;

  logEvent(analytics, eventName, params);
}
