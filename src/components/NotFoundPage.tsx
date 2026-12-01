import React from 'react';
import { Home, Compass, Phone, Search, ArrowLeft, MapPin } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';

interface NotFoundPageProps {
  requestedPath: string;
  onNavigateHome: () => void;
  onNavigateContact: () => void;
  onOpenBooking: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  requestedPath,
  onNavigateHome,
  onNavigateContact,
  onOpenBooking,
}) => {
  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="relative overflow-hidden rounded-[2.5rem] border border-white/15 bg-gradient-to-b from-neutral-900/90 via-neutral-950 to-neutral-900/90 p-8 sm:p-14 text-center shadow-2xl">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-3/4 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Compass className="h-3.5 w-3.5" />
            Xəta 404 · Səhifə Tapılmadı
          </span>

          <h1 className="mt-6 text-6xl sm:text-8xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent">
            404
          </h1>

          <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
            Axtardığınız bağ evi və ya səhifə tapılmadı
          </h2>

          <p className="mt-3 max-w-xl text-sm text-neutral-400 leading-relaxed">
            <span className="font-mono text-amber-300 break-all">{requestedPath}</span> ünvanı köçürülüb,
            silinib və ya səhv daxil edilib. Aşağıdakı keçidlərdən istifadə edərək Azərbaycanın bütün
            kupçalı bağ evlərinə baxa bilərsiniz.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-extrabold text-neutral-950 shadow-lg shadow-amber-500/25 hover:brightness-110 transition-all cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Ana Səhifəyə Qayıt</span>
            </button>

            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-6 py-3 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Bağ Evi Bron Et</span>
            </button>

            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-neutral-900 px-5 py-3 text-sm font-semibold text-neutral-200 hover:border-amber-400/50 hover:text-white transition-all cursor-pointer"
            >
              <Phone className="h-4 w-4 text-amber-400" />
              <span>Bizimlə Əlaqə</span>
            </button>
          </div>

          <div className="mt-10 grid w-full grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/10 pt-8 text-left">
            {[
              { title: 'Qəbələ & Quba Villaları', desc: 'Tufandağ, Nohurgöl və Qəçrəş dağ evləri' },
              { title: 'Bakı & Abşeron Bağları', desc: 'Mərdəkan, Bilgəh və Sea Breeze rezidensiyaları' },
              { title: '24/7 Qaynar Xətt', desc: SITE_CONFIG.contact.phoneDisplay },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={onNavigateHome}
                className="rounded-2xl border border-white/10 bg-neutral-900/70 p-4 hover:border-amber-400/40 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{item.title}</span>
                </div>
                <p className="mt-1 text-xs text-neutral-400">{item.desc}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-amber-300 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Əvvəlki səhifəyə qayıt</span>
          </button>
        </div>
      </div>
    </section>
  );
};
