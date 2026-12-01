import React, { useState, useEffect } from 'react';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import { useModalBehavior } from '../hooks/useModalBehavior';
import {
  X,
  UserPlus,
  LogIn,
  Mail,
  Phone,
  Lock,
  User,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  KeyRound,
  LogOut,
  CalendarCheck,
  Home,
  Building2,
  Plus,
  Trash2,
  Heart,
  MapPin,
  Sparkles,
  Check,
  Ban,
} from 'lucide-react';
import { Villa } from '../data/villas';
import {
  UserProfile,
  BookingResponse,
  registerUserApi,
  loginUserApi,
  verifyEmailCodeApi,
  resendVerificationCodeApi,
  forgotPasswordApi,
  resetPasswordApi,
  validateAzerbaijaniPhone,
  formatAzerbaijaniPhoneInput,
  fetchMyBookingsFromApi,
  fetchMyVillasApi,
  fetchHostBookingsApi,
  createVillaApi,
  deleteVillaApi,
  updateBookingStatusApi,
  checkKupcaCodeApi,
  verifyVillaKupcaApi,
  KupcaCheckResult,
} from '../services/api';

export type AuthModalTab = 'login' | 'register' | 'verify' | 'forgot-password' | 'profile';
export type AccountTypeChoice = 'Customer' | 'Host';

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: AuthModalTab;
  initialAccountType?: AccountTypeChoice;
  currentUser: UserProfile | null;
  allVillas: Villa[];
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onVillasChanged: () => void;
  onOpenAdminPanel: () => void;
  onSelectVilla?: (villa: Villa) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialTab = 'login',
  initialAccountType = 'Customer',
  currentUser,
  allVillas,
  onClose,
  onAuthSuccess,
  onLogout,
  onVillasChanged,
  onOpenAdminPanel,
  onSelectVilla,
}) => {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [accountType, setAccountType] = useState<AccountTypeChoice>(initialAccountType);

  useModalBehavior(isOpen, onClose);

  // Cabinet inner tabs
  const [customerCabinetTab, setCustomerCabinetTab] = useState<'bookings' | 'favorites' | 'info'>('bookings');
  const [hostCabinetTab, setHostCabinetTab] = useState<'villas' | 'kupca' | 'add-villa' | 'bookings'>('villas');

  // Kupça (Çıxarış) verification states for Host Cabinet
  const [kupcaSearchCode, setKupcaSearchCode] = useState('KUP-AZ-104501');
  const [kupcaCheckResult, setKupcaCheckResult] = useState<KupcaCheckResult | null>(null);
  const [selectedVillaForKupca, setSelectedVillaForKupca] = useState<string>('');
  const [newKupcaForVilla, setNewKupcaForVilla] = useState('');
  const [newVillaKupcaCode, setNewVillaKupcaCode] = useState('');

  // Auth form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [password, setPassword] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [newResetPassword, setNewResetPassword] = useState('');

  // Host new villa form states
  const [newVillaTitle, setNewVillaTitle] = useState('');
  const [newVillaRegion, setNewVillaRegion] = useState<Villa['region']>('Qəbələ');
  const [newVillaLocation, setNewVillaLocation] = useState('');
  const [newVillaZone, setNewVillaZone] = useState('');
  const [newVillaType, setNewVillaType] = useState<Villa['type']>('Günlük');
  const [newVillaPrice, setNewVillaPrice] = useState('250');
  const [newVillaBedrooms, setNewVillaBedrooms] = useState('3');
  const [newVillaBathrooms, setNewVillaBathrooms] = useState('2');
  const [newVillaCapacity, setNewVillaCapacity] = useState('8');
  const [newVillaLandArea, setNewVillaLandArea] = useState('12');
  const [newVillaHouseArea, setNewVillaHouseArea] = useState('220');
  const [newVillaHasPool, setNewVillaHasPool] = useState(true);
  const [newVillaHasSauna, setNewVillaHasSauna] = useState(false);
  const [newVillaHasBilliards, setNewVillaHasBilliards] = useState(false);
  const [newVillaImageUrl, setNewVillaImageUrl] = useState('');
  const [newVillaDescription, setNewVillaDescription] = useState('');

  // Status & feedback
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [senderEmailAddress, setSenderEmailAddress] = useState('bagevim.az1@gmail.com');
  const [devCodePreview, setDevCodePreview] = useState<string | null>(null);

  // Loaded cabinet data
  const [myBookings, setMyBookings] = useState<BookingResponse[]>([]);
  const [myVillas, setMyVillas] = useState<Villa[]>([]);
  const [hostBookings, setHostBookings] = useState<BookingResponse[]>([]);

  const loadCabinetData = async (user: UserProfile) => {
    const bookings = await fetchMyBookingsFromApi();
    setMyBookings(bookings);

    if (user.role === 'Host' || user.role === 'Admin') {
      const [villasList, incomingBookings] = await Promise.all([
        fetchMyVillasApi(),
        fetchHostBookingsApi(),
      ]);
      setMyVillas(villasList);
      setHostBookings(incomingBookings);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setInfoMessage(null);
      setAccountType(initialAccountType);

      if (currentUser) {
        if (!currentUser.isEmailVerified && initialTab === 'verify') {
          setTab('verify');
          setEmail(currentUser.email);
        } else {
          setTab('profile');
          setEmail(currentUser.email);
          if (initialAccountType === 'Host') {
            setHostCabinetTab('add-villa');
          }
          loadCabinetData(currentUser);
        }
      } else {
        setTab(initialTab === 'profile' ? 'login' : initialTab);
      }
    }
  }, [isOpen, initialTab, initialAccountType, currentUser]);

  if (!isOpen) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const phoneValidation = validateAzerbaijaniPhone(phone);
    if (!phoneValidation.isValid) {
      setErrorMessage(phoneValidation.error || 'Azərbaycan mobil nömrəsi düzgün deyil.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerUserApi({
        fullName,
        email,
        phone: phoneValidation.normalized,
        password,
        role: accountType,
      });

      setSenderEmailAddress(res.emailSenderAddress || 'noreply@bagevim.az');
      setDevCodePreview(res.devVerificationCodePreview || null);
      setInfoMessage(res.message);
      onAuthSuccess(res.user);

      if (res.requiresEmailVerification) {
        setTab('verify');
      } else {
        await loadCabinetData(res.user);
        setTab('profile');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Qeydiyyat zamanı xəta baş verdi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      // Vahid giriş: həm Müştəri, həm Ev Sahibi (Sahibkar), həm də Admin öz e-poçt/nömrə və şifrəsi ilə daxil olur.
      // Sistem istifadəçinin rolunu avtomatik tanıyır və uyğun şəxsi kabineti (və ya Admin idarəetməsini) açır.
      const res = await loginUserApi({
        emailOrPhone,
        password,
      });

      setSenderEmailAddress(res.emailSenderAddress || 'noreply@bagevim.az');
      setDevCodePreview(res.devVerificationCodePreview || null);
      setEmail(res.user.email);
      setInfoMessage(res.message);
      onAuthSuccess(res.user);

      if (res.requiresEmailVerification) {
        setTab('verify');
      } else {
        await loadCabinetData(res.user);
        setTab('profile');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Giriş zamanı xəta baş verdi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const targetEmail = currentUser?.email || email;
      const res = await verifyEmailCodeApi({
        email: targetEmail,
        code: otpCode,
      });

      setInfoMessage(res.message);
      setDevCodePreview(null);
      onAuthSuccess(res.user);
      await loadCabinetData(res.user);
      setTab('profile');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Təsdiq kodu yanlışdır.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const targetEmail = currentUser?.email || email;
      const res = await resendVerificationCodeApi(targetEmail);
      setSenderEmailAddress(res.emailSenderAddress || 'noreply@bagevim.az');
      setDevCodePreview(res.devVerificationCodePreview || null);
      setInfoMessage(res.message);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Kod göndərilə bilmədi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendPasswordResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const res = await forgotPasswordApi(resetEmail);
      setSenderEmailAddress(res.emailSenderAddress || 'noreply@bagevim.az');
      setDevCodePreview(res.devVerificationCodePreview || null);
      setInfoMessage(res.message);
      setResetCodeSent(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Bərpa kodu göndərilə bilmədi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const res = await resetPasswordApi({
        email: resetEmail,
        code: otpCode,
        newPassword: newResetPassword,
      });
      setInfoMessage(res.message);
      setDevCodePreview(null);
      setResetCodeSent(false);
      onAuthSuccess(res.user);
      await loadCabinetData(res.user);
      setTab('profile');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Şifrə yenilənə bilmədi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateHostVilla = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const created = await createVillaApi({
        title: newVillaTitle,
        region: newVillaRegion,
        location: newVillaLocation || `${newVillaRegion} ray., mərkəzi istirahət zonası`,
        zone: newVillaZone || newVillaRegion,
        type: newVillaType,
        price: Number(newVillaPrice) || 250,
        period: newVillaType === 'Aylıq' ? 'ay' : newVillaType === 'Satış' ? 'satış' : 'gün',
        bedrooms: Number(newVillaBedrooms) || 3,
        bathrooms: Number(newVillaBathrooms) || 2,
        capacity: Number(newVillaCapacity) || 8,
        landArea: Number(newVillaLandArea) || 12,
        houseArea: Number(newVillaHouseArea) || 220,
        hasPool: newVillaHasPool,
        poolType: 'İsidilən filtirlənmiş',
        hasSauna: newVillaHasSauna,
        hasBilliards: newVillaHasBilliards,
        viewType: newVillaRegion === 'Bakı' ? 'Dəniz Sahili' : 'Dağ & Meşə',
        badge: 'Yeni Elan',
        imageUrl:
          newVillaImageUrl.trim() ||
          'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
        tags: [
          newVillaHasPool ? 'İsidilən Hovuz' : 'Geniş Bağ',
          `${newVillaBedrooms} Yataq Otağı`,
          newVillaRegion,
        ],
        description:
          newVillaDescription.trim() ||
          `${newVillaRegion} bölgəsində bütün şəraiti olan müasir bağ evi.`,
        ownerName: currentUser?.fullName,
        ownerPhone: currentUser?.phone,
        kupcaCode: newVillaKupcaCode.trim() || undefined,
      });

      setMyVillas((prev) => [created, ...prev]);
      onVillasChanged();
      setInfoMessage(`"${created.title}" elanınız uğurla əlavə olundu!`);
      setNewVillaTitle('');
      setNewVillaLocation('');
      setNewVillaDescription('');
      setHostCabinetTab('villas');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Elan əlavə edilərkən xəta baş verdi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteHostVilla = async (villaId: string) => {
    setErrorMessage(null);
    try {
      await deleteVillaApi(villaId);
      setMyVillas((prev) => prev.filter((v) => v.id !== villaId));
      onVillasChanged();
      setInfoMessage('Elan silindi.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Elan silinə bilmədi.');
    }
  };

  const handleHostBookingStatus = async (bookingId: string, status: 'Confirmed' | 'Cancelled') => {
    try {
      const updated = await updateBookingStatusApi(bookingId, status);
      setHostBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      setInfoMessage(`Bron #${bookingId} statusu yeniləndi: ${status === 'Confirmed' ? 'Təsdiqləndi' : 'Ləğv edildi'}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Status dəyişdirilə bilmədi.');
    }
  };

  const handleCheckKupca = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const res = await checkKupcaCodeApi(kupcaSearchCode);
      setKupcaCheckResult(res);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignKupcaToVilla = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVillaForKupca || !newKupcaForVilla.trim()) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const res = await verifyVillaKupcaApi(selectedVillaForKupca, newKupcaForVilla);
      setKupcaCheckResult(res);
      setInfoMessage(res.message);
      setNewKupcaForVilla('');
      if (currentUser) {
        await loadCabinetData(currentUser);
      }
      onVillasChanged();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Kupça təsdiqlənə bilmədi.');
    } finally {
      setIsLoading(false);
    }
  };

  const phoneLiveCheck = validateAzerbaijaniPhone(phone);
  const isHostOrAdmin =
    currentUser?.role === 'Host' || currentUser?.role === 'Admin' || accountType === 'Host';
  const favoriteVillas = allVillas.filter((v) => currentUser?.favoriteVillaIds?.includes(v.id));

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-white/20 bg-neutral-900 p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          title="Bağla (ESC)"
          className="sticky float-right top-0 z-20 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        {/* GUEST MODE: tap.az / bina.az stilində təmiz Daxil Ol & Qeydiyyat keçidi */}
        {!currentUser && tab !== 'verify' && (
          <div className="space-y-4 mb-6">
            <div className="flex rounded-full border border-white/10 bg-neutral-950 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMessage(null);
                }}
                className={`flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  tab === 'login'
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <LogIn className="h-4 w-4" />
                <span>Daxil ol</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMessage(null);
                }}
                className={`flex-1 flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  tab === 'register'
                    ? 'bg-amber-400 text-neutral-950 shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>Qeydiyyat</span>
              </button>
            </div>

            {/* Yalnız Qeydiyyat zamanı: İstifadəçi məqsədini seçir (İstirahət üçün / Elan yerləşdirmək üçün) */}
            {tab === 'register' && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAccountType('Customer')}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    accountType === 'Customer'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-neutral-950/70 text-neutral-400 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      accountType === 'Customer' ? 'bg-amber-400 text-neutral-950' : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    <User className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-xs font-bold block">Müştəri (Qonaq)</span>
                    <span className="text-[10px] text-neutral-400">Ev axtarmaq və bron üçün</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountType('Host')}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    accountType === 'Host'
                      ? 'border-emerald-400 bg-emerald-400/15 text-white'
                      : 'border-white/10 bg-neutral-950/70 text-neutral-400 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      accountType === 'Host' ? 'bg-emerald-400 text-neutral-950' : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-xs font-bold block">Ev Sahibi (Mülkiyyətçi)</span>
                    <span className="text-[10px] text-neutral-400">Elan yerləşdirmək üçün</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error & Info Alerts */}
        {errorMessage && (
          <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
            {infoMessage}
          </div>
        )}

        {/* TAB 1: REGISTER (MÜŞTƏRİ VƏ YA EV SAHİBİ) */}
        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {accountType === 'Host'
                    ? 'Ev Sahibi (Kirayəçi) Qeydiyyatı'
                    : 'Yeni Müştəri Hesabı Yarat'}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {accountType === 'Host'
                    ? 'Bağ evinizi saytda yerləşdirmək və sifarişləri idarə etmək üçün qeydiyyatdan keçin'
                    : 'Bağ evlərini bron etmək və şəxsi kabinetinizdən izləmək üçün qeydiyyat'}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  accountType === 'Host'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                {accountType === 'Host' ? 'Ev Sahibi' : 'Müştəri'}
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-1">
                Adınız və Soyadınız *
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                <input
                  type="text"
                  required
                  placeholder="Məs: Əli Məmmədov"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-neutral-300">
                  Azərbaycan Mobil Nömrəsi * (050, 051, 055, 070, 077, 099, 010)
                </label>
                <span className="text-[11px] font-mono text-amber-400">
                  {phoneLiveCheck.subscriberDigitsCount}/9 rəqəm
                </span>
              </div>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-amber-400" />
                <input
                  type="tel"
                  required
                  maxLength={17}
                  placeholder="+994 50 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(formatAzerbaijaniPhoneInput(e.target.value))}
                  className={`w-full rounded-xl border bg-neutral-950 pl-10 pr-4 py-2.5 text-sm font-mono text-white placeholder:text-neutral-500 focus:outline-none ${
                    phoneLiveCheck.subscriberDigitsCount > 0
                      ? phoneLiveCheck.isValid
                        ? 'border-emerald-500/60 focus:border-emerald-400'
                        : 'border-amber-500/50 focus:border-amber-400'
                      : 'border-white/10 focus:border-amber-400'
                  }`}
                />
              </div>
              {phoneLiveCheck.isValid ? (
                <p className="mt-1 text-[11px] text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Azərbaycan nömrəsi təsdiqləndi: {phoneLiveCheck.formatted} (maksimum 9 rəqəm)</span>
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-neutral-400">
                  +994-dən sonra tam 9 rəqəm yazılır, ondan artıq rəqəm daxil edilmir.
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-1">
                E-poçt Ünvanı * (Təsdiq kodu bu ünvana göndəriləcək)
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                <input
                  type="email"
                  required
                  placeholder="ad.soyad@mail.az"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-1">
                Şifrə * (Minimum 6 simvol)
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-neutral-950 shadow-lg transition-all hover:brightness-110 active:scale-95 cursor-pointer disabled:opacity-60 ${
                accountType === 'Host'
                  ? 'bg-gradient-to-r from-emerald-400 to-emerald-500 shadow-emerald-500/25'
                  : 'bg-gradient-to-r from-amber-400 to-amber-500 shadow-amber-500/25'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Qeydiyyat aparılır...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>
                    {accountType === 'Host'
                      ? 'Ev Sahibi Kimi Qeydiyyatdan Keç'
                      : 'Müştəri Kimi Qeydiyyatdan Keç'}
                  </span>
                </>
              )}
            </button>
          </form>
        )}

        {/* TAB 2: VAHİD GİRİŞ (tap.az / bina.az stilində) */}
        {tab === 'login' && (
          <div className="space-y-5">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Şəxsi Kabinetə Giriş</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Telefon nömrəniz (+994) və ya e-poçt ünvanınız ilə hesabınıza daxil olun
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  Azərbaycan Mobil Nömrəsi (+994) və ya E-poçt
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                  <input
                    type="text"
                    required
                    placeholder="+994 50 123 45 67 və ya ad@mail.az"
                    value={emailOrPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val.includes('@') && /^(\+?994|0[15679])/.test(val.trim())) {
                        setEmailOrPhone(formatAzerbaijaniPhoneInput(val));
                      } else {
                        setEmailOrPhone(val);
                      }
                    }}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-neutral-300">
                    Şifrə
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('forgot-password');
                      setResetCodeSent(false);
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    className="text-[11px] font-semibold text-amber-400 hover:underline cursor-pointer"
                  >
                    Şifrəni unutmusunuz?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-bold text-neutral-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 active:scale-95 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Yoxlanılır...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>Daxil ol</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2.5: FORGOT / RESET PASSWORD */}
        {tab === 'forgot-password' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-white">Şifrənin Bərpası</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Qeydiyyatdan keçdiyiniz e-poçt ünvanına 6 rəqəmli şifrə sıfırlama kodu göndəriləcək
              </p>
            </div>

                {!resetCodeSent ? (
              <form onSubmit={handleSendPasswordResetCode} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Gmail / E-poçt Ünvanınız *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                    <input
                      type="email"
                      required
                      placeholder="ad.soyad@gmail.com və ya @mail.az"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-amber-400 py-3 text-xs sm:text-sm font-bold text-neutral-950 cursor-pointer"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    <span>Gmail / E-poçta 6 Rəqəmli Bərpa Kodu Göndər</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('login')}
                    className="text-xs text-neutral-400 hover:text-white py-1.5 cursor-pointer"
                  >
                    ← Giriş səhifəsinə qayıt
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-neutral-950 p-3 text-xs">
                  <span className="text-neutral-300">
                    Kod <strong className="text-white">{resetEmail}</strong> ünvanına göndərildi.
                  </span>
                  <a
                    href="https://mail.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 border border-red-400/40 px-3 py-1 text-[11px] font-bold text-red-200 hover:bg-red-500/30"
                  >
                    <Mail className="h-3 w-3 text-red-400" />
                    <span>Gmail-i Aç</span>
                  </a>
                </div>

                {devCodePreview && (
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200 flex items-center justify-between">
                    <span>Göndərilmiş bərpa kodunuz ({senderEmailAddress}):</span>
                    <span className="rounded-xl bg-neutral-950 px-3 py-1 font-mono text-base font-extrabold text-amber-400">
                      {devCodePreview}
                    </span>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    6 Rəqəmli Bərpa Kodu *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-white/15 bg-neutral-950 px-4 py-2.5 text-center font-mono text-lg font-bold tracking-widest text-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Yeni Şifrə * (Minimum 6 simvol)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-neutral-950 px-4 py-2.5 text-sm text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || otpCode.length < 6}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-emerald-400 py-3 text-xs sm:text-sm font-bold text-neutral-950 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>Yeni Şifrəni Təsdiqlə və Daxil Ol</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: EMAIL OTP VERIFICATION */}
        {tab === 'verify' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400">
                <KeyRound className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-xl font-bold text-white">E-poçt Təsdiqi (OTP)</h3>
                <p className="text-xs text-neutral-400">
                  Göndərən: <span className="text-amber-400 font-semibold">{senderEmailAddress}</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              <span className="font-semibold text-white">{currentUser?.email || email}</span> ünvanına göndərilmiş 6
              rəqəmli təsdiq kodunu daxil edin:
            </p>

            {devCodePreview && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs text-amber-200 flex items-center justify-between">
                <div>
                  <span className="font-bold block text-amber-400">
                    Test / Sandbox Rejimi ({senderEmailAddress}):
                  </span>
                  <span>bagevim.az SMTP qoşulana qədər təsdiq kodunuz:</span>
                </div>
                <span className="rounded-xl bg-neutral-950 px-3 py-1.5 font-mono text-base font-extrabold tracking-widest text-amber-400 border border-amber-400/40">
                  {devCodePreview}
                </span>
              </div>
            )}

            <div>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="6 rəqəmli kod (məs: 123456)"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-2xl border border-white/15 bg-neutral-950 px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.4em] text-amber-400 placeholder:text-neutral-600 placeholder:tracking-normal placeholder:text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={isLoading || otpCode.length < 6}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-bold text-neutral-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Kodu Təsdiqlə</span>
              </button>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-neutral-800/80 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Kodu Yenidən Göndər</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: ŞƏXSİ KABİNET (MÜŞTƏRİ KABİNETİ VƏ YA EV SAHİBİ KABİNETİ) */}
        {tab === 'profile' && currentUser && (
          <div className="space-y-5">
            {/* Header Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl font-extrabold text-lg ${
                    isHostOrAdmin
                      ? 'bg-emerald-400 text-neutral-950'
                      : 'bg-amber-400 text-neutral-950'
                  }`}
                >
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">{currentUser.fullName}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        currentUser.role === 'Admin'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                          : currentUser.role === 'Host'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {currentUser.role === 'Admin'
                        ? 'Baş Admin'
                        : currentUser.role === 'Host'
                        ? 'Ev Sahibi Kabineti'
                        : 'Müştəri Kabineti'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 font-mono">
                    {currentUser.phoneFormatted || currentUser.phone} · {currentUser.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {currentUser.role === 'Admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminPanel();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/40 px-3.5 py-1.5 text-xs font-bold text-purple-200 hover:bg-purple-500/30 cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-purple-300" />
                    <span>İdarəetmə Panelinə Keç</span>
                  </button>
                )}
              </div>
            </div>

            {!currentUser.isEmailVerified && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5 flex items-center justify-between">
                <span className="text-xs text-amber-200">
                  E-poçt ünvanınızı 6 rəqəmli kodla təsdiqləyin
                </span>
                <button
                  type="button"
                  onClick={() => setTab('verify')}
                  className="rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-neutral-950 cursor-pointer"
                >
                  Təsdiqlə
                </button>
              </div>
            )}

            {/* ================================================================= */}
            {/* A) EV SAHİBİ (HOST) ŞƏXSİ KABİNETİ */}
            {/* ================================================================= */}
            {isHostOrAdmin ? (
              <div className="space-y-4">
                <div className="flex flex-wrap rounded-2xl border border-white/10 bg-neutral-950 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setHostCabinetTab('villas')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      hostCabinetTab === 'villas'
                        ? 'bg-emerald-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span>Evlərim ({myVillas.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostCabinetTab('kupca')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      hostCabinetTab === 'kupca'
                        ? 'bg-amber-400 text-neutral-950'
                        : 'text-amber-300 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Kupça Yoxla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostCabinetTab('add-villa')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      hostCabinetTab === 'add-villa'
                        ? 'bg-emerald-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Yeni Ev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostCabinetTab('bookings')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      hostCabinetTab === 'bookings'
                        ? 'bg-emerald-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    <span>Bronlar ({hostBookings.length})</span>
                  </button>
                </div>

                {/* HOST TAB 1: MY VILLAS */}
                {hostCabinetTab === 'villas' && (
                  <div className="space-y-3">
                    {myVillas.length === 0 ? (
                      <div className="rounded-2xl border border-white/10 bg-neutral-950/60 p-6 text-center space-y-3">
                        <p className="text-xs text-neutral-400">
                          Hələ kirayə bağ evi elanı əlavə etməmisiniz.
                        </p>
                        <button
                          type="button"
                          onClick={() => setHostCabinetTab('add-villa')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-2 text-xs font-bold text-neutral-950 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>İlk Bağ Evini Əlavə Et</span>
                        </button>
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                        {myVillas.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-neutral-950/80 p-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={getOptimizedImageUrl(v.imageUrl, 240, 72)}
                                alt={`${v.title} — ${v.region} sahibkar elanı`}
                                loading="lazy"
                                decoding="async"
                                className="h-14 w-20 rounded-xl object-cover shrink-0 border border-white/10"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h5 className="text-xs sm:text-sm font-bold text-white truncate">
                                    {v.title}
                                  </h5>
                                  {v.featured && (
                                    <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                      VIP
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="h-3 w-3 text-emerald-400" />
                                  <span>{v.region} · {v.bedrooms} otaq · Reytinq: ★ {v.rating}</span>
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs font-extrabold text-emerald-400">
                                    {v.price} ₼ / {v.period}
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Kupça: {v.kupcaCode || 'KUP-AZ-104501'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteHostVilla(v.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 cursor-pointer"
                                title="Elanı sil"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* HOST TAB: KUPÇA (ÇIXARIŞ) YOXLA VƏ TƏSDİQLƏ */}
                {hostCabinetTab === 'kupca' && (
                  <div className="space-y-4 rounded-2xl border border-amber-400/25 bg-neutral-950/75 p-4">
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-amber-400" />
                        <span>Rəsmi Kupça (Çıxarış) Reyestr Yoxlaması</span>
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1">
                        Kupçanızdakı reyestr kodunu daxil edərək bağ evinizin bagevim.az-da rəsmi sizin adınıza qeydiyyatda olub-olmadığını yoxlayın.
                      </p>
                    </div>

                    <form onSubmit={handleCheckKupca} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Kupça kodunu yazın (məs: KUP-AZ-104501 və ya 104502)"
                        value={kupcaSearchCode}
                        onChange={(e) => setKupcaSearchCode(e.target.value.toUpperCase())}
                        className="flex-1 rounded-xl border border-white/15 bg-neutral-900 px-3.5 py-2.5 text-xs font-mono font-bold text-amber-300 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-300 cursor-pointer shrink-0"
                      >
                        Kupçanı Yoxla
                      </button>
                    </form>

                    {kupcaCheckResult && (
                      <div
                        className={`rounded-2xl border p-4 text-xs space-y-2 ${
                          kupcaCheckResult.found
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                            : kupcaCheckResult.isValidFormat
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            : 'border-red-500/40 bg-red-500/10 text-red-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-extrabold text-sm">
                            {kupcaCheckResult.normalizedKupcaCode}
                          </span>
                          <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                            {kupcaCheckResult.found ? 'Rəsmi Qeydiyyatdadır' : 'Qeydiyyatda Yoxdur'}
                          </span>
                        </div>
                        <p className="leading-relaxed">{kupcaCheckResult.message}</p>
                        {kupcaCheckResult.found && (
                          <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px]">
                            <div>
                              <span className="text-neutral-400 block">Mülkün Adı:</span>
                              <strong className="text-white">{kupcaCheckResult.villaTitle}</strong>
                            </div>
                            <div>
                              <span className="text-neutral-400 block">Rəsmi Mülkiyyətçi (Sahibkar):</span>
                              <strong className="text-white">
                                {kupcaCheckResult.hostName} ({kupcaCheckResult.hostId})
                              </strong>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Sahibkarın öz evlərinin Kupça siyahısı və yenilənməsi */}
                    <div className="border-t border-white/10 pt-3 space-y-2.5">
                      <span className="text-xs font-bold text-neutral-300 block">
                        Sizin Adınıza Qeydiyyatda Olan Kupçalar ({myVillas.length} mülk):
                      </span>
                      <div className="space-y-2">
                        {myVillas.map((mv) => (
                          <div
                            key={mv.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900/90 px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-white">{mv.title}</span>
                              <span className="text-neutral-400 ml-2">({mv.region})</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setKupcaSearchCode(mv.kupcaCode || 'KUP-AZ-104501');
                                checkKupcaCodeApi(mv.kupcaCode || 'KUP-AZ-104501').then(setKupcaCheckResult);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{mv.kupcaCode || 'KUP-AZ-104501'} (Yoxla)</span>
                            </button>
                          </div>
                        ))}
                      </div>

                      {myVillas.length > 0 && (
                        <form onSubmit={handleAssignKupcaToVilla} className="pt-2 flex flex-col sm:flex-row gap-2">
                          <select
                            value={selectedVillaForKupca}
                            onChange={(e) => setSelectedVillaForKupca(e.target.value)}
                            className="rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white"
                          >
                            <option value="">Mülkü seçin (Kupça yeniləmək üçün)</option>
                            {myVillas.map((mv) => (
                              <option key={mv.id} value={mv.id}>
                                {mv.title} ({mv.kupcaCode})
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Yeni Kupça kodu (məs: KUP-AZ-908877)"
                            value={newKupcaForVilla}
                            onChange={(e) => setNewKupcaForVilla(e.target.value.toUpperCase())}
                            className="flex-1 rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs font-mono text-white"
                          />
                          <button
                            type="submit"
                            disabled={!selectedVillaForKupca || !newKupcaForVilla.trim() || isLoading}
                            className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-neutral-950 disabled:opacity-40 cursor-pointer"
                          >
                            Təsdiqlə
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}

                {/* HOST TAB 2: ADD NEW VILLA */}
                {hostCabinetTab === 'add-villa' && (
                  <form onSubmit={handleCreateHostVilla} className="space-y-3 rounded-2xl border border-white/10 bg-neutral-950/60 p-4">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-emerald-400" />
                      <span>Yeni Bağ Evi Kirayə Elanı Yerləşdir</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Elanın Başlığı *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Məs: Qəbələ Nohurgöl Panorama Villa"
                          value={newVillaTitle}
                          onChange={(e) => setNewVillaTitle(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Bölgə (Region) *
                        </label>
                        <select
                          value={newVillaRegion}
                          onChange={(e) => setNewVillaRegion(e.target.value as Villa['region'])}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none cursor-pointer"
                        >
                          <option value="Qəbələ">Qəbələ</option>
                          <option value="Quba">Quba</option>
                          <option value="Bakı">Bakı (Abşeron)</option>
                          <option value="Naxçıvan">Naxçıvan</option>
                          <option value="Gəncə">Gəncə & Göygöl</option>
                          <option value="İsmayıllı">İsmayıllı</option>
                          <option value="Şəki">Şəki</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Qiymət (AZN) *
                        </label>
                        <input
                          type="number"
                          required
                          min={50}
                          value={newVillaPrice}
                          onChange={(e) => setNewVillaPrice(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Elan Növü
                        </label>
                        <select
                          value={newVillaType}
                          onChange={(e) => setNewVillaType(e.target.value as Villa['type'])}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        >
                          <option value="Günlük">Günlük</option>
                          <option value="Aylıq">Aylıq</option>
                          <option value="Satış">Satış</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Yataq Otağı
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={newVillaBedrooms}
                          onChange={(e) => setNewVillaBedrooms(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Qonaq Tutumu
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={newVillaCapacity}
                          onChange={(e) => setNewVillaCapacity(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-amber-300 block mb-1">
                          Kupça (Çıxarış) Kodu * (Rəsmi Mülkiyyət)
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Məs: KUP-AZ-109955"
                          value={newVillaKupcaCode}
                          onChange={(e) => setNewVillaKupcaCode(e.target.value.toUpperCase())}
                          className="w-full rounded-xl border border-amber-400/40 bg-neutral-900 px-3 py-2 text-xs font-mono font-bold text-amber-300 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Tam Ünvan / İstiqamət
                        </label>
                        <input
                          type="text"
                          placeholder="Məs: Qəbələ ray., Nohurgöl yolu 2-ci km"
                          value={newVillaLocation}
                          onChange={(e) => setNewVillaLocation(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                          Şəkil URL (Boş qalsa standart villa şəkli)
                        </label>
                        <input
                          type="url"
                          placeholder="https://images.unsplash.com/..."
                          value={newVillaImageUrl}
                          onChange={(e) => setNewVillaImageUrl(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-neutral-300">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newVillaHasPool}
                          onChange={(e) => setNewVillaHasPool(e.target.checked)}
                          className="rounded accent-emerald-400"
                        />
                        <span>İsidilən Hovuz</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newVillaHasSauna}
                          onChange={(e) => setNewVillaHasSauna(e.target.checked)}
                          className="rounded accent-emerald-400"
                        />
                        <span>Sauna / Spa</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newVillaHasBilliards}
                          onChange={(e) => setNewVillaHasBilliards(e.target.checked)}
                          className="rounded accent-emerald-400"
                        />
                        <span>Bilyard Zalı</span>
                      </label>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                        Ətraflı Təsvir
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Bağ evinin üstünlükləri, mənzərəsi, hovuz və manqal şəraiti haqqında..."
                        value={newVillaDescription}
                        onChange={(e) => setNewVillaDescription(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 rounded-full bg-emerald-400 py-2.5 text-xs font-bold text-neutral-950 hover:bg-emerald-300 cursor-pointer"
                    >
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      <span>Bağ Evini Sayta Əlavə Et</span>
                    </button>
                  </form>
                )}

                {/* HOST TAB 3: INCOMING BOOKINGS FOR HOST'S VILLAS */}
                {hostCabinetTab === 'bookings' && (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {hostBookings.length === 0 ? (
                      <p className="rounded-2xl border border-white/10 bg-neutral-950/50 p-6 text-xs text-neutral-400 text-center">
                        Evləriniz üçün hələ yeni bron sifarişi daxil olmayıb.
                      </p>
                    ) : (
                      hostBookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-2xl border border-white/10 bg-neutral-950/80 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-emerald-400">#{b.id}</span>
                              <span className="font-bold text-white">{b.villaTitle || b.region}</span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  b.status === 'Confirmed'
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : b.status === 'Cancelled'
                                    ? 'bg-red-500/15 text-red-400'
                                    : 'bg-amber-500/15 text-amber-400'
                                }`}
                              >
                                {b.status === 'Confirmed' ? 'Təsdiqlənib' : b.status === 'Cancelled' ? 'Ləğv edilib' : 'Gözləyir'}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-300 mt-1">
                              Müştəri: <span className="font-semibold text-white">{b.customerName}</span> ·{' '}
                              <span className="font-mono text-amber-300">{b.customerPhoneFormatted || b.customerPhone}</span>
                            </p>
                            <p className="text-[11px] text-neutral-400 mt-0.5">
                              Giriş tarixi: {b.checkInDate} · Qonaq: {b.guests}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleHostBookingStatus(b.id, 'Confirmed')}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Təsdiqlə</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHostBookingStatus(b.id, 'Cancelled')}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-500/15 border border-red-500/30 px-2.5 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              <span>Ləğv et</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* ================================================================= */
              /* B) MÜŞTƏRİ (CUSTOMER) ŞƏXSİ KABİNETİ */
              /* ================================================================= */
              <div className="space-y-4">
                <div className="flex flex-wrap rounded-2xl border border-white/10 bg-neutral-950 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setCustomerCabinetTab('bookings')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      customerCabinetTab === 'bookings'
                        ? 'bg-amber-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    <span>Bronlarım ({myBookings.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerCabinetTab('favorites')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      customerCabinetTab === 'favorites'
                        ? 'bg-amber-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>Seçilmişlər ({favoriteVillas.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerCabinetTab('info')}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                      customerCabinetTab === 'info'
                        ? 'bg-amber-400 text-neutral-950'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Profil</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountType('Host');
                      setHostCabinetTab('add-villa');
                    }}
                    className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-emerald-500/15 border border-emerald-400/30 py-2 px-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Elan Yerləşdir</span>
                  </button>
                </div>

                {customerCabinetTab === 'bookings' && (
                  <div>
                    {myBookings.length === 0 ? (
                      <p className="rounded-2xl border border-white/10 bg-neutral-950/50 p-6 text-xs text-neutral-400 text-center">
                        Hələ aktiv bron sorğunuz yoxdur. İstənilən bağ evini seçib "Bron et" düyməsi ilə sifariş göndərə bilərsiniz.
                      </p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                        {myBookings.map((b) => (
                          <div
                            key={b.id}
                            className="rounded-xl border border-white/10 bg-neutral-950/80 p-3.5 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-bold text-amber-400">#{b.id}</span>
                              <span className="mx-1.5 text-neutral-600">·</span>
                              <span className="font-semibold text-white">{b.villaTitle || b.region}</span>
                              <p className="text-[11px] text-neutral-400 mt-0.5">
                                Tarix: {b.checkInDate} · {b.guests} · Əlaqə: {b.customerPhoneFormatted || b.customerPhone}
                              </p>
                            </div>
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
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {customerCabinetTab === 'favorites' && (
                  <div>
                    {favoriteVillas.length === 0 ? (
                      <p className="rounded-2xl border border-white/10 bg-neutral-950/50 p-6 text-xs text-neutral-400 text-center">
                        Seçilmiş bağ eviniz yoxdur.
                      </p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                        {favoriteVillas.map((v) => (
                          <div
                            key={v.id}
                            onClick={() => {
                              if (onSelectVilla) {
                                onClose();
                                onSelectVilla(v);
                              }
                            }}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-neutral-950/80 p-2.5 hover:border-amber-400/40 cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={getOptimizedImageUrl(v.imageUrl, 200, 72)}
                                alt={`${v.title} — ${v.region} seçilmiş bağ evi`}
                                loading="lazy"
                                decoding="async"
                                className="h-12 w-16 rounded-lg object-cover"
                              />
                              <div>
                                <h5 className="text-xs font-bold text-white">{v.title}</h5>
                                <p className="text-[11px] text-neutral-400">{v.region} · {v.price} ₼ / {v.period}</p>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-amber-400">Bax →</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {customerCabinetTab === 'info' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-white/10 bg-neutral-950/70 p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Hesab Növü:</span>
                        <span className="text-amber-400 font-bold">Müştəri Şəxsi Kabineti</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Ad və Soyad:</span>
                        <span className="text-white font-medium">{currentUser.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Gmail / E-poçt:</span>
                        <span className="text-white font-medium">{currentUser.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Azərbaycan Mobil Nömrəsi:</span>
                        <span className="text-white font-mono font-medium">
                          {currentUser.phoneFormatted || currentUser.phone}
                        </span>
                      </div>
                    </div>

                    {/* Gmail / E-poçt vasitəsilə şifrəni yeniləmə bloku */}
                    <div className="rounded-2xl border border-amber-400/25 bg-neutral-950/85 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-4 w-4 text-amber-400" />
                          <span className="text-xs font-bold text-white">
                            Gmail / E-poçt Təsdiqi ilə Şifrəni Yenilə
                          </span>
                        </div>
                        <a
                          href="https://mail.google.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-400/30 px-2.5 py-1 text-[10px] font-bold text-red-200 hover:bg-red-500/25"
                        >
                          <Mail className="h-3 w-3 text-red-400" />
                          <span>Gmail-i Aç</span>
                        </a>
                      </div>

                      {!resetCodeSent ? (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                          <p className="text-[11px] text-neutral-400">
                            <strong className="text-neutral-200">{currentUser.email}</strong> ünvanına 6 rəqəmli təhlükəsizlik kodu göndərərək şifrənizi yeniləyin.
                          </p>
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={async () => {
                              setResetEmail(currentUser.email);
                              setErrorMessage(null);
                              setInfoMessage(null);
                              setIsLoading(true);
                              try {
                                const res = await forgotPasswordApi(currentUser.email);
                                setSenderEmailAddress(res.emailSenderAddress || 'noreply@bagevim.az');
                                setDevCodePreview(res.devVerificationCodePreview || null);
                                setResetCodeSent(true);
                                setInfoMessage(res.message);
                              } catch (err) {
                                setErrorMessage(err instanceof Error ? err.message : 'Kod göndərilə bilmədi.');
                              } finally {
                                setIsLoading(false);
                              }
                            }}
                            className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-neutral-950 hover:bg-amber-300 shrink-0 cursor-pointer"
                          >
                            Gmail-ə Kod Göndər
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleConfirmPasswordReset} className="space-y-2.5">
                          {devCodePreview && (
                            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200 flex items-center justify-between">
                              <span>Gmail təsdiq kodunuz ({senderEmailAddress}):</span>
                              <span className="font-mono font-extrabold text-amber-400">{devCodePreview}</span>
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              maxLength={6}
                              placeholder="6 rəqəmli kod"
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                              className="rounded-xl border border-white/15 bg-neutral-900 px-3 py-2 text-center font-mono text-xs font-bold text-amber-400"
                            />
                            <input
                              type="password"
                              required
                              minLength={6}
                              placeholder="Yeni şifrə (min 6 simvol)"
                              value={newResetPassword}
                              onChange={(e) => setNewResetPassword(e.target.value)}
                              className="rounded-xl border border-white/15 bg-neutral-900 px-3 py-2 text-xs text-white"
                            />
                            <button
                              type="submit"
                              disabled={isLoading || otpCode.length < 6}
                              className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-neutral-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
                            >
                              Şifrəni Yenilə
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 py-2.5 text-xs font-bold text-red-300 hover:bg-red-500/20 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Şəxsi Kabinetdən Çıxış</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
