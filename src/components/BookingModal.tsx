import React, { useState, useEffect } from 'react';
import {
  X,
  CalendarCheck,
  Loader2,
  CreditCard,
  Banknote,
  AlertCircle,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import {
  submitBookingToApi,
  UserProfile,
  validateAzerbaijaniPhone,
  formatAzerbaijaniPhoneInput,
  calculateLocalAvailabilityAndPrice,
} from '../services/api';
import { SITE_CONFIG } from '../config/siteConfig';
import { ThankYouSummary } from './ThankYouPage';
import { trackEvent } from '../utils/analytics';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface BookingModalProps {
  isOpen: boolean;
  initialVilla?: Villa | null;
  initialCheckInDate?: string;
  initialCheckOutDate?: string;
  currentUser?: UserProfile | null;
  onClose: () => void;
  onBookingSuccess?: (summary: ThankYouSummary) => void;
  onNavigateTerms?: () => void;
  onNavigatePrivacy?: () => void;
}

interface BookingFieldErrors {
  dates?: string;
  name?: string;
  phone?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  terms?: string;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  initialVilla,
  initialCheckInDate,
  initialCheckOutDate,
  currentUser,
  onClose,
  onBookingSuccess,
  onNavigateTerms,
  onNavigatePrivacy,
}) => {
  const defaultIn = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const defaultOut = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const [region, setRegion] = useState('Qəbələ');
  const [guests, setGuests] = useState('4-6 nəfər');
  const [checkInDate, setCheckInDate] = useState(defaultIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultOut);
  const [paymentMethod, setPaymentMethod] = useState<'Deposit20Card' | 'OnSiteCash'>('Deposit20Card');
  const [azPaymentChannel, setAzPaymentChannel] = useState<'BirbankCard' | 'm10Qr'>('BirbankCard');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useModalBehavior(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setIsSubmitting(false);
      setErrorMessage(null);
      setFieldErrors({});
      setAcceptedTerms(true);
      if (initialVilla) {
        setRegion(initialVilla.region);
      }
      if (initialCheckInDate) {
        setCheckInDate(initialCheckInDate);
      }
      if (initialCheckOutDate) {
        setCheckOutDate(initialCheckOutDate);
      }
      if (currentUser) {
        setName(currentUser.fullName);
        setPhone(formatAzerbaijaniPhoneInput(currentUser.phone));
      }
      trackEvent('begin_checkout', {
        villa_id: initialVilla?.id || 'general',
        region: initialVilla?.region || region,
      });
    }
  }, [isOpen, initialVilla, initialCheckInDate, initialCheckOutDate, currentUser]);

  if (!isOpen) return null;

  const priceCalc = calculateLocalAvailabilityAndPrice(initialVilla, checkInDate, checkOutDate);

  const clearFieldError = (field: keyof BookingFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = (): BookingFieldErrors => {
    const errors: BookingFieldErrors = {};

    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      errors.dates = 'Çıxış tarixi giriş tarixindən ən azı 1 gün sonra olmalıdır.';
    }

    if (name.trim().length < 3) {
      errors.name = 'Adınız və soyadınız ən azı 3 simvol olmalıdır.';
    }

    const phoneCheck = validateAzerbaijaniPhone(phone);
    if (!phoneCheck.isValid) {
      errors.phone = phoneCheck.error || 'Düzgün Azərbaycan mobil nömrəsi daxil edin (+994 50/51/55/70/77/99).';
    }

    if (paymentMethod === 'Deposit20Card' && azPaymentChannel === 'BirbankCard') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length !== 16) {
        errors.cardNumber = 'Kart nömrəsi 16 rəqəmdən ibarət olmalıdır.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        errors.cardExpiry = 'Müddət AA/İİ formatında olmalıdır (məs: 08/28).';
      }
      if (!/^\d{3}$/.test(cardCvv.trim())) {
        errors.cardCvv = 'CVV 3 rəqəm olmalıdır.';
      }
    }

    if (!acceptedTerms) {
      errors.terms = 'Bronu təsdiqləmək üçün İstifadə Şərtlərini qəbul etməlisiniz.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage('Zəhmət olmasa aşağıda qırmızı ilə göstərilən xanaları düzəldin.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { booking } = await submitBookingToApi({
        villaId: initialVilla?.id,
        villaTitle: initialVilla?.title,
        region,
        checkInDate,
        checkOutDate,
        guests,
        customerName: name.trim(),
        customerPhone: phone,
        customerEmail: currentUser?.email,
        paymentMethod,
      });

      trackEvent('purchase', {
        transaction_id: booking.id,
        value: priceCalc.totalPriceAzn,
        currency: 'AZN',
        region,
      });

      const summary: ThankYouSummary = {
        type: 'booking',
        referenceCode: booking.id,
        customerName: booking.customerName,
        customerPhone: booking.customerPhoneFormatted || booking.customerPhone,
        customerEmail: currentUser?.email,
        villaTitle: initialVilla ? initialVilla.title : `${booking.region} Bağ Evi`,
        region: booking.region,
        kupcaCode: initialVilla?.kupcaCode || 'KUP-AZ-104501',
        hostName: initialVilla?.hostName || 'Təsdiqli Sahibkar',
        checkInDate,
        checkOutDate,
        nightsCount: priceCalc.nightsCount,
        totalPriceAzn: priceCalc.totalPriceAzn,
        depositAmountAzn: priceCalc.deposit20PercentAzn,
        paymentMethod,
      };

      onClose();
      onBookingSuccess?.(summary);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sorğu göndərilərkən xəta baş verdi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-white/20 bg-neutral-900 p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          title="Bağla (ESC)"
          className="sticky float-right top-0 z-20 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        <div>
          <div className="flex items-center gap-3 pr-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-neutral-950 shadow-md shrink-0">
              <CalendarCheck className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h3 id="booking-modal-title" className="text-lg sm:text-xl font-bold text-white">
                Bağ Evi Bron Et
              </h3>
              <p className="text-xs text-neutral-400 truncate">
                {initialVilla
                  ? `${initialVilla.title} (${initialVilla.region} · Kupça: ${initialVilla.kupcaCode})`
                  : 'Azərbaycanın istənilən bölgəsində zövqünüzə uyğun villa seçimi'}
              </p>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200"
            >
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="booking-region" className="text-xs font-semibold text-neutral-300 block mb-1">
                  İstirahət Bölgəsi
                </label>
                <select
                  id="booking-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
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

              <div>
                <label htmlFor="booking-guests" className="text-xs font-semibold text-neutral-300 block mb-1">
                  Qonaq Sayı
                </label>
                <select
                  id="booking-guests"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                >
                  <option value="1-3 nəfər">1 - 3 nəfər</option>
                  <option value="4-6 nəfər">4 - 6 nəfər</option>
                  <option value="7-10 nəfər">7 - 10 nəfər</option>
                  <option value="10+ nəfər">10+ nəfər (Geniş qrup)</option>
                </select>
              </div>
            </div>

            {/* Check-in & Check-out Dates */}
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="booking-checkin" className="text-xs font-semibold text-neutral-300 block mb-1">
                    Giriş Tarixi (Check-in)
                  </label>
                  <input
                    id="booking-checkin"
                    type="date"
                    value={checkInDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => {
                      const nextIn = e.target.value;
                      setCheckInDate(nextIn);
                      clearFieldError('dates');
                      if (checkOutDate <= nextIn) {
                        setCheckOutDate(
                          new Date(new Date(nextIn).getTime() + 2 * 86400000).toISOString().slice(0, 10)
                        );
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.dates)}
                    className={`w-full rounded-xl border bg-neutral-950 px-3 py-2 text-xs text-white focus:outline-none ${
                      fieldErrors.dates ? 'border-red-500' : 'border-white/10 focus:border-amber-400'
                    }`}
                  />
                </div>
                <div>
                  <label htmlFor="booking-checkout" className="text-xs font-semibold text-neutral-300 block mb-1">
                    Çıxış Tarixi (Check-out)
                  </label>
                  <input
                    id="booking-checkout"
                    type="date"
                    value={checkOutDate}
                    min={checkInDate}
                    onChange={(e) => {
                      setCheckOutDate(e.target.value);
                      clearFieldError('dates');
                    }}
                    aria-invalid={Boolean(fieldErrors.dates)}
                    className={`w-full rounded-xl border bg-neutral-950 px-3 py-2 text-xs text-white focus:outline-none ${
                      fieldErrors.dates ? 'border-red-500' : 'border-white/10 focus:border-amber-400'
                    }`}
                  />
                </div>
              </div>
              {fieldErrors.dates && (
                <p className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.dates}</span>
                </p>
              )}
            </div>

            {/* Live Price Calculator Summary Box */}
            <div className="rounded-2xl border border-amber-400/25 bg-neutral-950/90 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-neutral-300">
                <span>
                  Həftəiçi ({priceCalc.weekdayNightsCount ?? priceCalc.nightsCount} gecə × {formatAzn(priceCalc.pricePerNightAzn)}):
                </span>
                <span className="font-semibold text-white">
                  {formatAzn((priceCalc.weekdayNightsCount ?? priceCalc.nightsCount) * priceCalc.pricePerNightAzn)}
                </span>
              </div>
              {(priceCalc.weekendNightsCount ?? 0) > 0 && (
                <div className="flex justify-between text-amber-300">
                  <span>
                    Həftəsonu Cümə–Şənbə ({priceCalc.weekendNightsCount} gecə ×{' '}
                    {formatAzn(priceCalc.weekendPricePerNightAzn || Math.round(priceCalc.pricePerNightAzn * 1.15))}):
                  </span>
                  <span className="font-semibold">
                    {formatAzn(
                      (priceCalc.weekendNightsCount || 0) *
                        (priceCalc.weekendPricePerNightAzn || Math.round(priceCalc.pricePerNightAzn * 1.15))
                    )}
                  </span>
                </div>
              )}
              {priceCalc.discountAzn > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Çoxgünlük endirim ({priceCalc.discountPercent}%):</span>
                  <span className="font-bold">-{formatAzn(priceCalc.discountAzn)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-1.5 text-sm font-extrabold text-amber-400">
                <span>Yekun Məbləğ ({priceCalc.nightsCount} gecə):</span>
                <span>{formatAzn(priceCalc.totalPriceAzn)}</span>
              </div>
            </div>

            {/* Payment Method Choice */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('Deposit20Card')}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                  paymentMethod === 'Deposit20Card'
                    ? 'border-amber-400 bg-amber-400/15 text-white'
                    : 'border-white/10 bg-neutral-950 text-neutral-400'
                }`}
              >
                <CreditCard className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold block">20% İlkin Beh (Kart / m10)</span>
                  <span className="text-[10px] text-amber-300">{formatAzn(priceCalc.deposit20PercentAzn)} indi ödə</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('OnSiteCash');
                  clearFieldError('cardNumber');
                  clearFieldError('cardExpiry');
                  clearFieldError('cardCvv');
                }}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                  paymentMethod === 'OnSiteCash'
                    ? 'border-amber-400 bg-amber-400/15 text-white'
                    : 'border-white/10 bg-neutral-950 text-neutral-400'
                }`}
              >
                <Banknote className="h-4 w-4 text-emerald-400 shrink-0" />
                <div>
                  <span className="font-bold block">Yerində Ödəniş</span>
                  <span className="text-[10px] text-neutral-400">Evə giriş zamanı</span>
                </div>
              </button>
            </div>

            {/* Payment Details */}
            {paymentMethod === 'Deposit20Card' && (
              <div className="rounded-2xl border border-emerald-400/30 bg-neutral-950/95 p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-300">
                    20% Beh Şlüzü ({formatAzn(priceCalc.deposit20PercentAzn)})
                  </span>
                  <div className="flex rounded-lg border border-white/10 bg-neutral-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setAzPaymentChannel('BirbankCard')}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                        azPaymentChannel === 'BirbankCard'
                          ? 'bg-rose-600 text-white'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Birbank / AZ Kart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAzPaymentChannel('m10Qr');
                        clearFieldError('cardNumber');
                        clearFieldError('cardExpiry');
                        clearFieldError('cardCvv');
                      }}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                        azPaymentChannel === 'm10Qr'
                          ? 'bg-emerald-400 text-neutral-950'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      m10 / MilliÖN QR
                    </button>
                  </div>
                </div>

                {azPaymentChannel === 'BirbankCard' ? (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={19}
                        placeholder="4169 7388 0000 0000"
                        value={cardNumber}
                        aria-label="Kart nömrəsi"
                        aria-invalid={Boolean(fieldErrors.cardNumber)}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                          const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                          setCardNumber(formatted);
                          clearFieldError('cardNumber');
                        }}
                        className={`col-span-12 sm:col-span-7 rounded-xl border bg-neutral-900 px-3 py-2 font-mono text-xs text-white focus:outline-none ${
                          fieldErrors.cardNumber ? 'border-red-500' : 'border-white/15 focus:border-amber-400'
                        }`}
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        placeholder="AA/İİ"
                        value={cardExpiry}
                        aria-label="Kartın bitmə tarixi"
                        aria-invalid={Boolean(fieldErrors.cardExpiry)}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                          const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                          setCardExpiry(formatted);
                          clearFieldError('cardExpiry');
                        }}
                        className={`col-span-6 sm:col-span-3 rounded-xl border bg-neutral-900 px-2.5 py-2 font-mono text-xs text-center text-white focus:outline-none ${
                          fieldErrors.cardExpiry ? 'border-red-500' : 'border-white/15 focus:border-amber-400'
                        }`}
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={3}
                        placeholder="CVV"
                        value={cardCvv}
                        aria-label="CVV kodu"
                        aria-invalid={Boolean(fieldErrors.cardCvv)}
                        onChange={(e) => {
                          setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3));
                          clearFieldError('cardCvv');
                        }}
                        className={`col-span-6 sm:col-span-2 rounded-xl border bg-neutral-900 px-2 py-2 font-mono text-xs text-center text-white focus:outline-none ${
                          fieldErrors.cardCvv ? 'border-red-500' : 'border-white/15 focus:border-amber-400'
                        }`}
                      />
                    </div>
                    {(fieldErrors.cardNumber || fieldErrors.cardExpiry || fieldErrors.cardCvv) && (
                      <p className="text-[11px] text-red-400 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span>{fieldErrors.cardNumber || fieldErrors.cardExpiry || fieldErrors.cardCvv}</span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-neutral-900 px-3 py-2">
                    <div>
                      <span className="font-bold text-white block">m10 və ya Birbank QR</span>
                      <span className="text-[11px] text-neutral-400">
                        Hesab: <strong className="text-emerald-300">{SITE_CONFIG.contact.phoneDisplay}</strong> (Avto-təsdiq)
                      </span>
                    </div>
                    <span className="rounded-lg bg-emerald-400/15 border border-emerald-400/40 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 shrink-0">
                      m10 Aktiv
                    </span>
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="booking-name" className="text-xs font-semibold text-neutral-300 block mb-1">
                Adınız və Soyadınız *
              </label>
              <input
                id="booking-name"
                type="text"
                placeholder="Məs: Əli Məmmədov"
                value={name}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'booking-name-err' : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none ${
                  fieldErrors.name ? 'border-red-500 focus:border-red-400' : 'border-white/10 focus:border-amber-400'
                }`}
              />
              {fieldErrors.name && (
                <p id="booking-name-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.name}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="booking-phone" className="text-xs font-semibold text-neutral-300">
                  Azərbaycan Mobil Nömrəniz * (9 rəqəm)
                </label>
                <span className="text-[11px] font-mono text-amber-400">
                  {validateAzerbaijaniPhone(phone).subscriberDigitsCount}/9 rəqəm
                </span>
              </div>
              <input
                id="booking-phone"
                type="tel"
                maxLength={17}
                placeholder="+994 50 123 45 67"
                value={phone}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'booking-phone-err' : undefined}
                onChange={(e) => {
                  setPhone(formatAzerbaijaniPhoneInput(e.target.value));
                  clearFieldError('phone');
                }}
                className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs font-mono text-white placeholder:text-neutral-500 focus:outline-none ${
                  fieldErrors.phone ? 'border-red-500 focus:border-red-400' : 'border-white/10 focus:border-amber-400'
                }`}
              />
              {fieldErrors.phone && (
                <p id="booking-phone-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.phone}</span>
                </p>
              )}
            </div>

            <div>
              <label className="flex items-start gap-2 text-[11px] text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    clearFieldError('terms');
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-amber-500 cursor-pointer"
                />
                <span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateTerms?.();
                    }}
                    className="text-amber-400 font-semibold hover:underline cursor-pointer"
                  >
                    İstifadə Şərtlərini
                  </button>{' '}
                  və{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigatePrivacy?.();
                    }}
                    className="text-amber-400 font-semibold hover:underline cursor-pointer"
                  >
                    Gizlilik Siyasətini
                  </button>{' '}
                  qəbul edirəm.
                </span>
              </label>
              {fieldErrors.terms && (
                <p className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.terms}</span>
                </p>
              )}
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-xs sm:text-sm font-bold text-neutral-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 active:scale-95 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Bron təsdiqlənir...</span>
                  </>
                ) : (
                  <span>
                    Bronu Təsdiqlə ({priceCalc.nightsCount} gecə · {formatAzn(priceCalc.totalPriceAzn)})
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
