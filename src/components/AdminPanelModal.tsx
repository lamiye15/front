import React, { useState, useEffect } from 'react';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import { useModalBehavior } from '../hooks/useModalBehavior';
import {
  X,
  ShieldCheck,
  Home,
  CalendarCheck,
  Users,
  Plus,
  Trash2,
  Star,
  CheckCircle2,
  MapPin,
  Loader2,
  Phone,
  Edit3,
  Check,
  Ban,
  Building2,
} from 'lucide-react';
import { Villa } from '../data/villas';
import {
  UserProfile,
  BookingResponse,
  AdminStatsResponse,
  fetchAdminStatsApi,
  fetchAdminUsersApi,
  fetchAdminBookingsApi,
  createVillaApi,
  updateVillaApi,
  deleteVillaApi,
  toggleAdminVillaFeaturedApi,
  updateBookingStatusApi,
  formatAzerbaijaniPhoneInput,
  validateAzerbaijaniPhone,
} from '../services/api';

interface AdminPanelModalProps {
  isOpen: boolean;
  currentUser: UserProfile | null;
  villas: Villa[];
  onClose: () => void;
  onVillasChanged: () => void;
}

type AdminSection = 'villas' | 'add-villa' | 'bookings' | 'users';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  currentUser,
  villas,
  onClose,
  onVillasChanged,
}) => {
  const [section, setSection] = useState<AdminSection>('villas');

  useModalBehavior(isOpen, onClose);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('Hamısı');

  // Inline edit price state
  const [editingVillaId, setEditingVillaId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editRegion, setEditRegion] = useState<Villa['region']>('Qəbələ');

  // New villa form states
  const [title, setTitle] = useState('');
  const [region, setRegion] = useState<Villa['region']>('Qəbələ');
  const [location, setLocation] = useState('');
  const [zone, setZone] = useState('');
  const [type, setType] = useState<Villa['type']>('Günlük');
  const [price, setPrice] = useState('300');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('3');
  const [capacity, setCapacity] = useState('10');
  const [landArea, setLandArea] = useState('14');
  const [houseArea, setHouseArea] = useState('280');
  const [hasPool, setHasPool] = useState(true);
  const [hasSauna, setHasSauna] = useState(true);
  const [hasBilliards, setHasBilliards] = useState(false);
  const [featured, setFeatured] = useState(true);
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('+994 ');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAdminData = async () => {
    const [s, u, b] = await Promise.all([
      fetchAdminStatsApi(),
      fetchAdminUsersApi(),
      fetchAdminBookingsApi(),
    ]);
    setStats(s);
    setUsers(u);
    setBookings(b);
  };

  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      loadAdminData();
      if (currentUser) {
        setOwnerName(currentUser.fullName);
        setOwnerPhone(formatAzerbaijaniPhoneInput(currentUser.phone));
      }
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const filteredVillas = villas.filter((v) => {
    const matchesRegion = regionFilter === 'Hamısı' || v.region === regionFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.region.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.hostName || v.ownerName || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRegion && matchesSearch;
  });

  const handleToggleFeatured = async (villaId: string) => {
    try {
      await toggleAdminVillaFeaturedApi(villaId);
      onVillasChanged();
      await loadAdminData();
      setFeedback({ type: 'success', text: 'Villanın VIP / Seçilmiş statusu yeniləndi.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Status dəyişdirilə bilmədi.',
      });
    }
  };

  const handleStartEditVilla = (villa: Villa) => {
    setEditingVillaId(villa.id);
    setEditTitle(villa.title);
    setEditPrice(String(villa.price));
    setEditRegion(villa.region);
  };

  const handleSaveEditVilla = async (villa: Villa) => {
    try {
      await updateVillaApi(villa.id, {
        ...villa,
        title: editTitle.trim() || villa.title,
        price: Number(editPrice) || villa.price,
        region: editRegion,
      });
      setEditingVillaId(null);
      onVillasChanged();
      setFeedback({ type: 'success', text: `"${editTitle}" məlumatları yeniləndi.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Yenilənmə zamanı xəta baş verdi.',
      });
    }
  };

  const handleDeleteVilla = async (villa: Villa) => {
    try {
      await deleteVillaApi(villa.id);
      onVillasChanged();
      await loadAdminData();
      setFeedback({ type: 'success', text: `"${villa.title}" bazadan silindi.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Silinmə zamanı xəta baş verdi.',
      });
    }
  };

  const handleCreateVilla = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const phoneCheck = validateAzerbaijaniPhone(ownerPhone);
    if (!phoneCheck.isValid) {
      setFeedback({
        type: 'error',
        text: phoneCheck.error || 'Ev sahibinin Azərbaycan mobil nömrəsi düzgün deyil.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const created = await createVillaApi({
        title,
        region,
        location: location || `${region} ray., istirahət zonası`,
        zone: zone || region,
        type,
        price: Number(price) || 300,
        period: type === 'Aylıq' ? 'ay' : type === 'Satış' ? 'satış' : 'gün',
        bedrooms: Number(bedrooms) || 4,
        bathrooms: Number(bathrooms) || 3,
        capacity: Number(capacity) || 10,
        landArea: Number(landArea) || 14,
        houseArea: Number(houseArea) || 280,
        featured,
        hasPool,
        poolType: 'İsidilən filtirlənmiş',
        hasSauna,
        hasBilliards,
        viewType: region === 'Bakı' ? 'Dəniz Sahili' : 'Dağ & Meşə',
        badge: featured ? 'VIP Seçim' : 'Yeni Elan',
        imageUrl:
          imageUrl.trim() ||
          'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
        tags: [hasPool ? 'İsidilən Hovuz' : 'Geniş Həyət', `${bedrooms} Yataq Otağı`, region],
        description:
          description.trim() ||
          `${region} bölgəsində tam təmirli, geniş həyətyanı sahəyə malik bağ evi.`,
        ownerName: ownerName.trim() || currentUser?.fullName || 'bagevim.az Admin',
        ownerPhone: phoneCheck.normalized,
      });

      onVillasChanged();
      await loadAdminData();
      setFeedback({ type: 'success', text: `"${created.title}" uğurla əlavə edildi!` });
      setTitle('');
      setLocation('');
      setDescription('');
      setSection('villas');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Villa əlavə edilə bilmədi.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookingStatusChange = async (id: string, status: 'Confirmed' | 'Cancelled') => {
    try {
      const updated = await updateBookingStatusApi(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      await loadAdminData();
      setFeedback({
        type: 'success',
        text: `Bron #${id} statusu dəyişdirildi: ${status === 'Confirmed' ? 'Təsdiqləndi' : 'Ləğv edildi'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Bron statusu yenilənmədi.',
      });
    }
  };

  const ownerPhoneCheck = validateAzerbaijaniPhone(ownerPhone);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-0 sm:p-5 bg-black/90 sm:backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-6xl h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden rounded-none sm:rounded-[2.2rem] border-0 sm:border border-white/20 bg-neutral-900 shadow-2xl">
        {/* Compact Sticky Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 bg-neutral-950 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-neutral-950 shadow-lg shadow-amber-500/20">
              <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-xl font-extrabold text-white truncate">
                  <span className="sm:hidden">bagevim.az · Admin Panel</span>
                  <span className="hidden sm:inline">bagevim.az — Ümumi Evlər və Kirayə İdarəetmə Paneli (Admin)</span>
                </h2>
                <span className="hidden sm:inline-block rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  Canlı İdarəetmə
                </span>
              </div>
              <p className="hidden sm:block text-xs text-neutral-400">
                Evini kirayə qoyanların bütün elanlarını, qiymətləri, VIP statusları və müştəri bronlarını buradan idarə edin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-white hover:text-black transition-colors cursor-pointer"
            aria-label="Bağla"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Single Smooth Scrollable Body (KPI + Sticky Tabs + Content) */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 bg-neutral-950/60 px-4 py-3 sm:px-6 sm:py-3.5 border-b border-white/10">
            <div className="rounded-2xl border border-white/10 bg-neutral-900/90 p-2.5 sm:p-3">
              <span className="text-[11px] text-neutral-400 block truncate">Ümumi Bağ Evləri</span>
              <div className="flex items-baseline justify-between mt-1 gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-white">{villas.length}</span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-amber-400">
                  {villas.filter((v) => v.featured).length} VIP
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-900/90 p-2.5 sm:p-3">
              <span className="text-[11px] text-neutral-400 block truncate">Müştəri Bronları</span>
              <div className="flex items-baseline justify-between mt-1 gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-emerald-400">
                  {stats?.totalBookings ?? bookings.length}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-neutral-400">
                  {stats?.confirmedBookings ?? bookings.filter((b) => b.status === 'Confirmed').length} təsdiqli
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-900/90 p-2.5 sm:p-3">
              <span className="text-[11px] text-neutral-400 block truncate">Ev Sahibləri</span>
              <div className="flex items-baseline justify-between mt-1 gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-amber-300">
                  {stats?.hostUsers ?? users.filter((u) => u.role === 'Host').length}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-neutral-400">Aktiv</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-neutral-900/90 p-2.5 sm:p-3">
              <span className="text-[11px] text-neutral-400 block truncate">Müştərilər</span>
              <div className="flex items-baseline justify-between mt-1 gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-white">
                  {stats?.customerUsers ?? users.filter((u) => u.role === 'Customer').length}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-400">
                  Cəmi {stats?.totalUsers ?? users.length}
                </span>
              </div>
            </div>
          </div>

          {/* Sticky Horizontal Navigation Tabs */}
          <div className="sticky top-0 z-20 px-4 py-2.5 sm:px-6 sm:py-3 border-b border-white/10 bg-neutral-900/95">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap">
              <button
                type="button"
                onClick={() => setSection('villas')}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  section === 'villas'
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'bg-neutral-950 text-neutral-300 hover:text-white border border-white/10'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Evlər ({villas.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('add-villa')}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  section === 'add-villa'
                    ? 'bg-emerald-400 text-neutral-950 shadow-md'
                    : 'bg-neutral-950 text-neutral-300 hover:text-white border border-white/10'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Yeni Ev</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('bookings')}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  section === 'bookings'
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'bg-neutral-950 text-neutral-300 hover:text-white border border-white/10'
                }`}
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                <span>Bronlar ({bookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('users')}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  section === 'users'
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'bg-neutral-950 text-neutral-300 hover:text-white border border-white/10'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Hesablar ({users.length})</span>
              </button>
            </div>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`mx-4 sm:mx-6 mt-3 rounded-2xl border px-4 py-2.5 text-xs flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-300'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Bildirişi bağla"
                className="text-neutral-400 hover:text-white cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {/* Body Content */}
          <div className="p-4 sm:p-6 pb-14">
            {/* SECTION 1: MANAGE ALL VILLAS */}
            {section === 'villas' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Villa adı, bölgə və ya ev sahibinin adı ilə axtar..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full sm:w-80 rounded-xl border border-white/15 bg-neutral-950 px-4 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
                    {['Hamısı', 'Qəbələ', 'Quba', 'Bakı', 'Naxçıvan', 'Gəncə', 'İsmayıllı', 'Şəki'].map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegionFilter(reg)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          regionFilter === reg
                            ? 'bg-amber-400 text-neutral-950 font-bold'
                            : 'bg-neutral-950 text-neutral-400 hover:text-white border border-white/10'
                        }`}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                </div>

              <div className="space-y-2.5">
                {filteredVillas.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-neutral-950/90 p-3.5 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={getOptimizedImageUrl(v.imageUrl, 240, 72)}
                        alt={`${v.title} — ${v.region} admin siyahısı`}
                        loading="lazy"
                        decoding="async"
                        className="h-16 w-24 rounded-xl object-cover shrink-0 border border-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        {editingVillaId === v.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="rounded-lg border border-amber-400 bg-neutral-900 px-2.5 py-1 text-xs text-white"
                            />
                            <input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-24 rounded-lg border border-amber-400 bg-neutral-900 px-2.5 py-1 text-xs text-white"
                            />
                            <select
                              value={editRegion}
                              onChange={(e) => setEditRegion(e.target.value as Villa['region'])}
                              className="rounded-lg border border-amber-400 bg-neutral-900 px-2 py-1 text-xs text-white"
                            >
                              <option value="Qəbələ">Qəbələ</option>
                              <option value="Quba">Quba</option>
                              <option value="Bakı">Bakı</option>
                              <option value="Naxçıvan">Naxçıvan</option>
                              <option value="Gəncə">Gəncə</option>
                              <option value="İsmayıllı">İsmayıllı</option>
                              <option value="Şəki">Şəki</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleSaveEditVilla(v)}
                              className="rounded-lg bg-emerald-400 px-2.5 py-1 text-xs font-bold text-neutral-950 cursor-pointer"
                            >
                              Yadda saxla
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingVillaId(null)}
                              className="rounded-lg bg-neutral-800 px-2 py-1 text-xs text-neutral-300 cursor-pointer"
                            >
                              Ləğv
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-neutral-500">#{v.id}</span>
                              <h4 className="text-sm font-bold text-white truncate">{v.title}</h4>
                              {v.featured && (
                                <span className="rounded-full bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                  VIP / Seçilmiş
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-neutral-400 flex flex-wrap items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                                <MapPin className="h-3 w-3" />
                                {v.region}
                              </span>
                              <span>·</span>
                              <span>{v.bedrooms} otaq</span>
                              <span>·</span>
                              <span>{v.capacity} nəfər</span>
                              <span>·</span>
                              <span>Sahibkar: {v.hostName || v.ownerName || 'Elşən Məmmədov'} ({v.hostPhone || v.ownerPhone || '+994 (50) 211-45-01'})</span>
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0 border-t sm:border-t-0 border-white/10 pt-2.5 sm:pt-0">
                      <div className="text-right mr-2">
                        <span className="text-sm font-extrabold text-amber-400 block">
                          {v.price} ₼ / {v.period}
                        </span>
                        <span className="text-[10px] text-neutral-400">{v.type}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(v.id)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          v.featured
                            ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                            : 'border-white/10 bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                        title="VIP / Seçilmiş et"
                      >
                        <Star className="h-3.5 w-3.5" />
                        <span>VIP</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEditVilla(v)}
                        className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-neutral-900 px-2.5 py-1.5 text-xs font-semibold text-neutral-200 hover:border-amber-400 cursor-pointer"
                        title="Redaktə et"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Düzəliş</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteVilla(v)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer"
                        title="Elanı sil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 2: ADD NEW VILLA */}
          {section === 'add-villa' && (
            <form onSubmit={handleCreateVilla} className="max-w-3xl mx-auto space-y-4 rounded-3xl border border-white/10 bg-neutral-950/80 p-6">
              <div>
                <h3 className="text-lg font-bold text-white">Yeni Kirayə Bağ Evi Əlavə Et</h3>
                <p className="text-xs text-neutral-400">
                  Ev sahibinin Azərbaycan nömrəsi (+994 və 9 rəqəm) ilə yeni bağ evini birbaşa kataloqa əlavə edin
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Bağ Evinin Adı *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Məs: Quba Qəçrəş Panorama Chalet"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Bölgə (Region) *
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value as Villa['region'])}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    <option value="Qəbələ">Qəbələ</option>
                    <option value="Quba">Quba</option>
                    <option value="Bakı">Bakı (Mərdəkan / Bilgəh)</option>
                    <option value="Naxçıvan">Naxçıvan</option>
                    <option value="Gəncə">Gəncə & Göygöl</option>
                    <option value="İsmayıllı">İsmayıllı</option>
                    <option value="Şəki">Şəki</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Ev Sahibinin Adı və Soyadı *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Məs: Elşən Quliyev"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-neutral-300">
                      Ev Sahibinin AZ Mobil Nömrəsi * (9 rəqəm)
                    </label>
                    <span className="text-[11px] font-mono text-amber-400">
                      {ownerPhoneCheck.subscriberDigitsCount}/9 rəqəm
                    </span>
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-amber-400" />
                    <input
                      type="tel"
                      required
                      maxLength={17}
                      placeholder="+994 50 123 45 67"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(formatAzerbaijaniPhoneInput(e.target.value))}
                      className="w-full rounded-xl border border-white/10 bg-neutral-900 pl-9 pr-3.5 py-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Qiymət (AZN) *
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Kirayə Növü
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as Villa['type'])}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white"
                  >
                    <option value="Günlük">Günlük</option>
                    <option value="Aylıq">Aylıq</option>
                    <option value="Satış">Satış</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Otaq Sayı
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Qonaq Tutumu
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Tam Ünvan
                  </label>
                  <input
                    type="text"
                    placeholder="Məs: Qəbələ ray., Tufandağ kanat yolu"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Şəkil URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-200 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>VIP / Seçilmiş Elan</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasPool}
                    onChange={(e) => setHasPool(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>İsidilən Hovuz</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSauna}
                    onChange={(e) => setHasSauna(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>Sauna</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasBilliards}
                    onChange={(e) => setHasBilliards(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>Bilyard</span>
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  Ətraflı Məlumat
                </label>
                <textarea
                  rows={3}
                  placeholder="Bağ evinin təsviri..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-xs sm:text-sm font-bold text-neutral-950 shadow-lg cursor-pointer"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Yeni Bağ Evini Yadda Saxla və Yayımla</span>
              </button>
            </form>
          )}

          {/* SECTION 3: ALL BOOKINGS */}
          {section === 'bookings' && (
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-neutral-950/60 p-8 text-center text-xs text-neutral-400">
                  Hələ bron sifarişi yoxdur.
                </p>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-neutral-950/90 p-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-400">#{b.id}</span>
                        <span className="font-bold text-white text-sm">{b.villaTitle || b.region}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            b.status === 'Confirmed'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : b.status === 'Cancelled'
                              ? 'bg-red-500/15 text-red-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {b.status === 'Confirmed' ? 'Təsdiqlənib' : b.status === 'Cancelled' ? 'Ləğv edilib' : b.status}
                        </span>
                      </div>
                      <p className="text-neutral-300 mt-1">
                        Müştəri: <span className="font-semibold text-white">{b.customerName}</span> · AZ Mobil:{' '}
                        <span className="font-mono text-amber-300">{b.customerPhoneFormatted || b.customerPhone}</span>
                      </p>
                      <p className="text-neutral-400 mt-0.5">
                        Bölgə: {b.region} · Tarix: {b.checkInDate} · Qonaq: {b.guests}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBookingStatusChange(b.id, 'Confirmed')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Təsdiqlə</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingStatusChange(b.id, 'Cancelled')}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-500/15 border border-red-500/30 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>Ləğv Et</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* SECTION 4: ALL USERS (HOSTS & CUSTOMERS) */}
          {section === 'users' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-neutral-950/90 p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold ${
                        u.role === 'Admin'
                          ? 'bg-purple-500/20 text-purple-300'
                          : u.role === 'Host'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {u.role === 'Host' ? <Building2 className="h-5 w-5" /> : <Users className="h-5 w-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{u.fullName}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            u.role === 'Admin'
                              ? 'bg-purple-500/20 text-purple-300'
                              : u.role === 'Host'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {u.role === 'Admin' ? 'Admin' : u.role === 'Host' ? 'Ev Sahibi' : 'Müştəri'}
                        </span>
                      </div>
                      <p className="text-neutral-400 font-mono mt-0.5">{u.phoneFormatted || u.phone}</p>
                      <p className="text-neutral-500">{u.email}</p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      u.isEmailVerified
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {u.isEmailVerified ? 'Təsdiqli' : 'Gözləyir'}
                  </span>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
