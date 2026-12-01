import React, { useState, useMemo } from 'react';
import {
  X,
  Sparkles,
  Users,
  Calendar,
  MapPin,
  Waves,
  Star,
  Calculator,
  CheckCircle2,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface AiSmartConciergeModalProps {
  isOpen: boolean;
  villas: Villa[];
  onClose: () => void;
  onSelectVilla: (villa: Villa) => void;
  onBookVilla: (villa: Villa) => void;
}

type VibePreference = 'all' | 'mountain' | 'sea' | 'river';

export const AiSmartConciergeModal: React.FC<AiSmartConciergeModalProps> = ({
  isOpen,
  villas,
  onClose,
  onSelectVilla,
  onBookVilla,
}) => {
  const [guestCount, setGuestCount] = useState<number>(6);
  const [nightsCount, setNightsCount] = useState<number>(2);
  const [maxPerNightBudget, setMaxPerNightBudget] = useState<number>(450);
  const [vibe, setVibe] = useState<VibePreference>('all');
  const [mustHaveHeatedPool, setMustHaveHeatedPool] = useState<boolean>(true);
  const [mustHaveSauna, setMustHaveSauna] = useState<boolean>(false);

  useModalBehavior(isOpen, onClose);

  const recommendations = useMemo(() => {
    const scored = villas
      .filter((v) => v.period === 'gün')
      .map((villa) => {
        let score = 70;
        const reasons: string[] = [];

        // Budget check
        if (villa.price <= maxPerNightBudget) {
          score += 12;
          reasons.push(`Gecəlik büdcənizə (${maxPerNightBudget} ₼) tam uyğundur`);
        } else {
          score -= Math.min(25, Math.round((villa.price - maxPerNightBudget) / 15));
        }

        // Guest capacity check
        if (villa.capacity >= guestCount) {
          score += 10;
          reasons.push(`${guestCount} nəfərlik qonaq üçün genişdir (${villa.capacity} nəfər tutumlu)`);
        } else {
          score -= 18;
        }

        // Vibe / Landscape match
        if (vibe === 'mountain' && (villa.region === 'Qəbələ' || villa.region === 'Şəki' || villa.region === 'Naxçıvan' || villa.region === 'Gəncə')) {
          score += 8;
          reasons.push('Dağ və meşə panoraması istəyinizə uyğundur');
        } else if (vibe === 'sea' && villa.region === 'Bakı') {
          score += 10;
          reasons.push('Xəzər dəniz sahili (Mərdəkan / Bilgəh) istəyinizə uyğundur');
        } else if (vibe === 'river' && (villa.region === 'Quba' || villa.region === 'İsmayıllı')) {
          score += 9;
          reasons.push('Dağ çayı və meşə kənarı istəyinizə uyğundur');
        }

        // Pool & Sauna
        if (mustHaveHeatedPool && villa.hasPool) {
          score += 6;
          reasons.push(villa.poolType);
        }
        if (mustHaveSauna && villa.hasSauna) {
          score += 5;
          reasons.push('Sauna & Spa mövcuddur');
        }

        const discountPercent = nightsCount >= 7 ? 10 : nightsCount >= 3 ? 5 : 0;
        const rawTotal = villa.price * nightsCount;
        const totalForStay = Math.round(rawTotal * (1 - discountPercent / 100));
        const perPersonTotal = Math.max(1, Math.round(totalForStay / Math.max(1, guestCount)));
        const perPersonPerNight = Math.max(1, Math.round(perPersonTotal / Math.max(1, nightsCount)));

        return {
          villa,
          matchPercent: Math.min(99, Math.max(62, score)),
          reasons: reasons.slice(0, 3),
          totalForStay,
          perPersonTotal,
          perPersonPerNight,
          discountPercent,
        };
      })
      .sort((a, b) => b.matchPercent - a.matchPercent);

    return scored.slice(0, 3);
  }, [villas, guestCount, nightsCount, maxPerNightBudget, vibe, mustHaveHeatedPool, mustHaveSauna]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-5 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-amber-400/35 bg-neutral-900 p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          title="Bağla (ESC)"
          className="sticky float-right top-0 z-20 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-neutral-950 shadow-lg shadow-amber-500/25">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
              Azərbaycanda İlk — Ağıllı Seçim və Adambaşı Büdcə Kalkulyatoru
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              AI Bağ Evi Bələdçisi & Qrup Xərc Bölüşdürücüsü
            </h3>
          </div>
        </div>

        <p className="mt-2 text-xs text-neutral-400">
          Qonaq sayını, gecə müddətini və büdcənizi seçin — sistem sizə ən uyğun 3 bağ evini tapıb{' '}
          <strong className="text-amber-300">adambaşına düşən xərci</strong> avtomatik hesablasın.
        </p>

        {/* Interactive Controls */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 rounded-3xl border border-white/10 bg-neutral-950/90 p-5">
          {/* Guest Count */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                Qonaq Sayı (Ailə / Dostlar)
              </span>
              <strong className="text-amber-400 font-extrabold">{guestCount} nəfər</strong>
            </div>
            <input
              type="range"
              min={2}
              max={16}
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-500 mt-1">
              <span>2 nəfər</span>
              <span>8 nəfər</span>
              <span>16 nəfər</span>
            </div>
          </div>

          {/* Nights Count */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                Qalma Müddəti (Gecə)
              </span>
              <strong className="text-emerald-400 font-extrabold">
                {nightsCount} gecə {nightsCount >= 7 ? '(10% Endirim)' : nightsCount >= 3 ? '(5% Endirim)' : ''}
              </strong>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={nightsCount}
              onChange={(e) => setNightsCount(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-500 mt-1">
              <span>1 gecə</span>
              <span>3+ (5% endirim)</span>
              <span>7+ (10% endirim)</span>
            </div>
          </div>

          {/* Max Per Night Budget */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-neutral-300 flex items-center gap-1.5">
                <Calculator className="h-3.5 w-3.5 text-amber-400" />
                Maksimum Gecəlik Büdcə
              </span>
              <strong className="text-amber-400 font-extrabold">{maxPerNightBudget} ₼ / gün</strong>
            </div>
            <input
              type="range"
              min={180}
              max={750}
              step={20}
              value={maxPerNightBudget}
              onChange={(e) => setMaxPerNightBudget(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-500 mt-1">
              <span>180 ₼</span>
              <span>450 ₼</span>
              <span>750 ₼</span>
            </div>
          </div>
        </div>

        {/* Vibe & Amenity Quick Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Bütün Mənzərələr' },
              { id: 'mountain', label: 'Dağ & Şam Meşəsi (Qəbələ / Şəki / Göygöl)' },
              { id: 'sea', label: 'Xəzər Dəniz Sahili (Mərdəkan / Bilgəh)' },
              { id: 'river', label: 'Dağ Çayı & Meşə (Quba Qəçrəş / İsmayıllı)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setVibe(item.id as VibePreference)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  vibe === item.id
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'bg-neutral-950 text-neutral-400 hover:text-white border border-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={mustHaveHeatedPool}
                onChange={(e) => setMustHaveHeatedPool(e.target.checked)}
                className="accent-amber-400"
              />
              <Waves className="h-3.5 w-3.5 text-cyan-400" />
              <span>İsidilən Hovuz</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={mustHaveSauna}
                onChange={(e) => setMustHaveSauna(e.target.checked)}
                className="accent-amber-400"
              />
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>Sauna / Spa</span>
            </label>
          </div>
        </div>

        {/* AI Top 3 Matched Villas with Per-Person Cost Split */}
        <div className="mt-6 space-y-3.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Sizin Üçün Ən Uyğun 3 Seçim (Adambaşına Düşən Xərc Hesablaması İlə):
          </h4>

          {recommendations.map(({ villa, matchPercent, reasons, totalForStay, perPersonTotal, perPersonPerNight, discountPercent }, index) => (
            <div
              key={villa.id}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-3xl border border-white/15 bg-neutral-950/90 p-4 hover:border-amber-400/50 transition-all"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative h-24 w-32 rounded-2xl overflow-hidden shrink-0 border border-white/10">
                  <img
                    src={getOptimizedImageUrl(villa.imageUrl, 360, 72)}
                    alt={`${villa.title} — ${villa.region} AI tövsiyə bağ evi`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-neutral-950">
                    #{index + 1} · {matchPercent}% Uyğun
                  </span>
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h5 className="text-sm sm:text-base font-extrabold text-white truncate">
                      {villa.title}
                    </h5>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      {villa.rating.toFixed(2)}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span>
                      {villa.region} ({villa.zone}) · {villa.bedrooms} otaq · Maks {villa.capacity} nəfər
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {reasons.map((r, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Per-Person Split Cost Box */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
                <div className="text-left sm:text-right">
                  <span className="text-[11px] text-neutral-400 block">
                    {guestCount} nəfər arasında bölündükdə:
                  </span>
                  <div className="text-lg font-extrabold text-emerald-400">
                    Adambaşı {formatAzn(perPersonPerNight)} <span className="text-xs font-normal text-neutral-400">/ gecə</span>
                  </div>
                  <span className="text-[11px] text-neutral-300 block">
                    Cəmi {nightsCount} gecə: <strong className="text-amber-300">{formatAzn(totalForStay)}</strong>{' '}
                    (Adambaşı cəmi {formatAzn(perPersonTotal)})
                    {discountPercent > 0 ? ` · ${discountPercent}% Endirimli` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectVilla(villa);
                    }}
                    className="rounded-full border border-white/15 bg-neutral-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-neutral-700 cursor-pointer"
                  >
                    Detallar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBookVilla(villa);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <span>Bron Et</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
