export interface CookieConsentPreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'bagevim_cookie_consent_v1';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let gaInitialized = false;

export function getStoredCookieConsent(): CookieConsentPreferences | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent(prefs: Omit<CookieConsentPreferences, 'necessary' | 'updatedAt'>): CookieConsentPreferences {
  const fullPrefs: CookieConsentPreferences = {
    necessary: true,
    analytics: prefs.analytics,
    marketing: prefs.marketing,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(fullPrefs));
  } catch {
    // Ignore storage quota / private mode errors
  }

  applyAnalyticsConsent(fullPrefs);
  return fullPrefs;
}

function getMeasurementId(): string {
  return ((import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || '').trim();
}

function ensureGtagBootstrap() {
  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
}

export function initializeAnalyticsWithDefaultConsent() {
  const measurementId = getMeasurementId();
  ensureGtagBootstrap();

  // Google Consent Mode v2 default: denied until user explicitly accepts
  window.gtag?.('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  const existing = getStoredCookieConsent();
  if (existing) {
    applyAnalyticsConsent(existing);
  } else if (!measurementId) {
    // Analytics stays ready in local dataLayer until VITE_GA_MEASUREMENT_ID is configured
    return;
  }
}

export function applyAnalyticsConsent(prefs: CookieConsentPreferences) {
  ensureGtagBootstrap();

  window.gtag?.('consent', 'update', {
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
  });

  const measurementId = getMeasurementId();
  if (!prefs.analytics || !measurementId || gaInitialized) {
    return;
  }

  gaInitialized = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);

  window.gtag?.('js', new Date());
  window.gtag?.('config', measurementId, {
    anonymize_ip: true,
    send_page_view: false,
  });
}

export function trackPageView(path: string, title: string) {
  const consent = getStoredCookieConsent();
  if (!consent?.analytics) return;

  ensureGtagBootstrap();
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_title: title,
    page_location: window.location.href,
  });
}

export function trackEvent(eventName: string, params: Record<string, string | number | boolean | undefined> = {}) {
  const consent = getStoredCookieConsent();
  if (!consent?.analytics) return;

  ensureGtagBootstrap();
  window.gtag?.('event', eventName, params);
}
