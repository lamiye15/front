export const SITE_CONFIG = {
  brandName: 'bagevim.az',
  siteUrl:
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL)?.replace(/\/+$/, '') ||
    'https://bagevim.az',
  ogImagePath: '/og-image.jpg',
  contact: {
    email: 'bagevim.az1@gmail.com',
    officialEmail: 'info@bagevim.az',
    phoneDisplay: '+994 (50) 222-00-00',
    phoneHref: '+994502220000',
    whatsappNumber: '994502220000',
    address: 'Bakı şəhəri, Nəsimi rayonu, Azadlıq prospekti 48, AZ1007',
    workingHours: 'Hər gün 09:00 – 23:00 (24/7 WhatsApp dəstək)',
    serviceRegions: 'Qəbələ, Quba, Bakı (Abşeron), Naxçıvan, Gəncə, İsmayıllı, Şəki',
    instagramUrl: 'https://instagram.com/bagevim.az',
  },
  legal: {
    lastUpdated: '1 Dekabr 2026',
    companyName: 'bagevim.az Daşınmaz Əmlak və Onlayn Bron Platforması',
  },
} as const;

export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
