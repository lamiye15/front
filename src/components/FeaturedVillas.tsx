import React, { useState, useEffect } from 'react';
import { Villa } from '../data/villas';
import { formatAzn, filterVillas, VillaFilters } from '../utils/ticker';
import { OptimizedImage } from './OptimizedImage';
import {
  MapPin,
  Waves,
  Eye,
  UserCheck,
  Star,
  FileCheck2,
  Heart,
  Scale,
  Search,
  Sparkles,
  Users,
  Loader2,
  RotateCcw,
} from 'lucide-react';

interface FeaturedVillasProps {
  villas: Villa[];
  isLoading?: boolean;
  activeFilters: VillaFilters;
  favoriteIds?: string[];
  compareIds?: string[];
  onSelectVilla: (villa: Villa) => void;
  onFilterChange: (filters: VillaFilters) => void;
  onToggleFavorite?: (villaId: string) => void;
  onToggleCompare?: (villa: Villa) => void;
  onOpenAiConcierge?: () => void;
  onOpenKupcaChecker?: () => void;
}

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc' | 'capacity-desc';

export const FeaturedVillas: React.FC<FeaturedVillasProps> = ({
  villas,
  isLoading = false,
  activeFilters,
  favoriteIds = [],
  compareIds = [],
  onSelectVilla,
  onFilterChange,
  onToggleFavorite,
  onToggleCompare,
  onOpenAiConcierge,
  onOpenKupcaChecker,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  // Reset local search/favorites override when user selects a region or "Bütün Azərbaycanı Göstər"
  useEffect(() => {
    setOnlyFavorites(false);
    setSearchTerm('');
    setVisibleCount(12);
  }, [activeFilters.region, activeFilters.type, activeFilters.hasPool]);

  useEffect(() => {
    setVisibleCount(12);
  }, [searchTerm, sortMode, onlyFavorites]);

  const baseFiltered = filterVillas(villas, activeFilters);

  const filtered = baseFiltered
    .filter((v) => {
      if (onlyFavorites && !favoriteIds.includes(v.id)) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        v.title.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q) ||
        v.zone.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q) ||
        (v.hostName || '').toLowerCase().includes(q) ||
        (v.kupcaCode || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortMode === 'price-asc') return a.price - b.price;
      if (sortMode === 'price-desc') return b.price - a.price;
      if (sortMode === 'rating-desc') return b.rating - a.rating;
      if (sortMode === 'capacity-desc') return b.capacity - a.capacity;
      return Number(b.featured) - Number(a.featured);
    });

  const regions = [
    { label: 'Bütün Azərbaycan', value: 'Bütün regionlar' },
    { label: 'Qəbələ', value: 'Qəbələ' },
    { label: 'Quba', value: 'Quba' },
    { label: 'Bakı (Abşeron)', value: 'Bakı' },
    { label: 'Naxçıvan', value: 'Naxçıvan' },
    { label: 'Gəncə & Göygöl', value: 'Gəncə' },
    { label: 'İsmayıllı', value: 'İsmayıllı' },
    { label: 'Şəki', value: 'Şəki' },
  ];

  return (
    <section id="villas-grid" className="scroll-mt-24 sm:scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
      <div className="relative overflow-hidden rounded-[2.5rem] sm:rounded-[3.5rem] md:rounded-[4rem] border border-white/20 bg-gradient-to-b from-neutral-900/95 via-neutral-950 to-neutral-900/95 p-6 sm:p-10 shadow-[0_0_90px_-20px_rgba(245,158,11,0.2),inset_0_0_30px_rgba(255,255,255,0.03)] ring-1 ring-white/10">
        {/* Ambient Glow */}
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-40 w-4/5 rounded-[50%] bg-radial from-amber-400/20 via-amber-500/5 to-transparent blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 h-40 w-4/5 rounded-[50%] bg-radial from-amber-400/15 via-amber-500/5 to-transparent blur-2xl" />

        {/* Section Header */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 border-b border-white/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-amber-400/10 border border-amber-400/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-400">
              30 Təsdiqlənmiş Sahibkar · {villas.length} Kupçalı Bağ Evi
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
              Azərbaycanın Bütün Bölgələri Üzrə Bağ Evləri və Villalar
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-neutral-400 flex flex-wrap items-center gap-2">
              <span>
                {filtered.length} aktiv təklif tapıldı · Hər bir mülkün Kupça kodu, sahibkarı və adambaşı qiyməti göstərilir
              </span>
              {isLoading && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Məlumatlar yenilənir...</span>
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenAiConcierge && (
              <button
                type="button"
                onClick={onOpenAiConcierge}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2 text-xs font-extrabold text-neutral-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition-all cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Bələdçi & Adambaşı Büdcə</span>
              </button>
            )}

            {onOpenKupcaChecker && (
              <button
                type="button"
                onClick={onOpenKupcaChecker}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all cursor-pointer"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>Kupça Yoxla</span>
              </button>
            )}
          </div>
        </div>

        {/* Region Filter Capsules & Instant Search / Sort Bar */}
        <div className="relative z-10 mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-neutral-950/80 rounded-full border border-white/10 backdrop-blur-md">
            {regions.map((reg) => {
              const isActive =
                (reg.value === 'Bütün regionlar' && (!activeFilters.region || activeFilters.region === 'Bütün regionlar')) ||
                activeFilters.region === reg.value;

              return (
                <button
                  key={reg.value}
                  type="button"
                  onClick={() => onFilterChange({ ...activeFilters, region: reg.value })}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-400 text-neutral-950 font-bold shadow-md shadow-amber-400/20'
                      : 'text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {reg.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search by Title, Host or Kupça Code */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                placeholder="Villa adı, sahibkar adı və ya Kupça kodu (KUP-AZ-...) ilə axtar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-full border border-white/10 bg-neutral-950/90 pl-10 pr-4 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  onlyFavorites
                    ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                    : 'border-white/10 bg-neutral-950 text-neutral-300 hover:text-white'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-rose-400 text-rose-400' : 'text-rose-400'}`} />
                <span>Seçilmişlər ({favoriteIds.length})</span>
              </button>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="rounded-full border border-white/10 bg-neutral-950 px-3.5 py-2 text-xs font-semibold text-neutral-200 focus:border-amber-400 focus:outline-none cursor-pointer"
              >
                <option value="featured">Sıralama: VIP & Seçilmişlər</option>
                <option value="price-asc">Qiymət: Ucuzdan Bahaya</option>
                <option value="price-desc">Qiymət: Bahadan Ucuza</option>
                <option value="rating-desc">Reytinq: Ən Yüksək Ulduz</option>
                <option value="capacity-desc">Tutum: Böyük Qonaq Qrupu</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid of Villas (with Skeleton Loading & Empty State) */}
        <div className="relative z-10 mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {isLoading && villas.length === 0 ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={`skeleton-${idx}`}
                aria-hidden="true"
                className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/90 animate-pulse"
              >
                <div className="h-64 w-full bg-neutral-800/80" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-2/3 rounded-full bg-neutral-800" />
                  <div className="h-5 w-5/6 rounded-full bg-neutral-800" />
                  <div className="h-3 w-1/2 rounded-full bg-neutral-800" />
                  <div className="h-10 w-full rounded-xl bg-neutral-800/60" />
                  <div className="flex items-center justify-between pt-2">
                    <div className="h-6 w-24 rounded-full bg-neutral-800" />
                    <div className="h-8 w-20 rounded-full bg-neutral-800" />
                  </div>
                </div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-white/10 bg-neutral-950/80 p-10 text-center space-y-3">
              <p className="text-base font-bold text-white">Seçilmiş filtrlərə uyğun bağ evi tapılmadı</p>
              <p className="text-xs text-neutral-400">
                Axtarış sözünü və ya bölgə filtrini sıfırlayaraq bütün {villas.length} elana baxa bilərsiniz.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setOnlyFavorites(false);
                  onFilterChange({ region: 'Bütün regionlar', type: 'Bütün növlər' });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Filtrləri Sıfırla</span>
              </button>
            </div>
          ) : (
            filtered.slice(0, visibleCount).map((villa) => {
              const isFav = favoriteIds.includes(villa.id);
              const isCompared = compareIds.includes(villa.id);
              const perPersonPrice = Math.max(15, Math.round(villa.price / Math.max(1, villa.capacity)));

              return (
                <div
                  key={villa.id}
                  onClick={() => onSelectVilla(villa)}
                  className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/90 transition-all duration-300 hover:border-amber-400/60 hover:shadow-2xl hover:shadow-amber-500/15 hover:scale-[1.012] cursor-pointer"
                >
                  {/* Optimized Image Thumbnail */}
                  <div className="relative h-64 w-full overflow-hidden bg-neutral-950">
                    <OptimizedImage
                      src={villa.imageUrl}
                      alt={`${villa.title} — ${villa.region}, ${villa.zone} ${villa.hasPool ? 'hovuzlu ' : ''}bağ evi`}
                      targetWidth={720}
                      quality={75}
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-transparent" />

                  {villa.badge && (
                    <div className="absolute top-3.5 left-3.5 rounded-full bg-amber-500/95 px-3 py-1 text-[11px] font-bold text-neutral-950 shadow-md">
                      {villa.badge}
                    </div>
                  )}

                  {/* Top Right Action Buttons: Star Rating, Favorite Heart, Compare Scale */}
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                    <div className="flex items-center gap-1 rounded-full bg-neutral-950/90 px-2.5 py-1 text-xs font-bold text-amber-400 border border-amber-400/30 shadow-md">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{villa.rating.toFixed(2)}</span>
                      <span className="text-[10px] text-neutral-400 font-normal">({villa.reviewsCount})</span>
                    </div>

                    {onToggleCompare && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCompare(villa);
                        }}
                        title="Müqayisə cədvəlinə əlavə et"
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all cursor-pointer ${
                          isCompared
                            ? 'bg-amber-400 text-neutral-950 border-amber-300 shadow-lg'
                            : 'bg-neutral-950/90 text-neutral-300 border-white/15 hover:text-amber-300'
                        }`}
                      >
                        <Scale className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(villa.id);
                        }}
                        title="Seçilmişlərə əlavə et"
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all cursor-pointer ${
                          isFav
                            ? 'bg-rose-500 text-white border-rose-400 shadow-lg'
                            : 'bg-neutral-950/90 text-neutral-300 border-white/15 hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-white' : ''}`} />
                      </button>
                    )}
                  </div>

                  {villa.kupcaCode && (
                    <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-emerald-950/95 px-2.5 py-1 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                      <FileCheck2 className="h-3 w-3 text-emerald-400" />
                      <span>Kupça: {villa.kupcaCode}</span>
                    </div>
                  )}

                  <div className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white border border-white/10">
                    {villa.viewType}
                  </div>
                </div>

                {/* Villa Card Content */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-neutral-400">
                    <span className="font-bold text-amber-400">{villa.region}</span>
                    <span>·</span>
                    <span>{villa.zone}</span>
                    <span>·</span>
                    <span>{villa.landArea} sot</span>
                    <span>·</span>
                    <span>{villa.houseArea} m²</span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                    {villa.title}
                  </h3>

                  <p className="mt-1 text-xs text-neutral-400 line-clamp-1 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-neutral-500 shrink-0" />
                    <span>{villa.location}</span>
                  </p>

                  {villa.hostName && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl bg-neutral-950/70 border border-white/5 px-3 py-1.5 text-[11px] text-neutral-300">
                      <span className="flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-amber-400" />
                        <span>
                          Sahibkar: <strong className="text-white">{villa.hostName}</strong>
                        </span>
                      </span>
                      <span className="text-neutral-500 font-mono text-[10px]">{villa.hostId}</span>
                    </div>
                  )}

                  {/* Specs & Amenities */}
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-neutral-300">
                    <span>{villa.bedrooms} yataq otağı</span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-amber-400" />
                      {villa.capacity} nəfərlik
                    </span>
                    <span className="flex items-center gap-1 text-cyan-300">
                      <Waves className="h-3.5 w-3.5" />
                      <span>Hovuz</span>
                    </span>
                  </div>

                  {/* Price, Per-Person Split Hint & CTA */}
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl font-extrabold text-amber-400">
                          {formatAzn(villa.price)}
                        </span>
                        <span className="text-xs text-neutral-400">/{villa.period}</span>
                      </div>
                      {villa.period === 'gün' && (
                        <span className="text-[11px] font-semibold text-emerald-400 block">
                          Adambaşı ~{perPersonPrice} ₼ / gecə
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      className="flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white group-hover:bg-amber-400 group-hover:text-neutral-950 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Baxış</span>
                    </button>
                  </div>
                </div>
                </div>
              );
            })
          )}
        </div>

        {/* Progressive Load More button for smooth mobile performance */}
        {filtered.length > visibleCount && (
          <div className="relative z-10 mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 12)}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-6 py-3 text-xs sm:text-sm font-extrabold text-amber-300 hover:bg-amber-400 hover:text-neutral-950 transition-all cursor-pointer"
            >
              <span>Daha çox bağ evi göstər ({filtered.length - visibleCount} qalıb)</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
