import React, { useState } from 'react';
import {
  CheckCircle2,
  Home,
  MessageCircle,
  Printer,
  Copy,
  Check,
  FileCheck2,
  Calendar,
  Phone,
  Sparkles,
} from 'lucide-react';
import { SITE_CONFIG, buildWhatsAppUrl } from '../config/siteConfig';
import { formatAzn } from '../utils/ticker';

export interface ThankYouSummary {
  type: 'booking' | 'contact';
  referenceCode?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  villaTitle?: string;
  region?: string;
  kupcaCode?: string;
  hostName?: string;
  checkInDate?: string;
  checkOutDate?: string;
  nightsCount?: number;
  totalPriceAzn?: number;
  depositAmountAzn?: number;
  paymentMethod?: string;
  subject?: string;
}

interface ThankYouPageProps {
  summary: ThankYouSummary | null;
  onNavigateHome: () => void;
  onNavigateContact: () => void;
}

export const ThankYouPage: React.FC<ThankYouPageProps> = ({
  summary,
  onNavigateHome,
  onNavigateContact,
}) => {
  const [copied, setCopied] = useState(false);

  const isBooking = summary?.type === 'booking';
  const refCode = summary?.referenceCode || 'BRN-BAGEVIM';

  const whatsappText = isBooking
    ? `Salam, bagevim.az saytında bron etdim.\nBron Kodu: #${refCode}\n${
        summary?.villaTitle ? `Villa: ${summary.villaTitle}\n` : ''
      }Ad: ${summary?.customerName || 'Müştəri'}\nƏlaqə: ${summary?.customerPhone || ''}\nBölgə: ${
        summary?.region || ''
      }\nTarix: ${summary?.checkInDate || ''} → ${summary?.checkOutDate || ''}`
    : `Salam, bagevim.az saytındakı əlaqə formu vasitəsilə müraciət göndərdim. Müraciət kodu: #${refCode}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(refCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-32 pb-24 sm:pt-40">
      <div className="relative overflow-hidden rounded-[2.5rem] border border-emerald-400/30 bg-gradient-to-b from-neutral-900/95 via-neutral-950 to-neutral-900/95 p-6 sm:p-12 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-3/4 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative z-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-400 shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Sorğunuz Uğurla Qeydə Alındı
          </span>

          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold text-white">
            {isBooking ? 'Təşəkkür edirik! Bronunuz təsdiqləndi' : 'Təşəkkür edirik! Müraciətiniz qəbul edildi'}
          </h1>

          <p className="mt-2.5 text-sm text-neutral-400 max-w-xl mx-auto leading-relaxed">
            {isBooking
              ? 'Bron qəbziniz bagevim.az reyestrində qeydə alındı. Müştəri xidmətlərimiz və ev sahibi 15 dəqiqə ərzində sizinlə əlaqə saxlayacaq.'
              : 'Mesajınız bagevim.az dəstək komandasına çatdırıldı. Ən qısa müddətdə qeyd etdiyiniz telefon və ya e-poçt ünvanı ilə geri dönüş edəcəyik.'}
          </p>

          {/* Reference / Booking Receipt Card */}
          <div className="mt-7 rounded-3xl border border-amber-400/30 bg-neutral-950/90 p-5 sm:p-6 text-left space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-400">Sorğu Kodu:</span>
                <strong className="font-mono text-sm sm:text-base font-extrabold text-amber-400">
                  #{refCode}
                </strong>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-neutral-800 px-2.5 py-1 text-[11px] font-semibold text-neutral-200 hover:bg-neutral-700 cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold text-emerald-300">
                Aktiv · Qeydə Alınıb
              </span>
            </div>

            {summary ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {summary.customerName && (
                  <div>
                    <span className="text-neutral-500 block">Ad və Soyad:</span>
                    <strong className="text-white">{summary.customerName}</strong>
                  </div>
                )}
                {summary.customerPhone && (
                  <div>
                    <span className="text-neutral-500 block">Əlaqə Nömrəsi:</span>
                    <strong className="font-mono text-white">{summary.customerPhone}</strong>
                  </div>
                )}
                {summary.customerEmail && (
                  <div>
                    <span className="text-neutral-500 block">E-poçt:</span>
                    <strong className="text-white">{summary.customerEmail}</strong>
                  </div>
                )}
                {summary.villaTitle && (
                  <div>
                    <span className="text-neutral-500 block">Seçilmiş Mülk:</span>
                    <strong className="text-amber-300">{summary.villaTitle}</strong>
                  </div>
                )}
                {summary.region && (
                  <div>
                    <span className="text-neutral-500 block">Bölgə:</span>
                    <strong className="text-white">{summary.region}</strong>
                  </div>
                )}
                {summary.kupcaCode && (
                  <div>
                    <span className="text-neutral-500 block">Rəsmi Kupça:</span>
                    <strong className="text-emerald-300 inline-flex items-center gap-1">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {summary.kupcaCode} {summary.hostName ? `(${summary.hostName})` : ''}
                    </strong>
                  </div>
                )}
                {summary.checkInDate && summary.checkOutDate && (
                  <div>
                    <span className="text-neutral-500 block">Giriş — Çıxış:</span>
                    <strong className="text-white inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-amber-400" />
                      {summary.checkInDate} → {summary.checkOutDate}
                      {summary.nightsCount ? ` (${summary.nightsCount} gecə)` : ''}
                    </strong>
                  </div>
                )}
                {summary.subject && (
                  <div className="sm:col-span-2">
                    <span className="text-neutral-500 block">Müraciət Mövzusu:</span>
                    <strong className="text-white">{summary.subject}</strong>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-neutral-300 leading-relaxed">
                Sorğunuz müvəffəqiyyətlə qeydə alındı. Əlavə sualınız olarsa, 24/7 WhatsApp dəstəyi və ya{' '}
                <a href={`tel:${SITE_CONFIG.contact.phoneHref}`} className="text-amber-400 font-semibold hover:underline">
                  {SITE_CONFIG.contact.phoneDisplay}
                </a>{' '}
                nömrəsi ilə bizimlə əlaqə saxlaya bilərsiniz.
              </p>
            )}

            {typeof summary?.totalPriceAzn === 'number' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-sm">
                <span className="text-neutral-400 font-semibold">Yekun Məbləğ:</span>
                <div className="text-right">
                  <strong className="text-lg font-extrabold text-amber-400">
                    {formatAzn(summary.totalPriceAzn)}
                  </strong>
                  {summary.paymentMethod === 'Deposit20Card' && typeof summary.depositAmountAzn === 'number' && (
                    <span className="block text-[11px] text-emerald-300">
                      20% ilkin beh: {formatAzn(summary.depositAmountAzn)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={buildWhatsAppUrl(whatsappText)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp ilə Təsdiqlə</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-5 py-3 text-xs sm:text-sm font-bold text-amber-300 hover:bg-amber-400/25 transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Qəbzi Çap Et / PDF</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-2.5 text-xs font-bold text-white hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Ana Səhifəyə Qayıt</span>
            </button>

            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
            >
              <Phone className="h-3.5 w-3.5 text-amber-400" />
              <span>Əlaqə Səhifəsi</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
