import React, { useState } from 'react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import {
  MapPin,
  ThermometerSun,
  Navigation,
  FileCheck2,
  Waves,
  Sparkles,
  ArrowUpRight,
  Compass,
  Car,
  Mountain,
} from 'lucide-react';

interface AzerbaijanInteractiveMapProps {
  villas: Villa[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  onSelectVilla: (villa: Villa) => void;
  onOpenKupcaChecker: () => void;
}

interface RegionHotspot {
  id: 'Qəbələ' | 'Quba' | 'Bakı' | 'Naxçıvan' | 'Gəncə' | 'İsmayıllı' | 'Şəki';
  label: string;
  subLabel: string;
  xPercent: number; // Position on custom SVG Azerbaijan map
  yPercent: number;
  distanceFromBakuKm: number;
  driveTime: string;
  elevationM: number;
  airTempC: number;
  poolTempC: number;
  weatherLabel: string;
  topLandmark: string;
}

const AZ_HOTSPOTS: RegionHotspot[] = [
  {
    id: 'Qəbələ',
    label: 'Qəbələ',
    subLabel: 'Tufandağ & Nohurgöl',
    xPercent: 46,
    yPercent: 32,
    distanceFromBakuKm: 215,
    driveTime: '2 saat 45 dəq',
    elevationM: 950,
    airTempC: 21,
    poolTempC: 29,
    weatherLabel: 'Təmiz dağ havası · Şam meşəsi',
    topLandmark: 'Tufandağ Kanat & Nohurgöl',
  },
  {
    id: 'Quba',
    label: 'Quba',
    subLabel: 'Qəçrəş & Qudyalçay',
    xPercent: 64,
    yPercent: 21,
    distanceFromBakuKm: 168,
    driveTime: '2 saat',
    elevationM: 820,
    airTempC: 20,
    poolTempC: 28,
    weatherLabel: 'Meşə sərinliyi · Dağ çayı',
    topLandmark: 'Qəçrəş Meşəsi & Xınalıq yolu',
  },
  {
    id: 'Bakı',
    label: 'Bakı (Abşeron)',
    subLabel: 'Mərdəkan · Bilgəh · Şüvəlan',
    xPercent: 84,
    yPercent: 48,
    distanceFromBakuKm: 28,
    driveTime: '25 dəqiqə',
    elevationM: 15,
    airTempC: 26,
    poolTempC: 30,
    weatherLabel: 'Xəzər dəniz mehi · Günəşli',
    topLandmark: 'Sea Breeze & Mərdəkan Sahili',
  },
  {
    id: 'İsmayıllı',
    label: 'İsmayıllı',
    subLabel: 'Lahıc & Qaranohur',
    xPercent: 54,
    yPercent: 38,
    distanceFromBakuKm: 178,
    driveTime: '2 saat 15 dəq',
    elevationM: 1100,
    airTempC: 19,
    poolTempC: 28,
    weatherLabel: 'Alp meşə iqlimi · Bulaq suyu',
    topLandmark: 'Qaranohur Gölü & Lahıc',
  },
  {
    id: 'Şəki',
    label: 'Şəki',
    subLabel: 'Kiş Kəndi & Xan Yaylağı',
    xPercent: 37,
    yPercent: 27,
    distanceFromBakuKm: 295,
    driveTime: '3 saat 30 dəq',
    elevationM: 1050,
    airTempC: 21,
    poolTempC: 28,
    weatherLabel: 'Qafqaz yamacı · Qoz bağları',
    topLandmark: 'Şəki Xan Sarayı & Kiş',
  },
  {
    id: 'Gəncə',
    label: 'Gəncə & Göygöl',
    subLabel: 'Hacıkənd & Maralgöl',
    xPercent: 26,
    yPercent: 43,
    distanceFromBakuKm: 360,
    driveTime: '3 saat 50 dəq',
    elevationM: 1250,
    airTempC: 18,
    poolTempC: 29,
    weatherLabel: 'Kəpəz dağı ətəyi · Ozonlu hava',
    topLandmark: 'Göygöl Milli Parkı & Hacıkənd',
  },
  {
    id: 'Naxçıvan',
    label: 'Naxçıvan',
    subLabel: 'Batabat & Ordubad',
    xPercent: 14,
    yPercent: 76,
    distanceFromBakuKm: 530,
    driveTime: '50 dəq (Uçuş)',
    elevationM: 1700,
    airTempC: 19,
    poolTempC: 27,
    weatherLabel: 'Müalicəvi yaylaq · Bulaq hovuzu',
    topLandmark: 'Batabat Gölü & Ağbulaq',
  },
];

export const AzerbaijanInteractiveMap: React.FC<AzerbaijanInteractiveMapProps> = ({
  villas,
  selectedRegion,
  onSelectRegion,
  onSelectVilla,
  onOpenKupcaChecker,
}) => {
  const [activeSpotId, setActiveSpotId] = useState<RegionHotspot['id']>('Qəbələ');

  const activeSpot =
    AZ_HOTSPOTS.find((h) => h.id === (selectedRegion !== 'Bütün regionlar' ? selectedRegion : activeSpotId)) ||
    AZ_HOTSPOTS[0];

  const spotVillas = villas.filter((v) => v.region === activeSpot.id);
  const minPrice = spotVillas.length > 0 ? Math.min(...spotVillas.map((v) => v.price)) : 220;

  return (
    <section id="interactive-map-section" className="scroll-mt-24 sm:scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="relative overflow-hidden rounded-[2.5rem] sm:rounded-[3.5rem] border border-amber-400/30 bg-gradient-to-br from-neutral-900/95 via-neutral-950 to-neutral-900/95 p-6 sm:p-10 shadow-[0_0_90px_-20px_rgba(245,158,11,0.22)]">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-400/30 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Azərbaycanda İlk — Canlı İnteraktiv Villa Radar Xəritəsi</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
              Xəritə Üzərindən Bölgə, Hovuz Temperaturu və Məsafə Seçimi
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-neutral-400">
              Hər bölgənin Bakıdan məsafəsini, dağ yüksəkliyini, isidilən hovuz dərəcəsini və kupçalı bağ evlərini real vaxtda kəşf edin
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenKupcaChecker}
            className="inline-flex items-center gap-2 self-start lg:self-auto rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
          >
            <FileCheck2 className="h-4 w-4 text-emerald-400" />
            <span>Kupça (Çıxarış) Reyestr Yoxlayıcısı</span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT: Interactive Stylized Radar Map of Azerbaijan */}
          <div className="lg:col-span-7 relative rounded-3xl border border-white/15 bg-neutral-950/90 p-4 sm:p-6 overflow-hidden min-h-[370px] sm:min-h-[430px] flex flex-col justify-between">
            {/* Subtle Radar Grid Background */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.25) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            {/* Top Map Legend */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900/90 border border-white/10 px-3 py-1 text-neutral-300 font-semibold">
                <Compass className="h-3.5 w-3.5 text-amber-400" />
                <span>Azərbaycan Kurort & Bağ Zolaqları Xəritəsi</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-emerald-300 font-bold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                <span>{villas.length} Kupçalı Aktiv Bağ Evi</span>
              </span>
            </div>

            {/* SVG Silhouette & Interactive Region Pins */}
            <div className="relative my-4 h-[270px] sm:h-[310px] w-full">
              {/* Stylized Azerbaijan Topographic Contour SVG */}
              <svg
                viewBox="0 0 800 450"
                className="h-full w-full drop-shadow-[0_0_25px_rgba(245,158,11,0.18)]"
                fill="none"
              >
                {/* Main Azerbaijan Territory Polygon */}
                <path
                  d="M150,180 L230,110 L330,90 L460,115 L535,65 L615,115 L645,185 L735,205 L700,245 L640,245 L615,325 L545,385 L445,345 L350,355 L265,305 L185,255 Z"
                  fill="url(#azMapGrad)"
                  stroke="rgba(245,158,11,0.45)"
                  strokeWidth="2.5"
                />
                {/* Nakhchivan Autonomous Republic Polygon */}
                <path
                  d="M65,310 L135,295 L175,345 L155,385 L85,370 Z"
                  fill="url(#azMapGrad)"
                  stroke="rgba(245,158,11,0.45)"
                  strokeWidth="2.5"
                />
                {/* Caspian Sea Coastline Glow */}
                <path
                  d="M535,65 L615,115 L645,185 L735,205 L700,245 L640,245 L615,325 L545,385"
                  stroke="rgba(34,211,238,0.55)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="6 6"
                />
                {/* Highway Route Lines from Baku to Regions */}
                <path
                  d="M672,216 L368,144 M672,216 L512,95 M672,216 L432,171 M672,216 L296,122 M672,216 L208,193 M672,216 L112,342"
                  stroke="rgba(251,191,36,0.22)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <defs>
                  <linearGradient id="azMapGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(245,158,11,0.16)" />
                    <stop offset="50%" stopColor="rgba(16,185,129,0.08)" />
                    <stop offset="100%" stopColor="rgba(6,182,212,0.15)" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Interactive Clickable Pins */}
              {AZ_HOTSPOTS.map((spot) => {
                const count = villas.filter((v) => v.region === spot.id).length;
                const isSelected = activeSpot.id === spot.id;

                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      setActiveSpotId(spot.id);
                      onSelectRegion(spot.id);
                    }}
                    style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center transition-all duration-300 cursor-pointer ${
                      isSelected ? 'scale-110 z-30' : 'hover:scale-105'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold shadow-xl transition-all ${
                        isSelected
                          ? 'bg-amber-400 text-neutral-950 ring-4 ring-amber-400/35'
                          : 'bg-neutral-900/95 text-white border border-white/25 hover:border-amber-400'
                      }`}
                    >
                      <MapPin className={`h-3.5 w-3.5 ${isSelected ? 'text-neutral-950' : 'text-amber-400'}`} />
                      <span>{spot.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                          isSelected ? 'bg-neutral-950 text-amber-400' : 'bg-amber-400/20 text-amber-300'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Map Metrics Strip */}
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/10 text-xs">
              <div className="rounded-2xl bg-neutral-900/90 border border-white/10 p-2.5 flex items-center gap-2">
                <Car className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-neutral-400 block">Bakıdan Məsafə</span>
                  <strong className="text-white">{activeSpot.distanceFromBakuKm} km ({activeSpot.driveTime})</strong>
                </div>
              </div>
              <div className="rounded-2xl bg-neutral-900/90 border border-white/10 p-2.5 flex items-center gap-2">
                <Waves className="h-4 w-4 text-cyan-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-neutral-400 block">İsidilən Hovuzlar</span>
                  <strong className="text-cyan-300">+{activeSpot.poolTempC}°C Sabit İsti Su</strong>
                </div>
              </div>
              <div className="rounded-2xl bg-neutral-900/90 border border-white/10 p-2.5 flex items-center gap-2">
                <ThermometerSun className="h-4 w-4 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-neutral-400 block">Bölgə Havası</span>
                  <strong className="text-emerald-300">+{activeSpot.airTempC}°C Təmiz İqlim</strong>
                </div>
              </div>
              <div className="rounded-2xl bg-neutral-900/90 border border-white/10 p-2.5 flex items-center gap-2">
                <Mountain className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-neutral-400 block">Dəniz Səviyyəsindən</span>
                  <strong className="text-white">{activeSpot.elevationM} metr yüksəklik</strong>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Selected Region Spotlight & Instant Villa Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl border border-white/15 bg-neutral-950/90 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Seçilmiş Bölgə Analizi
                  </span>
                  <h3 className="text-2xl font-extrabold text-white mt-0.5">
                    {activeSpot.label} — {activeSpot.subLabel}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1.5">
                    <Navigation className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Əsas Mərkəz: {activeSpot.topLandmark} · {activeSpot.weatherLabel}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[11px] text-neutral-400 block">Başlayan qiymət</span>
                  <span className="text-xl font-extrabold text-amber-400">{formatAzn(minPrice)}</span>
                  <span className="text-[11px] text-neutral-400">/gün</span>
                </div>
              </div>

              {/* Top 3 Villas in this Region */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-neutral-300">
                    {activeSpot.label} üzrə ən çox bron edilən evlər ({spotVillas.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectRegion(activeSpot.id);
                      const el = document.getElementById('villas-grid');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-amber-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Hamısına bax</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {spotVillas.slice(0, 3).map((villa) => (
                  <div
                    key={villa.id}
                    onClick={() => onSelectVilla(villa)}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-neutral-900/90 p-2.5 hover:border-amber-400/50 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={getOptimizedImageUrl(villa.imageUrl, 240, 72)}
                        alt={`${villa.title} — ${villa.region} xəritə baxışı`}
                        loading="lazy"
                        decoding="async"
                        className="h-14 w-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 truncate">
                          {villa.title}
                        </h4>
                        <p className="text-[11px] text-neutral-400 truncate">
                          {villa.bedrooms} otaq · {villa.capacity} nəfər · Sahibkar: {villa.hostName || 'Təsdiqli'}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-extrabold text-amber-400">
                            {formatAzn(villa.price)}/{villa.period}
                          </span>
                          {villa.kupcaCode && (
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.2 rounded-full">
                              {villa.kupcaCode}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="rounded-full bg-white/10 p-2 text-neutral-300 group-hover:bg-amber-400 group-hover:text-neutral-950 transition-colors shrink-0">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
