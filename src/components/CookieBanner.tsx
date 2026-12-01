import React, { useState, useEffect } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  CookieConsentPreferences,
  getStoredCookieConsent,
  saveCookieConsent,
} from '../utils/analytics';

interface CookieBannerProps {
  forceOpen?: boolean;
  onCloseForced?: () => void;
  onNavigatePrivacy: () => void;
  onConsentSaved?: (prefs: CookieConsentPreferences) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  forceOpen = false,
  onCloseForced,
  onNavigatePrivacy,
  onConsentSaved,
}) => {
  const [visible, setVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const existing = getStoredCookieConsent();
    if (!existing) {
      setVisible(true);
    } else {
      setAnalyticsEnabled(existing.analytics);
      setMarketingEnabled(existing.marketing);
    }
  }, []);

  useEffect(() => {
    if (forceOpen) {
      const existing = getStoredCookieConsent();
      if (existing) {
        setAnalyticsEnabled(existing.analytics);
        setMarketingEnabled(existing.marketing);
      }
      setVisible(true);
      setShowSettings(true);
    }
  }, [forceOpen]);

  if (!visible) return null;

  const commit = (analytics: boolean, marketing: boolean) => {
    const saved = saveCookieConsent({ analytics, marketing });
    setVisible(false);
    setShowSettings(false);
    onCloseForced?.();
    onConsentSaved?.(saved);
  };

  return (
    <div
      role="dialog"
      aria-label="Çerez razılığı tənzimləmələri"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-6 md:right-auto md:max-w-lg z-50 rounded-3xl border border-amber-400/35 bg-neutral-950/95 p-4 sm:p-5 shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400 shrink-0">
            <Cookie className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-white">Çerez (Cookie) Tənzimləmələri</h3>
            <p className="text-[11px] text-neutral-400">bagevim.az · Məxfilik və Analitika</p>
          </div>
        </div>

        {forceOpen && (
          <button
            type="button"
            onClick={() => {
              setVisible(false);
              setShowSettings(false);
              onCloseForced?.();
            }}
            aria-label="Bağla"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-3 text-xs text-neutral-300 leading-relaxed">
        Saytın düzgün işləməsi, bağ evi axtarış təcrübənizi yaxşılaşdırmaq və ziyarət analitikasını ölçmək
        üçün çerezlərdən istifadə edirik. Ətraflı məlumat üçün{' '}
        <button
          type="button"
          onClick={onNavigatePrivacy}
          className="text-amber-400 font-semibold hover:underline cursor-pointer"
        >
          Gizlilik Siyasəti
        </button>{' '}
        səhifəsinə baxa bilərsiniz.
      </p>

      {showSettings && (
        <div className="mt-3.5 space-y-2 rounded-2xl border border-white/10 bg-neutral-900/80 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <strong className="text-white block flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Zəruri çerezlər
              </strong>
              <span className="text-[11px] text-neutral-400">Sessiya, təhlükəsizlik və favoritlər üçün vacibdir.</span>
            </div>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Həmişə Aktiv
            </span>
          </div>

          <label className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 cursor-pointer">
            <div>
              <strong className="text-white block">Analitika çerezləri (GA4)</strong>
              <span className="text-[11px] text-neutral-400">Hansı bölgələrin və villaların populyar olduğunu ölçür.</span>
            </div>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="h-4 w-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 cursor-pointer">
            <div>
              <strong className="text-white block">Marketinq çerezləri</strong>
              <span className="text-[11px] text-neutral-400">Mövsümi kampaniya və endirim təklifləri üçün.</span>
            </div>
            <input
              type="checkbox"
              checked={marketingEnabled}
              onChange={(e) => setMarketingEnabled(e.target.checked)}
              className="h-4 w-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => commit(true, true)}
          className="flex-1 min-w-[130px] rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2 text-xs font-extrabold text-neutral-950 hover:brightness-110 transition-all cursor-pointer"
        >
          Hamısını Qəbul Et
        </button>

        {showSettings ? (
          <button
            type="button"
            onClick={() => commit(analyticsEnabled, marketingEnabled)}
            className="flex-1 min-w-[130px] rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          >
            Seçimi Yadda Saxla
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:border-amber-400/50 hover:text-white transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Tənzimlə</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => commit(false, false)}
          className="rounded-full border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          Yalnız Zəruri
        </button>
      </div>
    </div>
  );
};
