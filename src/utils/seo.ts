import { SITE_CONFIG } from '../config/siteConfig';

export type AppRoute =
  | 'home'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'thank-you'
  | 'not-found';

export interface PageMetaConfig {
  title: string;
  description: string;
  path: string;
  image?: string;
  robots?: string;
  ogType?: 'website' | 'article';
}

export const PAGE_META_MAP: Record<AppRoute, PageMetaConfig> = {
  home: {
    title: 'bagevim.az — Azərbaycanın Bütün Bağ Evləri və Villaları',
    description:
      'Qəbələ, Quba, Bakı, Naxçıvan, Gəncə, İsmayıllı və Şəkidə rəsmi kupçalı, isidilən hovuzlu bağ evləri və villaların 24/7 onlayn bronu.',
    path: '/',
    robots: 'index, follow',
    ogType: 'website',
  },
  contact: {
    title: 'Əlaqə və 24/7 Dəstək | bagevim.az',
    description:
      'bagevim.az ilə birbaşa əlaqə saxlayın: Bakı ofis ünvanı, +994 (50) 222-00-00 qaynar xətti, WhatsApp dəstəyi və onlayn müraciət formu.',
    path: '/elaqe',
    robots: 'index, follow',
    ogType: 'website',
  },
  privacy: {
    title: 'Gizlilik Siyasəti və Çerez Qaydaları | bagevim.az',
    description:
      'bagevim.az platformasında şəxsi məlumatların qorunması, şifrələnməsi, çerez (cookie) tənzimləmələri və istifadəçi hüquqları haqqında ətraflı məlumat.',
    path: '/gizlilik-siyaseti',
    robots: 'index, follow',
    ogType: 'article',
  },
  terms: {
    title: 'İstifadə Şərtləri və Bron Qaydaları | bagevim.az',
    description:
      'bagevim.az üzərindən bağ evi və villa bronu, 20% ilkin beh şərtləri, ləğvetmə qaydaları, Kupça yoxlaması və ev sahiblərinin öhdəlikləri.',
    path: '/istifade-sertleri',
    robots: 'index, follow',
    ogType: 'article',
  },
  'thank-you': {
    title: 'Təşəkkür Edirik — Sorğunuz Qəbul Edildi | bagevim.az',
    description:
      'Bron və ya əlaqə sorğunuz bagevim.az sistemində uğurla qeydə alındı. Qısa zamanda sizinlə əlaqə saxlanılacaq.',
    path: '/tesekkur',
    robots: 'noindex, follow',
    ogType: 'website',
  },
  'not-found': {
    title: '404 — Səhifə Tapılmadı | bagevim.az',
    description:
      'Axtardığınız səhifə mövcud deyil və ya köçürülüb. bagevim.az ana səhifəsinə qayıdaraq Azərbaycanın bütün bağ evlərinə baxa bilərsiniz.',
    path: '/404',
    robots: 'noindex, follow',
    ogType: 'website',
  },
};

export function resolveRouteFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/admin' || clean === '/elanlar') return 'home';
  if (clean === '/elaqe' || clean === '/contact') return 'contact';
  if (clean === '/gizlilik-siyaseti' || clean === '/privacy' || clean === '/gizlilik') return 'privacy';
  if (clean === '/istifade-sertleri' || clean === '/terms' || clean === '/sertler') return 'terms';
  if (clean === '/tesekkur' || clean === '/tesekkurler' || clean === '/thank-you') return 'thank-you';
  return 'not-found';
}

function upsertMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attribute}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyPageMeta(meta: PageMetaConfig) {
  const fullUrl = `${SITE_CONFIG.siteUrl}${meta.path === '/' ? '/' : meta.path}`;
  const ogImage = meta.image
    ? meta.image.startsWith('http')
      ? meta.image
      : `${SITE_CONFIG.siteUrl}${meta.image}`
    : `${SITE_CONFIG.siteUrl}${SITE_CONFIG.ogImagePath}`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots || 'index, follow');
  upsertCanonicalLink(fullUrl);

  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', fullUrl);
  upsertMetaTag('property', 'og:type', meta.ogType || 'website');
  upsertMetaTag('property', 'og:image', ogImage);

  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', ogImage);
}
