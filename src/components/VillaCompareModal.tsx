import React from 'react';
import {
  X,
  Scale,
  Star,
  MapPin,
  Waves,
  FileCheck2,
  UserCheck,
  CheckCircle2,
  CalendarCheck,
  Trash2,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface VillaCompareModalProps {
  isOpen: boolean;
  compareVillas: Villa[];
  onClose: () => void;
  onRemoveFromCompare: (villaId: string) => void;
  onClearCompare: () => void;
  onSelectVilla: (villa: Villa) => void;
  onBookVilla: (villa: Villa) => void;
}

export const VillaCompareModal: React.FC<VillaCompareModalProps> = ({
  isOpen,
  compareVillas,
  onClose,
  onRemoveFromCompare,
  onClearCompare,
  onSelectVilla,
  onBookVilla,
}) => {
  useModalBehavior(isOpen && compareVillas.length > 0, onClose);

  if (!isOpen || compareVillas.length === 0) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-amber-400/35 bg-neutral-900 p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          title="Bağla (ESC)"
          className="sticky float-right top-0 z-20 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-neutral-950 shadow-lg">
              <Scale className="h-6 w-6" />
            </span>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                Azərbaycanda İlk — Bağ Evlərinin Yan-Yana Müqayisəsi
              </span>
              <h3 className="text-xl font-extrabold text-white">
                Seçilmiş Bağ Evlərinin Müqayisə Cədvəli ({compareVillas.length}/3)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClearCompare();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Siyahını Təmizlə</span>
          </button>
        </div>

        {/* Comparison Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          {compareVillas.map((v) => {
            const perPerson = Math.round(v.price / Math.max(1, v.capacity));
            return (
              <div
                key={v.id}
                className="flex flex-col justify-between rounded-3xl border border-white/15 bg-neutral-950/90 overflow-hidden"
              >
                <div>
                  <div className="relative h-44 w-full">
                    <img
                      src={getOptimizedImageUrl(v.imageUrl, 520, 75)}
                      alt={`${v.title} — ${v.region} müqayisə şəkli`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveFromCompare(v.id)}
                      className="absolute top-2.5 right-2.5 rounded-full bg-black/75 p-1.5 text-neutral-300 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      title="Müqayisədən çıxar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <span className="absolute bottom-2.5 left-2.5 rounded-full bg-amber-400 px-3 py-0.5 text-xs font-extrabold text-neutral-950">
                      {formatAzn(v.price)} / {v.period}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div>
                      <h4 className="text-sm font-extrabold text-white line-clamp-1">{v.title}</h4>
                      <p className="text-neutral-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 text-amber-400 shrink-0" />
                        <span>{v.region} · {v.zone}</span>
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-3">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Reytinq:</span>
                        <span className="font-bold text-amber-400 flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {v.rating.toFixed(2)} ({v.reviewsCount} rəy)
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Tam Tutumda Adambaşı:</span>
                        <span className="font-extrabold text-emerald-400">~{perPerson} ₼ / nəfər</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Qonaq Tutumu:</span>
                        <span className="font-bold text-white">{v.capacity} nəfər</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Otaq və Sanitar Qovşaq:</span>
                        <span className="font-bold text-white">{v.bedrooms} yataq / {v.bathrooms} s/q</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Həyət və Ev Sahəsi:</span>
                        <span className="font-bold text-white">{v.landArea} sot · {v.houseArea} m²</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Hovuz Növü:</span>
                        <span className="font-semibold text-cyan-300 flex items-center gap-1">
                          <Waves className="h-3 w-3" />
                          {v.poolType}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Sauna & Bilyard:</span>
                        <span className="font-semibold text-white">
                          {v.hasSauna ? 'Sauna Var' : 'Sauna Yox'} · {v.hasBilliards ? 'Bilyard Var' : 'Bilyard Yox'}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Rəsmi Kupça Kodu:</span>
                        <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                          <FileCheck2 className="h-3 w-3" />
                          {v.kupcaCode || 'KUP-AZ-104501'}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Sahibkar:</span>
                        <span className="font-semibold text-white flex items-center gap-1">
                          <UserCheck className="h-3 w-3 text-amber-400" />
                          {v.hostName || 'Təsdiqli Sahibkar'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectVilla(v);
                    }}
                    className="flex-1 rounded-xl border border-white/15 bg-neutral-800 py-2 text-xs font-bold text-white hover:bg-neutral-700 cursor-pointer"
                  >
                    Baxış
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBookVilla(v);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    <span>Bron Et</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
