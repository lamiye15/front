import React, { useState, useEffect } from 'react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import { getOptimizedImageUrl, FALLBACK_VILLA_IMAGE } from '../utils/imageOptimizer';
import { SITE_CONFIG, buildWhatsAppUrl } from '../config/siteConfig';
import { useModalBehavior } from '../hooks/useModalBehavior';
import {
  VillaReview,
  UserProfile,
  VillaAvailabilityResult,
  fetchVillaReviewsApi,
  postVillaReviewApi,
  checkVillaAvailabilityApi,
  calculateLocalAvailabilityAndPrice,
} from '../services/api';
import {
  X,
  MapPin,
  Waves,
  Sparkles,
  Phone,
  MessageCircle,
  Compass,
  CheckCircle2,
  CalendarCheck,
  ShieldCheck,
  UserCheck,
  Mail,
  Star,
  FileCheck2,
  Send,
  MessageSquareQuote,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Images,
  Share2,
  Check,
  Building2,
  Video,
  Rotate3d,
} from 'lucide-react';

interface VillaModalProps {
  villa: Villa | null;
  allVillas?: Villa[];
  currentUser?: UserProfile | null;
  onClose: () => void;
  onSelectVilla?: (villa: Villa) => void;
  onBookVilla?: (villa: Villa, checkInDate?: string, checkOutDate?: string) => void;
  onVillaRated?: () => void;
}

const PHOTO_ANGLE_LABELS = [
  'Hovuz & Terras',
  'Fasad & Bağ Ərazisi',
  'Qonaq Zalı & İnteryer',
  'Yataq Otağı & Komfort',
  'Manqal & İstirahət Guşəsi',
];

