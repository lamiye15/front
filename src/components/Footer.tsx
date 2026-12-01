import React from 'react';
import { Phone, Mail, MapPin, Clock, Cookie, ShieldCheck, FileText, MessageCircle } from 'lucide-react';
import { SITE_CONFIG, buildWhatsAppUrl } from '../config/siteConfig';
import { AppRoute } from '../utils/seo';

interface FooterProps {
  onOpenBooking: () => void;
  onNavigateRoute: (route: AppRoute) => void;
  onOpenCookieSettings: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenBooking,
  onNavigateRoute,
  onOpenCookieSettings,
}) => {
  return (
    <footer className="border-t border-white/10 bg-neutral-950 pt-12 pb-24 md:pb-12 text-neutral-400 text-xs">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateRoute('home');
              }}
              className="inline-flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black border border-amber-400/40 overflow-hidden p-0.5 shadow-md shadow-amber-500/15">
                <img
                  src="/logo.jpeg"
                  alt="bagevim.az — Azərbaycanın bağ evləri və villaları loqosu"
                  width={40}
                  height={40}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full rounded-full object-contain object-center"
                />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">
                bagevim<span className="text-amber-400">.az</span>
              </span>
            </a>
            <p className="text-xs text-neutral-400 leading-relaxed max-w-sm">
              Azərbaycanın bütün istirahət bölgələrində rəsmi kupçalı, isidilən hovuzlu bağ evləri və
              villaların birbaşa və şəffaf onlayn bron portalı.
            </p>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-400/40 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
            >
              Bağ Evi Bron Et
            </button>
          </div>

          {/* Contact Information Column */}
          <div className="md:col-span-5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Əlaqə Məlumatları</h3>
            <div className="space-y-2">
              <a
                href={`tel:${SITE_CONFIG.contact.phoneHref}`}
                className="flex items-center gap-2 text-neutral-300 hover:text-amber-400 transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="font-mono font-semibold">{SITE_CONFIG.contact.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${SITE_CONFIG.contact.email}`}
                className="flex items-center gap-2 text-neutral-300 hover:text-amber-400 transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>{SITE_CONFIG.contact.email}</span>
              </a>
              <p className="flex items-start gap-2 text-neutral-300">
                <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{SITE_CONFIG.contact.address}</span>
              </p>
              <p className="flex items-center gap-2 text-neutral-400">
                <Clock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>{SITE_CONFIG.contact.workingHours}</span>
              </p>
              <a
                href={buildWhatsAppUrl('Salam, bagevim.az saytından əlaqə saxlayıram.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-semibold pt-1"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp 24/7 Canlı Dəstək</span>
              </a>
            </div>
          </div>

          {/* Legal & Quick Links Column */}
          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Hüquqi & Keçidlər</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="/elaqe"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateRoute('contact');
                  }}
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-amber-400 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-neutral-500" />
                  <span>Əlaqə Səhifəsi</span>
                </a>
              </li>
              <li>
                <a
                  href="/gizlilik-siyaseti"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateRoute('privacy');
                  }}
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-amber-400 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-neutral-500" />
                  <span>Gizlilik Siyasəti</span>
                </a>
              </li>
              <li>
                <a
                  href="/istifade-sertleri"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateRoute('terms');
                  }}
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-amber-400 transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-neutral-500" />
                  <span>İstifadə Şərtləri</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-amber-400 transition-colors cursor-pointer"
                >
                  <Cookie className="h-3.5 w-3.5 text-neutral-500" />
                  <span>Çerez Tənzimləmələri</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-neutral-500 text-[11px]">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.brandName}. Bütün hüquqlar qorunur.</p>
          <p>{SITE_CONFIG.contact.serviceRegions}</p>
        </div>
      </div>
    </footer>
  );
};
