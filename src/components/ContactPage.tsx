import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Send,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { SITE_CONFIG, buildWhatsAppUrl } from '../config/siteConfig';
import { validateAzerbaijaniPhone, formatAzerbaijaniPhoneInput } from '../services/api';
import { ThankYouSummary } from './ThankYouPage';
import { trackEvent } from '../utils/analytics';

interface ContactPageProps {
  onNavigateHome: () => void;
  onNavigatePrivacy: () => void;
  onSubmitted: (summary: ThankYouSummary) => void;
}

interface ContactFieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  subject?: string;
  message?: string;
  acceptedPrivacy?: string;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  onNavigateHome,
  onNavigatePrivacy,
  onSubmitted,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Bağ evi seçimi və bron dəstəyi');
  const [message, setMessage] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof ContactFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = (): ContactFieldErrors => {
    const errors: ContactFieldErrors = {};

    if (fullName.trim().length < 3) {
      errors.fullName = 'Ad və soyadınız ən azı 3 simvol olmalıdır.';
    }

    const phoneCheck = validateAzerbaijaniPhone(phone);
    if (!phoneCheck.isValid) {
      errors.phone = phoneCheck.error || 'Düzgün Azərbaycan mobil nömrəsi daxil edin (+994 50/51/55/70/77/99).';
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Düzgün e-poçt ünvanı daxil edin (məs: ad@mail.az).';
    }

    if (message.trim().length < 10) {
      errors.message = 'Mesajınız ən azı 10 simvol olmalıdır ki, sizə dəqiq kömək edə bilək.';
    }

    if (!acceptedPrivacy) {
      errors.acceptedPrivacy = 'Davam etmək üçün Gizlilik Siyasətini qəbul etməlisiniz.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Zəhmət olmasa qırmızı işarələnmiş xanaları düzgün doldurun.');
      return;
    }

    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 650));

      const refCode = `ELQ-${Math.floor(100000 + Math.random() * 900000)}`;
      trackEvent('generate_lead', {
        lead_source: 'contact_page',
        subject,
      });

      onSubmitted({
        type: 'contact',
        referenceCode: refCode,
        customerName: fullName.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim() || undefined,
        subject,
      });
    } catch {
      setFormError('Mesaj göndərilərkən gözlənilməz xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-32 pb-24 sm:pt-40">
      <button
        type="button"
        onClick={onNavigateHome}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:underline cursor-pointer mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Ana səhifəyə qayıt</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Real Contact Info Cards */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-[2rem] border border-white/15 bg-gradient-to-b from-neutral-900/90 to-neutral-950 p-6 sm:p-8 shadow-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              24/7 Canlı Dəstək
            </span>

            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
              Bizimlə Birbaşa Əlaqə
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Bağ evi seçimi, korporativ istirahət, Kupça yoxlaması və ya yeni elan yerləşdirmək üçün
              komandamızla dərhal əlaqə saxlayın.
            </p>

            <div className="mt-6 space-y-3.5 text-xs sm:text-sm">
              <a
                href={`tel:${SITE_CONFIG.contact.phoneHref}`}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-neutral-900/70 p-4 hover:border-amber-400/50 transition-colors"
              >
                <Phone className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-neutral-400 block">Qaynar Xətt & Zəng</span>
                  <strong className="text-white font-mono">{SITE_CONFIG.contact.phoneDisplay}</strong>
                </div>
              </a>

              <a
                href={`mailto:${SITE_CONFIG.contact.email}`}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-neutral-900/70 p-4 hover:border-amber-400/50 transition-colors"
              >
                <Mail className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-neutral-400 block">Rəsmi E-poçt</span>
                  <strong className="text-white break-all">{SITE_CONFIG.contact.email}</strong>
                </div>
              </a>

              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-neutral-900/70 p-4">
                <MapPin className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-neutral-400 block">Baş Ofis Ünvanı</span>
                  <strong className="text-white">{SITE_CONFIG.contact.address}</strong>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-neutral-900/70 p-4">
                <Clock className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-neutral-400 block">İş Saatları</span>
                  <strong className="text-white">{SITE_CONFIG.contact.workingHours}</strong>
                </div>
              </div>
            </div>

            <a
              href={buildWhatsAppUrl('Salam, bagevim.az əlaqə səhifəsindən yazıram. Bağ evi seçimi ilə bağlı məlumat almaq istəyirəm.')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('cta_click', { location: 'contact_page', type: 'whatsapp' })}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp ilə Dərhal Yazın</span>
            </a>
          </div>
        </div>

        {/* Right: Validated Contact Form with Error & Loading States */}
        <div className="lg:col-span-7">
          <div className="rounded-[2rem] border border-white/15 bg-neutral-900/85 p-6 sm:p-8 shadow-2xl">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">Onlayn Müraciət Formu</h2>
            <p className="mt-1 text-xs text-neutral-400">
              Formu doldurun, menecerimiz 15 dəqiqə ərzində sizinlə əlaqə saxlasın.
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-neutral-300 mb-1">
                    Ad və Soyadınız *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    placeholder="Məs: Kamran Əliyev"
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? 'contact-name-err' : undefined}
                    className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none ${
                      fieldErrors.fullName
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-white/10 focus:border-amber-400'
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p id="contact-name-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{fieldErrors.fullName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-neutral-300 mb-1">
                    Azərbaycan Mobil Nömrəniz *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={17}
                    value={phone}
                    onChange={(e) => {
                      setPhone(formatAzerbaijaniPhoneInput(e.target.value));
                      clearFieldError('phone');
                    }}
                    placeholder="+994 50 123 45 67"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'contact-phone-err' : undefined}
                    className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs sm:text-sm font-mono text-white placeholder:text-neutral-500 focus:outline-none ${
                      fieldErrors.phone
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-white/10 focus:border-amber-400'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p id="contact-phone-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{fieldErrors.phone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-neutral-300 mb-1">
                    E-poçt Ünvanı (İstəyə bağlı)
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    placeholder="ad.soyad@gmail.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'contact-email-err' : undefined}
                    className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none ${
                      fieldErrors.email
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-white/10 focus:border-amber-400'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="contact-email-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{fieldErrors.email}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-neutral-300 mb-1">
                    Müraciət Mövzusu
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    <option value="Bağ evi seçimi və bron dəstəyi">Bağ evi seçimi və bron dəstəyi</option>
                    <option value="Ev sahibi kimi elan yerləşdirmə">Ev sahibi kimi elan yerləşdirmə</option>
                    <option value="Kupça yoxlaması və təhlükəsizlik">Kupça yoxlaması və təhlükəsizlik</option>
                    <option value="Korporativ və qrup sifarişləri">Korporativ və qrup sifarişləri</option>
                    <option value="Digər suallar">Digər suallar</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-neutral-300 mb-1">
                  Mesajınız *
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    clearFieldError('message');
                  }}
                  placeholder="Hansı bölgə, neçə nəfər və hansı tarixlər üçün bağ evi axtardığınızı qeyd edin..."
                  aria-invalid={Boolean(fieldErrors.message)}
                  aria-describedby={fieldErrors.message ? 'contact-message-err' : undefined}
                  className={`w-full rounded-xl border bg-neutral-950 px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none ${
                    fieldErrors.message
                      ? 'border-red-500 focus:border-red-400'
                      : 'border-white/10 focus:border-amber-400'
                  }`}
                />
                {fieldErrors.message && (
                  <p id="contact-message-err" className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{fieldErrors.message}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-2.5 text-xs text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => {
                      setAcceptedPrivacy(e.target.checked);
                      clearFieldError('acceptedPrivacy');
                    }}
                    className="mt-0.5 h-4 w-4 accent-amber-500 cursor-pointer"
                  />
                  <span>
                    Məlumatlarımın{' '}
                    <button
                      type="button"
                      onClick={onNavigatePrivacy}
                      className="text-amber-400 font-semibold hover:underline cursor-pointer"
                    >
                      Gizlilik Siyasəti
                    </button>{' '}
                    çərçivəsində emal edilməsinə razılıq verirəm.
                  </span>
                </label>
                {fieldErrors.acceptedPrivacy && (
                  <p className="mt-1 text-[11px] text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{fieldErrors.acceptedPrivacy}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3.5 text-sm font-extrabold text-neutral-950 shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Müraciət göndərilir...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Müraciəti Göndər</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