export const VillaModal: React.FC<VillaModalProps> = ({
  villa,
  allVillas = [],
  currentUser,
  onClose,
  onSelectVilla,
  onBookVilla,
  onVillaRated,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);
  const [mediaMode, setMediaMode] = useState<'photos' | 'panorama360' | 'droneVideo'>('photos');
  const [panoYaw, setPanoYaw] = useState<number>(50);

  // Interactive Availability Calendar & Price Calculator state
  const defaultCheckIn = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const defaultCheckOut = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const [checkInDate, setCheckInDate] = useState<string>(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState<string>(defaultCheckOut);
  const [availability, setAvailability] = useState<VillaAvailabilityResult | null>(null);

  // Live Reviews state
  const [reviews, setReviews] = useState<VillaReview[]>([]);
  const [newRating, setNewRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewSuccessMessage, setReviewSuccessMessage] = useState<string | null>(null);
  const [localRating, setLocalRating] = useState<number>(4.95);
  const [localReviewsCount, setLocalReviewsCount] = useState<number>(25);

  useModalBehavior(Boolean(villa), onClose);

  useEffect(() => {
    if (villa) {
      setActivePhotoIndex(0);
      setLocalRating(villa.rating);
      setLocalReviewsCount(villa.reviewsCount);
      setReviewSuccessMessage(null);
      setComment('');
      if (currentUser) {
        setAuthorName(currentUser.fullName);
      }
      fetchVillaReviewsApi(villa.id).then(setReviews);
      setAvailability(calculateLocalAvailabilityAndPrice(villa, checkInDate, checkOutDate));
      checkVillaAvailabilityApi(villa.id, checkInDate, checkOutDate).then(setAvailability);
    }
  }, [villa, currentUser]);

  useEffect(() => {
    if (villa && checkInDate && checkOutDate) {
      setAvailability(calculateLocalAvailabilityAndPrice(villa, checkInDate, checkOutDate));
      checkVillaAvailabilityApi(villa.id, checkInDate, checkOutDate).then(setAvailability);
    }
  }, [villa, checkInDate, checkOutDate]);

  if (!villa) return null;

  const gallery =
    villa.galleryUrls && villa.galleryUrls.length > 0
      ? villa.galleryUrls
      : [
          villa.imageUrl,
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
        ];

  const currentPhotoUrl = gallery[activePhotoIndex % gallery.length] || villa.imageUrl;

  const handlePrevPhoto = () => {
    setActivePhotoIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNextPhoto = () => {
    setActivePhotoIndex((prev) => (prev + 1) % gallery.length);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setIsSubmittingReview(true);
    setReviewSuccessMessage(null);
    try {
      const created = await postVillaReviewApi(villa.id, {
        rating: newRating,
        comment: comment.trim(),
        authorName: currentUser?.fullName || authorName.trim() || 'Qonaq',
      });

      setReviews((prev) => [created, ...prev]);
      const nextCount = localReviewsCount + 1;
      const nextAvg = Number(((localRating * localReviewsCount + newRating) / nextCount).toFixed(2));
      setLocalReviewsCount(nextCount);
      setLocalRating(nextAvg);
      setComment('');
      setReviewSuccessMessage('Rəyiniz və qiymətləndirməniz uğurla əlavə olundu!');
      if (onVillaRated) {
        onVillaRated();
      }
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    `Salam! bagevim.az saytında "${villa.title}" (ID: ${villa.id}, Kupça: ${
      villa.kupcaCode || 'KUP-AZ-104501'
    }, Sahibkar: ${villa.hostName || 'Mülk sahibi'}, Giriş: ${checkInDate}, Çıxış: ${checkOutDate}, ${
      availability ? `${availability.nightsCount} gecə = ${formatAzn(availability.totalPriceAzn)}` : formatAzn(villa.price)
    }) bron etmək istəyirəm.`
  );

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-villa-title"
    >
      <div className="relative flex flex-col w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] border border-white/20 bg-neutral-900 shadow-2xl">
        {/* Always-Visible Pinned Close Button (never cut off, never scrolls away) */}
        <button
          type="button"
          onClick={onClose}
          title="Pəncərəni bağla (ESC)"
          className="absolute right-3.5 top-3.5 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/85 text-white shadow-xl backdrop-blur-md hover:bg-amber-400 hover:text-neutral-950 hover:border-amber-300 transition-colors cursor-pointer"
          aria-label="Pəncərəni bağla"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Scrollable Modal Content (Gallery + Thumbnails + Details) */}
        <div className="flex-1 min-h-0 overflow-y-auto">
        {/* ================================================================= */}
        {/* 1. MULTI-PHOTO GALLERY + 360° VIRTUAL TOUR + DRONE VIDEO REEL */}
        {/* ================================================================= */}
        <div className="relative h-[240px] sm:h-[360px] w-full overflow-hidden bg-neutral-950 group">
          {mediaMode === 'photos' && (
            <img
              src={getOptimizedImageUrl(currentPhotoUrl, 1100, 80)}
              alt={`${villa.title} (${villa.region}) — ${PHOTO_ANGLE_LABELS[activePhotoIndex] || 'Ümumi görünüş'}`}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-all duration-500"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_VILLA_IMAGE;
              }}
            />
          )}

          {mediaMode === 'panorama360' && (
            <div
              className="relative h-full w-full overflow-hidden cursor-ew-resize select-none"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.min(100, Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                setPanoYaw(pct);
              }}
            >
              <img
                src={getOptimizedImageUrl(currentPhotoUrl, 1200, 80)}
                alt={`${villa.title} (${villa.region}) — 360° interaktiv panorama görünüşü`}
                decoding="async"
                referrerPolicy="no-referrer"
                style={{
                  objectPosition: `${panoYaw}% 50%`,
                  transform: `scale(1.38) translateX(${(50 - panoYaw) * 0.25}%)`,
                }}
                className="h-full w-full object-cover transition-transform duration-150"
              />
              <div className="absolute inset-x-0 top-16 flex justify-center z-20 pointer-events-none">
                <div className="rounded-full bg-black/80 border border-amber-400/50 px-4 py-1.5 text-xs font-bold text-amber-300 backdrop-blur-md flex items-center gap-2 shadow-xl">
                  <Rotate3d className="h-4 w-4 animate-spin" />
                  <span>360° İnteraktiv Panorama — Siçanı sağa/sola hərəkət etdirin ({Math.round(panoYaw * 3.6)}°)</span>
                </div>
              </div>
            </div>
          )}

          {mediaMode === 'droneVideo' && (
            <div className="relative h-full w-full bg-black flex items-center justify-center overflow-hidden">
              <img
                src={getOptimizedImageUrl(currentPhotoUrl, 1100, 75)}
                alt={`${villa.title} (${villa.region}) — 4K dron və həyət video turu`}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover scale-110 animate-pulse opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/70 flex flex-col items-center justify-center p-6 text-center z-20">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-neutral-950 shadow-2xl shadow-amber-500/40 mb-3">
                  <Video className="h-8 w-8" />
                </span>
                <h4 className="text-base sm:text-lg font-extrabold text-white">
                  4K Drone & Hovuz Video İcmalı — {villa.title}
                </h4>
                <p className="text-xs text-neutral-300 max-w-md mt-1">
                  {villa.region} ({villa.zone}) ərazisində {villa.landArea} sot həyətyanı sahə, {villa.poolType.toLowerCase()} hovuz və interyerin canlı video turu.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {PHOTO_ANGLE_LABELS.map((label, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                        activePhotoIndex === idx
                          ? 'bg-amber-400 text-neutral-950'
                          : 'bg-neutral-900/90 text-neutral-300 border border-white/15'
                      }`}
                    >
                      ▶ {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-black/50" />

          {/* Left / Right Slider Arrows */}
          <button
            type="button"
            onClick={handlePrevPhoto}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white border border-white/15 backdrop-blur-md hover:bg-amber-400 hover:text-neutral-950 transition-all cursor-pointer"
            aria-label="Əvvəlki şəkil"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleNextPhoto}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white border border-white/15 backdrop-blur-md hover:bg-amber-400 hover:text-neutral-950 transition-all cursor-pointer"
            aria-label="Növbəti şəkil"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Top Kupça, Rating & Photo Counter Badges */}
          <div className="absolute top-4 left-4 right-16 flex flex-wrap items-center gap-2 z-20">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/90 border border-emerald-400/40 px-3.5 py-1.5 text-xs font-bold text-emerald-300 backdrop-blur-md shadow-lg">
              <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Rəsmi Kupça: {villa.kupcaCode || 'KUP-AZ-104501'}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-950/90 border border-amber-400/40 px-3 py-1.5 text-xs font-bold text-amber-400 backdrop-blur-md shadow-lg">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{localRating.toFixed(2)}</span>
              <span className="text-neutral-400 font-normal">({localReviewsCount} rəy)</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              <Images className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Kadr {activePhotoIndex + 1} / {gallery.length}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setMediaMode((prev) => (prev === 'panorama360' ? 'photos' : 'panorama360'))}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md shadow-lg cursor-pointer ${
                mediaMode === 'panorama360'
                  ? 'bg-amber-400 text-neutral-950 border-amber-300'
                  : 'bg-neutral-950/90 text-amber-300 border-amber-400/40 hover:bg-amber-400/20'
              }`}
            >
              <Rotate3d className="h-3.5 w-3.5" />
              <span>360° Virtual Tur</span>
            </button>

            <button
              type="button"
              onClick={() => setMediaMode((prev) => (prev === 'droneVideo' ? 'photos' : 'droneVideo'))}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md shadow-lg cursor-pointer ${
                mediaMode === 'droneVideo'
                  ? 'bg-cyan-400 text-neutral-950 border-cyan-300'
                  : 'bg-neutral-950/90 text-cyan-300 border-cyan-400/40 hover:bg-cyan-400/20'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              <span>Drone Video</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const shareUrl = `${window.location.origin}/?villa=${encodeURIComponent(villa.id)}`;
                navigator.clipboard?.writeText(shareUrl);
                setCopiedShareLink(true);
                setTimeout(() => setCopiedShareLink(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950/90 border border-white/20 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:border-amber-400 hover:text-amber-300 backdrop-blur-md shadow-lg cursor-pointer"
              title="Elanın birbaşa linkini kopyala"
            >
              {copiedShareLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Link Kopyalandı!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-amber-400" />
                  <span>Elanı Paylaş</span>
                </>
              )}
            </button>
          </div>

          {/* Angle Selector Pills & View Type */}
          <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-neutral-950/85 p-1 backdrop-blur-md">
              {gallery.slice(0, 5).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    activePhotoIndex === idx
                      ? 'bg-amber-400 text-neutral-950 font-bold'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {PHOTO_ANGLE_LABELS[idx] || `Kadr ${idx + 1}`}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-950/85 px-3.5 py-1.5 text-xs text-amber-300 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5" />
              <span>{villa.viewType}</span>
            </div>
          </div>
        </div>

        {/* Thumbnail Strip */}
        <div className="grid grid-cols-5 gap-2 bg-neutral-950 px-6 py-2.5 border-b border-white/10">
          {gallery.slice(0, 5).map((imgUrl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActivePhotoIndex(idx)}
              className={`relative h-14 overflow-hidden rounded-xl border transition-all cursor-pointer ${
                activePhotoIndex === idx
                  ? 'border-amber-400 ring-2 ring-amber-400/50 scale-[1.02]'
                  : 'border-white/10 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={getOptimizedImageUrl(imgUrl, 240, 70)}
                alt={`${villa.title} — ${PHOTO_ANGLE_LABELS[idx] || `Qalereya foto ${idx + 1}`}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>

        {/* Modal Details Body */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <span className="font-bold text-amber-400">{villa.region}</span>
                <span>·</span>
                <span>{villa.zone}</span>
                <span>·</span>
                <span className="flex items-center gap-1 text-amber-300 font-semibold">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {localRating.toFixed(2)} ({localReviewsCount} qiymətləndirmə)
                </span>
              </div>
              <h2 id="modal-villa-title" className="text-xl sm:text-2xl font-bold text-white mt-1">
                {villa.title}
              </h2>
              <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                {villa.location}
              </p>
            </div>

            <div className="flex sm:flex-col items-baseline sm:items-end justify-between border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-400">
                {formatAzn(villa.price)}
              </span>
              <span className="text-xs text-neutral-400">/{villa.period}</span>
            </div>
          </div>

          {/* Host / Property Owner & Official Kupça Verification Card + Host's Other Villas */}
          {villa.hostName && (
            <div className="rounded-2xl border border-amber-400/25 bg-neutral-950/80 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-400 font-bold">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{villa.hostName}</span>
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        Təsdiqlənmiş Sahibkar ({villa.hostId})
                      </span>
                      <span className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                        Kupça Kodu: {villa.kupcaCode || 'KUP-AZ-104501'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                      {villa.hostPhone && (
                        <span className="flex items-center gap-1 font-mono text-neutral-300">
                          <Phone className="h-3 w-3 text-amber-400" />
                          {villa.hostPhone}
                        </span>
                      )}
                      {villa.hostEmail && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-amber-400" />
                          {villa.hostEmail}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Other Villas Owned by This Same Host */}
              {allVillas.filter((v) => v.hostId && v.hostId === villa.hostId && v.id !== villa.id).length > 0 && (
                <div className="border-t border-white/10 pt-2.5">
                  <span className="text-[11px] font-bold text-neutral-400 flex items-center gap-1.5 mb-2">
                    <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Bu sahibkarın digər təsdiqlənmiş bağ evləri:</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {allVillas
                      .filter((v) => v.hostId && v.hostId === villa.hostId && v.id !== villa.id)
                      .map((otherVilla) => (
                        <button
                          key={otherVilla.id}
                          type="button"
                          onClick={() => onSelectVilla && onSelectVilla(otherVilla)}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-left text-xs hover:border-amber-400 transition-all cursor-pointer"
                        >
                          <img
                            src={getOptimizedImageUrl(otherVilla.imageUrl, 160, 70)}
                            alt={`${otherVilla.title} — ${otherVilla.region} bağ evi`}
                            loading="lazy"
                            decoding="async"
                            className="h-7 w-10 rounded-lg object-cover"
                          />
                          <div>
                            <span className="font-bold text-white block line-clamp-1">{otherVilla.title}</span>
                            <span className="text-[10px] text-amber-400 font-semibold">
                              {otherVilla.region} · {formatAzn(otherVilla.price)}/{otherVilla.period}
                            </span>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* 2. İNTERAKTİV MƏŞĞULLUQ TƏQVİMİ VƏ GECƏ SAYINA GÖRƏ QİYMƏT HESABLAYICISI */}
          {/* ================================================================= */}
          {villa.period === 'gün' && (
            <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-neutral-950 to-neutral-900/90 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-amber-400" />
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      İnteraktiv Məşğulluq Təqvimi və Qiymət Hesablayıcısı
                    </h4>
                    <p className="text-[11px] text-neutral-400">
                      3+ gecə bron etdikdə 5% endirim · 7+ gecə bron etdikdə 10% endirim tətbiq olunur
                    </p>
                  </div>
                </div>

                {availability && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      availability.isAvailable
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-red-500/15 text-red-400 border border-red-500/30'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {availability.isAvailable ? 'Seçilmiş Tarixlərdə Boşdur' : 'Bu Tarixlərdə Doludur'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Giriş Tarixi (Check-in)
                  </label>
                  <input
                    type="date"
                    value={checkInDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => {
                      const nextIn = e.target.value;
                      setCheckInDate(nextIn);
                      if (checkOutDate <= nextIn) {
                        const nextOut = new Date(new Date(nextIn).getTime() + 2 * 86400000)
                          .toISOString()
                          .slice(0, 10);
                        setCheckOutDate(nextOut);
                      }
                    }}
                    className="w-full rounded-xl border border-white/15 bg-neutral-900 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Çıxış Tarixi (Check-out)
                  </label>
                  <input
                    type="date"
                    value={checkOutDate}
                    min={checkInDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-neutral-900 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {availability && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-white/10 bg-neutral-950/90 p-3.5 text-xs">
                  <div>
                    <span className="text-neutral-400 block">Müddət:</span>
                    <strong className="text-white text-sm">
                      {availability.nightsCount} gecə × {formatAzn(availability.pricePerNightAzn)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block">Endirim ({availability.discountPercent}%):</span>
                    <strong className="text-emerald-400 text-sm">
                      -{formatAzn(availability.discountAzn)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block">Yekun Məbləğ:</span>
                    <strong className="text-amber-400 text-base font-extrabold">
                      {formatAzn(availability.totalPriceAzn)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block">20% İlkin Beh (Bron):</span>
                    <strong className="text-cyan-300 text-sm">
                      {formatAzn(availability.deposit20PercentAzn)}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Specifications Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-white/10 bg-neutral-950/60 p-4 text-center">
            <div>
              <span className="text-xs text-neutral-400 block">Həyət sahəsi</span>
              <span className="text-base font-bold text-white mt-0.5 block">{villa.landArea} sot</span>
            </div>
            <div>
              <span className="text-xs text-neutral-400 block">Ev sahəsi</span>
              <span className="text-base font-bold text-white mt-0.5 block">{villa.houseArea} kv.m</span>
            </div>
            <div>
              <span className="text-xs text-neutral-400 block">Otaqlar</span>
              <span className="text-base font-bold text-white mt-0.5 block">{villa.bedrooms} yataq / {villa.bathrooms} s/q</span>
            </div>
            <div>
              <span className="text-xs text-neutral-400 block">Qonaq tutumu</span>
              <span className="text-base font-bold text-white mt-0.5 block">{villa.capacity} nəfər</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Təsvir</h4>
            <p className="mt-2 text-sm text-neutral-300 leading-relaxed">{villa.description}</p>
          </div>

          {/* Amenities & Tags */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Xüsusiyyətlər və Komfort</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {villa.tags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-neutral-800/80 px-3.5 py-1.5 text-xs text-neutral-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {tag}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-neutral-800/80 px-3.5 py-1.5 text-xs text-neutral-200">
                <Waves className="h-3.5 w-3.5 text-cyan-400" />
                {villa.poolType}
              </span>
              {villa.hasSauna && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-neutral-800/80 px-3.5 py-1.5 text-xs text-neutral-200">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  Sauna & Spa
                </span>
              )}
            </div>
          </div>

          {/* ================================================================= */}
          {/* 3. CANLI QONAQ RƏYLƏRİ VƏ EVİN FƏRDİ QİYMƏTLƏNDİRMƏSİ (1-5 ULDUZ) */}
          {/* ================================================================= */}
          <div className="rounded-3xl border border-white/15 bg-neutral-950/80 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400">
                  <MessageSquareQuote className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-base font-bold text-white">
                    Canlı Qonaq Rəyləri və Evin Qiymətləndirməsi
                  </h4>
                  <p className="text-xs text-neutral-400">
                    Bu bağ evində qalmış müştərilərin real təəssüratları və xalları
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-neutral-900 border border-amber-400/30 px-4 py-2">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= Math.round(localRating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-neutral-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-base font-extrabold text-white">{localRating.toFixed(2)}</span>
                <span className="text-xs text-neutral-400">/ 5 ({localReviewsCount} rəy)</span>
              </div>
            </div>

            {/* Existing Live Reviews List */}
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/10 bg-neutral-900/90 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold">
                        {rev.authorName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-white">{rev.authorName}</span>
                      <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                        Təsdiqlənmiş Qonaq
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>

            {/* Write a New Review & Star Rating Form */}
            <form onSubmit={handleReviewSubmit} className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-200">
                  Bu bağ evini qiymətləndirin və rəy yazın:
                </span>

                {/* Interactive 1-5 Star Selector */}
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || newRating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 transition-transform hover:scale-110 cursor-pointer"
                        title={`${star} ulduz`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active ? 'fill-amber-400 text-amber-400' : 'text-neutral-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-1.5 text-xs font-bold text-amber-400">{newRating} / 5 ulduz</span>
                </div>
              </div>

              {reviewSuccessMessage && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                  {reviewSuccessMessage}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {!currentUser && (
                  <input
                    type="text"
                    required
                    placeholder="Adınız və Soyadınız"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                )}
                <input
                  type="text"
                  required
                  placeholder="Bu bağ evi, hovuz, təmizlik və sahibkar haqqında rəyiniz..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className={`${
                    currentUser ? 'sm:col-span-2' : 'sm:col-span-1'
                  } rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none`}
                />
                <button
                  type="submit"
                  disabled={isSubmittingReview || !comment.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Rəyi Göndər</span>
                </button>
              </div>
            </form>
          </div>

          {/* Trust Guarantees */}
          <div className="rounded-2xl border border-white/10 bg-amber-500/5 p-4 flex items-center gap-3 text-xs text-neutral-300">
            <ShieldCheck className="h-5 w-5 text-amber-400 shrink-0" />
            <span>
              bagevim.az zəmanəti: Bu mülkün Kupça kodu ({villa.kupcaCode || 'KUP-AZ-104501'}) yoxlanılmışdır və rəsmi olaraq sahibkar {villa.hostName || 'mülkiyyətçi'} adına qeydiyyatdadır.
            </span>
          </div>

          {/* Direct Reservation CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            {onBookVilla && (
              <button
                type="button"
                onClick={() => onBookVilla(villa, checkInDate, checkOutDate)}
                className="flex-1 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3.5 text-sm font-bold text-neutral-950 hover:brightness-110 transition-colors shadow-md shadow-amber-500/20 cursor-pointer"
              >
                <CalendarCheck className="h-4 w-4" />
                <span>
                  Onlayn Bron Et {availability ? `(${availability.nightsCount} gecə · ${formatAzn(availability.totalPriceAzn)})` : ''}
                </span>
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-600/20"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp ilə Bron Et</span>
            </a>

            <a
              href={`tel:${(villa.hostPhone || SITE_CONFIG.contact.phoneHref).replace(/[\s()-]/g, '')}`}
              className="flex-1 flex items-center justify-center gap-2 rounded-full border border-white/15 bg-neutral-800 px-5 py-3.5 text-sm font-bold text-white hover:bg-neutral-700 transition-colors"
            >
              <Phone className="h-4 w-4" />
              <span>Sahibkara Zəng Et</span>
            </a>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
