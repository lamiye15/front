import React from 'react';
import { CalendarCheck, Phone, MessageCircle } from 'lucide-react';
import { SITE_CONFIG, buildWhatsAppUrl } from '../config/siteConfig';
import { trackEvent } from '../utils/analytics';

interface MobileStickyCtaProps {
  onOpenBooking: () => void;
}

export const MobileStickyCta: React.FC<MobileStickyCtaProps> = ({ onOpenBooking }) => {
  return (
    <div
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/15 bg-neutral-950/95 px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-2xl shadow-[0_-10px_30px_rgba(0,0,0,0.7)]"
      role="region"
      aria-label="Sürətli mobil əlaqə və bron paneli"
    >
      <div className="mx-auto flex max-w-lg items-center gap-2">
        <a
          href={`tel:${SITE_CONFIG.contact.phoneHref}`}
          onClick={() => trackEvent('cta_click', { location: 'mobile_sticky_bar', type: 'phone_call' })}
          aria-label={`Zəng et: ${SITE_CONFIG.contact.phoneDisplay}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-neutral-900 text-amber-400 active:scale-95 transition-transform"
        >
          <Phone className="h-4 w-4" />
        </a>

        <a
          href={buildWhatsAppUrl('Salam, bagevim.az mobil saytından yazıram. Bağ evi seçimi üçün kömək istəyirəm.')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('cta_click', { location: 'mobile_sticky_bar', type: 'whatsapp' })}
          aria-label="WhatsApp canlı dəstək"
          className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-600/90 px-3.5 text-xs font-bold text-white active:scale-95 transition-transform shrink-0"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => {
            trackEvent('cta_click', { location: 'mobile_sticky_bar', type: 'open_booking' });
            onOpenBooking();
          }}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-4 text-xs font-extrabold text-neutral-950 shadow-lg shadow-amber-500/25 active:scale-95 transition-transform cursor-pointer"
        >
          <CalendarCheck className="h-4 w-4 shrink-0" />
          <span>İndi Bron Et</span>
        </button>
      </div>
    </div>
  );
};
