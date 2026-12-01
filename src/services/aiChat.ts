import { GoogleGenAI } from '@google/genai';
import { Villa } from '../data/villas';
import { BookingResponse, UserProfile } from './api';
import { SITE_CONFIG } from '../config/siteConfig';
import { formatAzn } from '../utils/ticker';

export type ChatQuickActionType =
  | 'booking'
  | 'kupca'
  | 'post-listing'
  | 'auth-cabinet'
  | 'open-receipt'
  | 'contact'
  | 'whatsapp';

export interface ChatQuickAction {
  label: string;
  type: ChatQuickActionType;
  booking?: BookingResponse;
  whatsappPrefill?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  villas?: Villa[];
  quickAction?: ChatQuickAction;
  secondaryAction?: ChatQuickAction;
  source?: 'gemini' | 'local';
  timestamp: string;
}

export interface AiChatReply {
  text: string;
  villas?: Villa[];
  quickAction?: ChatQuickAction;
  secondaryAction?: ChatQuickAction;
  source: 'gemini' | 'local';
}

export interface ParsedVillaQuery {
  region?: Villa['region'];
  type?: Villa['type'];
  minPrice?: number;
  maxPrice?: number;
  maxPerPersonPrice?: number;
  minGuests?: number;
  minBedrooms?: number;
  wantsHeatedPool: boolean;
  wantsSauna: boolean;
  wantsBilliards: boolean;
  wantsAframe: boolean;
  viewPreference?: Villa['viewType'];
  wantsCheap: boolean;
  wantsLuxury: boolean;
  wantsVillaSearch: boolean;
  kupcaCode?: string;
  bookingCode?: string;
}

export interface VillaSearchResult {
  query: ParsedVillaQuery;
  exactMatches: Villa[];
  alternatives: Villa[];
  mismatchReason?: string;
}

function normalizeAz(input: string): string {
  return input
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i');
}

/**
 * Lightweight Levenshtein edit distance to tolerate user typos like
 * "gelmdei" -> "gelmedi", "kagizim" -> "kagiz", "sikayet" -> "sikayet", "hovz" -> "hovuz".
 */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokenize(norm: string): string[] {
  return norm.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
}

/**
 * Checks whether normalized text matches any keyword directly or via typo-tolerant token match.
 */
function hasAnyTopicWord(norm: string, tokens: string[], keywords: string[]): boolean {
  for (const kw of keywords) {
    if (kw.includes(' ')) {
      if (norm.includes(kw)) return true;
      continue;
    }
    if (norm.includes(kw)) return true;
    if (kw.length >= 5) {
      const maxDist = kw.length >= 7 ? 2 : 1;
      for (const tok of tokens) {
        const stem = tok.slice(0, kw.length);
        if (editDistance(stem, kw) <= maxDist || editDistance(tok, kw) <= maxDist) {
          return true;
        }
      }
    }
  }
  return false;
}

function getLocalSavedBookings(): BookingResponse[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem('bagevim_local_bookings');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingResponse[]) : [];
  } catch {
    return [];
  }
}

const REGION_KEYWORDS: Record<Villa['region'], string[]> = {
  Qəbələ: ['qebele', 'tufandag', 'nohur', 'nohurgol', 'gabala', 'qabala', 'vendam', 'duruca'],
  Quba: ['quba', 'qecres', 'qudyalcay', 'guba', 'tengalti', 'xinaliq'],
  Bakı: ['baki', 'baku', 'abseron', 'merdekan', 'bilgeh', 'suvelan', 'novxani', 'buzovna', 'sea breeze', 'nardaran', 'pirsagi'],
  Naxçıvan: ['naxcivan', 'batabat', 'ordubad', 'nakhchivan', 'sahbuz'],
  Gəncə: ['gence', 'goygol', 'hacikend', 'ganja', 'togana'],
  İsmayıllı: ['ismayilli', 'lahic', 'qaranohur', 'ismailli', 'buynuz', 'ivanovka'],
  Şəki: ['seki', 'kis', 'xan sarayi', 'sheki', 'marxal'],
};

const REGION_TRAVEL_INFO: Record<Villa['region'], { distanceKm: number; driveTime: string; bestFor: string }> = {
  Qəbələ: { distanceKm: 220, driveTime: '~3 saat', bestFor: 'Tufandağ xizək/kanat, Nohurgöl, qış və yay ailəvi istirahəti' },
  Quba: { distanceKm: 168, driveTime: '~2 saat 15 dəq', bestFor: 'Qəçrəş meşəsi, sərin dağ çayları və yay bağ havası' },
  Bakı: { distanceKm: 30, driveTime: '~30–40 dəq', bestFor: 'Xəzər sahili, Mərdəkan/Bilgəh/Sea Breeze, həftəsonu dəniz istirahəti' },
  Naxçıvan: { distanceKm: 530, driveTime: '~1 saat təyyarə', bestFor: 'Batabat yaylağı, təmiz alp havası və müalicəvi iqlim' },
  Gəncə: { distanceKm: 360, driveTime: '~4 saat 15 dəq', bestFor: 'Hacıkənd şamlıqları və Göygöl Milli Parkı mənzərəsi' },
  İsmayıllı: { distanceKm: 185, driveTime: '~2 saat 30 dəq', bestFor: 'Lahıc, Buynuz meşəsi, sakit təbiət və A-Frame kotteclər' },
  Şəki: { distanceKm: 305, driveTime: '~3 saat 45 dəq', bestFor: 'Kiş kəndi, tarixi atmosfer, dağ və şabalıd meşələri' },
};

function detectRegionInText(norm: string): Villa['region'] | undefined {
  for (const [region, words] of Object.entries(REGION_KEYWORDS) as [Villa['region'], string[]][]) {
    if (words.some((w) => norm.includes(w))) {
      return region;
    }
  }
  return undefined;
}

export function isGeminiLiveEnabled(): boolean {
  return Boolean(
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY || '').trim()
  );
}

export function parseVillaQuery(rawQuery: string, history: ChatMessage[] = []): ParsedVillaQuery {
  const norm = normalizeAz(rawQuery.trim());

  const kupcaMatch = rawQuery.match(/KUP-AZ-\d+/i);
  const kupcaCode = kupcaMatch ? kupcaMatch[0].toUpperCase() : undefined;

  const bookingMatch = rawQuery.match(/#?(BRN-[A-Z0-9]+)/i);
  const bookingCode = bookingMatch ? bookingMatch[1].toUpperCase() : undefined;

  let region = detectRegionInText(norm);

  const isFollowUpWord =
    /\b(bes|onda|oradan|orada|onun|en ucuz|ucuzu|bahalisi|saunali|hovuzlu|bilyardli|daha ucuz|basqa)\b/.test(norm);
  if (!region && isFollowUpWord && history.length > 0) {
    const prevUserMsgs = history.filter((m) => m.role === 'user');
    const prev = prevUserMsgs[prevUserMsgs.length - 2] || prevUserMsgs[prevUserMsgs.length - 1];
    if (prev && prev.text !== rawQuery) {
      region = detectRegionInText(normalizeAz(prev.text));
    }
  }

  let type: Villa['type'] | undefined;
  if (norm.includes('satis') || norm.includes('satiliq') || norm.includes('almaq') || norm.includes('satilan')) {
    type = 'Satış';
  } else if (norm.includes('ayliq') || norm.includes('movsum')) {
    type = 'Aylıq';
  } else if (norm.includes('gunluk') || norm.includes('heftesonu')) {
    type = 'Günlük';
  }

  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  let maxPerPersonPrice: number | undefined;

  const perPersonMatch = norm.match(
    /(?:adambasi|adam\s*basi(?:na)?|nefer\s*basi(?:na)?|her\s*adam)\D{0,10}(\d{1,4})/
  );
  if (perPersonMatch) {
    maxPerPersonPrice = Number(perPersonMatch[1]);
  } else {
    const rangeMatch = norm.match(
      /(\d{2,6})\s*(?:-|–|ile|ve|dan|den|-dan|-den)\s*(\d{2,6})\s*(?:azn|manat\w*|man\b|₼|arasi|qeder|dek|kimi)?/
    );
    if (rangeMatch && !norm.includes('kup-az') && !norm.includes('brn-')) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      if (a >= 20 && b > a) {
        minPrice = a;
        maxPrice = b;
      }
    }

    if (maxPrice === undefined && minPrice === undefined) {
      const minMatch = norm.match(
        /(\d{2,6})\s*(?:\+|dan\s*yuxari|den\s*yuxari|-dan\s*yuxari|-den\s*yuxari|dan\s*baha|den\s*baha|dan\s*cox|den\s*cox)/
      );
      if (minMatch) {
        minPrice = Number(minMatch[1]);
      } else {
        const explicitPriceMatch =
          norm.match(/(\d{2,6})\s*(?:azn|manat\w*|man\b|₼|m\b|-?dek|-?e\s*qeder|-?a\s*qeder|qeder|kimi|alti|asagi)/) ||
          norm.match(/(?:max|maksimum|budce\w*|qiymet\w*)\D{0,8}(\d{2,6})/);
        if (explicitPriceMatch) {
          const val = Number(explicitPriceMatch[1]);
          if (
            val >= 20 &&
            !norm.includes(`${val}%`) &&
            !norm.includes(`${val} saat`) &&
            !norm.includes(`${val} nefer`) &&
            !norm.includes(`${val} otaq`)
          ) {
            maxPrice = val;
          }
        }
      }
    }
  }

  let minGuests: number | undefined;
  const guestMatch = norm.match(/(\d{1,2})\s*(?:nefer\w*|qonaq\w*|adam\w*|kisi\w*)/);
  if (guestMatch) {
    minGuests = Number(guestMatch[1]);
  }

  let minBedrooms: number | undefined;
  const bedroomMatch = norm.match(/(\d{1,2})\s*(?:yataq\s*)?otaq\w*/);
  if (bedroomMatch) {
    minBedrooms = Number(bedroomMatch[1]);
  }

  const wantsHeatedPool = norm.includes('isidilen') || norm.includes('isti hovuz') || norm.includes('hovuz');
  const wantsSauna = norm.includes('sauna') || norm.includes('hamam') || norm.includes('spa');
  const wantsBilliards = norm.includes('bilyard');
  const wantsAframe = norm.includes('a-frame') || norm.includes('aframe');

  let viewPreference: Villa['viewType'] | undefined;
  if (norm.includes('deniz') || norm.includes('sahil') || norm.includes('xezer')) {
    viewPreference = 'Dəniz Sahili';
  } else if (norm.includes('gol')) {
    viewPreference = 'Göl Mənzərəsi';
  } else if (norm.includes('cay')) {
    viewPreference = 'Bağ & Çay';
  } else if (norm.includes('dag') || norm.includes('mese')) {
    viewPreference = 'Dağ & Meşə';
  }

  const wantsCheap =
    norm.includes('ucuz') ||
    norm.includes('serfeli') ||
    norm.includes('en asagi') ||
    norm.includes('minimum qiymet') ||
    norm.includes('ekonom');
  const wantsLuxury =
    norm.includes('luks') ||
    norm.includes('vip') ||
    norm.includes('en yaxsi') ||
    norm.includes('premium') ||
    norm.includes('en baha');

  const villaIntentWords = [
    'ev', 'villa', 'kottec', 'bag', 'tovsiye', 'teklif', 'goster', 'axtar', 'tap',
    'hovuz', 'sauna', 'bilyard', 'a-frame', 'otaq', 'qiymet', 'ucuz', 'serfeli',
    'luks', 'vip', 'gunluk', 'ayliq', 'satis', 'satiliq', 'nefer', 'aile', 'dost', 'manat', 'azn', '₼',
  ];

  const wantsVillaSearch =
    Boolean(kupcaCode) ||
    Boolean(region) ||
    Boolean(type) ||
    maxPrice !== undefined ||
    minPrice !== undefined ||
    maxPerPersonPrice !== undefined ||
    minGuests !== undefined ||
    minBedrooms !== undefined ||
    wantsHeatedPool ||
    wantsSauna ||
    wantsBilliards ||
    wantsAframe ||
    Boolean(viewPreference) ||
    wantsCheap ||
    wantsLuxury ||
    villaIntentWords.some((w) => norm.includes(w));

  return {
    region,
    type,
    minPrice,
    maxPrice,
    maxPerPersonPrice,
    minGuests,
    minBedrooms,
    wantsHeatedPool,
    wantsSauna,
    wantsBilliards,
    wantsAframe,
    viewPreference,
    wantsCheap,
    wantsLuxury,
    wantsVillaSearch,
    kupcaCode,
    bookingCode,
  };
}

export function searchVillasStrictly(query: ParsedVillaQuery, allVillas: Villa[]): VillaSearchResult {
  if (!query.wantsVillaSearch) {
    return { query, exactMatches: [], alternatives: [] };
  }

  if (query.kupcaCode) {
    const exact = allVillas.filter((v) => v.kupcaCode?.toUpperCase() === query.kupcaCode);
    return { query, exactMatches: exact, alternatives: [] };
  }

  let effectiveType: Villa['type'] = query.type || 'Günlük';
  if (!query.type && ((query.maxPrice && query.maxPrice >= 50000) || (query.minPrice && query.minPrice >= 50000))) {
    effectiveType = 'Satış';
  }

  const typePool = allVillas.filter((v) => v.type === effectiveType);
  const regionPool = query.region ? typePool.filter((v) => v.region === query.region) : typePool;

  const exactMatches = regionPool.filter((v) => {
    if (query.maxPrice !== undefined && v.price > query.maxPrice) return false;
    if (query.minPrice !== undefined && v.price < query.minPrice) return false;
    if (query.maxPerPersonPrice !== undefined) {
      const perPerson = Math.round(v.price / Math.max(1, v.capacity));
      if (perPerson > query.maxPerPersonPrice) return false;
    }
    if (query.minGuests !== undefined && v.capacity < query.minGuests) return false;
    if (query.minBedrooms !== undefined && v.bedrooms < query.minBedrooms) return false;
    if (query.wantsSauna && !v.hasSauna) return false;
    if (query.wantsBilliards && !v.hasBilliards) return false;
    if (query.wantsHeatedPool && !normalizeAz(v.poolType).includes('isidilen')) return false;
    if (query.wantsAframe && !normalizeAz(v.title + ' ' + v.tags.join(' ')).includes('a-frame')) return false;
    if (query.viewPreference && v.viewType !== query.viewPreference) return false;
    return true;
  });

  const sortedExact = [...exactMatches].sort((a, b) => {
    if (query.wantsCheap || query.maxPrice !== undefined || query.maxPerPersonPrice !== undefined) {
      return a.price - b.price || b.rating - a.rating;
    }
    if (query.wantsLuxury || query.minPrice !== undefined) {
      return b.price - a.price || b.rating - a.rating;
    }
    return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
  });

  if (sortedExact.length > 0) {
    return {
      query: { ...query, type: effectiveType },
      exactMatches: sortedExact,
      alternatives: [],
    };
  }

  const scopeLabel = query.region ? `${query.region} bölgəsində` : 'Platformamızda';
  const typeLabel =
    effectiveType === 'Satış' ? 'satış' : effectiveType === 'Aylıq' ? 'aylıq icarə' : 'günlük';

  if (regionPool.length === 0) {
    const otherRegionsWithType = [...new Set(typePool.map((v) => v.region))];
    const fallbackAlternatives =
      typePool.length > 0
        ? [...typePool].sort((a, b) => a.price - b.price).slice(0, 3)
        : [...allVillas]
            .filter((v) => (query.region ? v.region === query.region : true))
            .sort((a, b) => a.price - b.price)
            .slice(0, 3);

    return {
      query: { ...query, type: effectiveType },
      exactMatches: [],
      alternatives: fallbackAlternatives,
      mismatchReason: `${scopeLabel} hazırda ${typeLabel} elanı mövcud deyil.${
        otherRegionsWithType.length > 0
          ? ` Hazırda ${typeLabel} elanlarımız ${otherRegionsWithType.join(', ')} bölgələrində var:`
          : ''
      }`,
    };
  }

  const cheapestInScope = [...regionPool].sort((a, b) => a.price - b.price);
  const minAvailablePrice = cheapestInScope[0].price;
  const minPerPersonVilla = [...regionPool].sort(
    (a, b) => a.price / Math.max(1, a.capacity) - b.price / Math.max(1, b.capacity)
  )[0];
  const minPerPersonVal = Math.round(minPerPersonVilla.price / Math.max(1, minPerPersonVilla.capacity));

  if (query.maxPrice !== undefined && query.maxPrice < minAvailablePrice) {
    return {
      query: { ...query, type: effectiveType },
      exactMatches: [],
      alternatives: cheapestInScope.slice(0, 3),
      mismatchReason: `${scopeLabel} ${formatAzn(query.maxPrice)}-dək ${typeLabel} bağ evimiz mövcud deyil. Ən sərfəli qiymət ${formatAzn(
        minAvailablePrice
      )}/${cheapestInScope[0].period}-dən başlayır (adambaşı ~${minPerPersonVal} ₼/gecə). Büdcənizə ən yaxın ən ucuz ${Math.min(
        3,
        cheapestInScope.length
      )} təklif:`,
    };
  }

  if (query.maxPerPersonPrice !== undefined && query.maxPerPersonPrice < minPerPersonVal) {
    const byPerPerson = [...regionPool]
      .sort((a, b) => a.price / Math.max(1, a.capacity) - b.price / Math.max(1, b.capacity))
      .slice(0, 3);
    return {
      query: { ...query, type: effectiveType },
      exactMatches: [],
      alternatives: byPerPerson,
      mismatchReason: `${scopeLabel} adambaşı ${formatAzn(query.maxPerPersonPrice)}-dək seçim mövcud deyil. Ən sərfəli adambaşı qiymət ~${formatAzn(
        minPerPersonVal
      )}/gecə-dən başlayır. Ən sərfəli alternativlər:`,
    };
  }

  const maxCapInScope = Math.max(...regionPool.map((v) => v.capacity));
  if (query.minGuests !== undefined && query.minGuests > maxCapInScope) {
    const largest = [...regionPool].sort((a, b) => b.capacity - a.capacity || a.price - b.price).slice(0, 3);
    return {
      query: { ...query, type: effectiveType },
      exactMatches: [],
      alternatives: largest,
      mismatchReason: `${scopeLabel} ${query.minGuests} nəfərlik tək bağ evi yoxdur — ən böyük tutum ${maxCapInScope} nəfərdir. Ən geniş bağ evlərimiz:`,
    };
  }

  const maxBedsInScope = Math.max(...regionPool.map((v) => v.bedrooms));
  if (query.minBedrooms !== undefined && query.minBedrooms > maxBedsInScope) {
    const mostRooms = [...regionPool].sort((a, b) => b.bedrooms - a.bedrooms || a.price - b.price).slice(0, 3);
    return {
      query: { ...query, type: effectiveType },
      exactMatches: [],
      alternatives: mostRooms,
      mismatchReason: `${scopeLabel} ${query.minBedrooms} otaqlı bağ evi mövcud deyil — maksimum ${maxBedsInScope} yataq otaqlı villalarımız var:`,
    };
  }

  const scoredAlternatives = [...regionPool]
    .map((v) => {
      let penalty = 0;
      if (query.maxPrice !== undefined && v.price > query.maxPrice) penalty += (v.price - query.maxPrice) * 2;
      if (query.minPrice !== undefined && v.price < query.minPrice) penalty += (query.minPrice - v.price) * 2;
      if (query.minGuests !== undefined && v.capacity < query.minGuests) penalty += (query.minGuests - v.capacity) * 80;
      if (query.minBedrooms !== undefined && v.bedrooms < query.minBedrooms) penalty += (query.minBedrooms - v.bedrooms) * 120;
      if (query.wantsSauna && !v.hasSauna) penalty += 150;
      if (query.wantsBilliards && !v.hasBilliards) penalty += 150;
      if (query.wantsAframe && !normalizeAz(v.title).includes('a-frame')) penalty += 150;
      if (query.viewPreference && v.viewType !== query.viewPreference) penalty += 120;
      return { v, penalty };
    })
    .sort((a, b) => a.penalty - b.penalty || a.v.price - b.v.price)
    .slice(0, 3)
    .map((x) => x.v);

  return {
    query: { ...query, type: effectiveType },
    exactMatches: [],
    alternatives: scoredAlternatives,
    mismatchReason: `Daxil etdiyiniz bütün şərtlərə eyni anda tam uyğun gələn elan tapılmadı (${scopeLabel} qiymətlər ${formatAzn(
      minAvailablePrice
    )}-dən başlayır). İstəyinizə ən yaxın ${scoredAlternatives.length} alternativ:`,
  };
}

function formatVillaBulletList(villas: Villa[]): string {
  return villas
    .map((v) => {
      const perPerson = v.period === 'gün' ? ` (~${Math.round(v.price / Math.max(1, v.capacity))} ₼/nəfər)` : '';
      return `• ${v.title} (${v.region}) — ${formatAzn(v.price)}/${v.period}${perPerson} · ${v.capacity} nəfər · ⭐ ${v.rating.toFixed(2)}`;
    })
    .join('\n');
}

/**
 * Handles ALL real-world customer support, troubleshooting, policy, travel advice, and host questions
 * with typo-tolerance and live local booking lookup.
 */
function matchSupportOrKnowledgeIntent(
  rawQuery: string,
  norm: string,
  tokens: string[],
  parsed: ParsedVillaQuery,
  allVillas: Villa[],
  currentUser?: UserProfile | null
): AiChatReply | null {
  const localBookings = getLocalSavedBookings();

  // A. Missing booking receipt / voucher / paper / confirmation / #BRN code lookup
  const asksReceiptOrMissingBooking =
    Boolean(parsed.bookingCode) ||
    (hasAnyTopicWord(norm, tokens, ['bron', 'sifaris', 'rezerv', 'voucher', 'qebz']) &&
      hasAnyTopicWord(norm, tokens, [
        'kagiz', 'qebz', 'cek', 'sened', 'voucher', 'pdf', 'tesdiq', 'gelmedi', 'gelmir', 'yoxdur',
        'tapmiram', 'harda', 'harada', 'hani', 'itdi', 'almamisam', 'gormurem', 'sms', 'mail', 'email', 'epoct',
      ]));

  if (asksReceiptOrMissingBooking) {
    // Check if we can immediately locate their actual booking!
    const matchedBooking = parsed.bookingCode
      ? localBookings.find((b) => b.id.toUpperCase() === parsed.bookingCode)
      : localBookings[0];

    if (matchedBooking) {
      return {
        text:
          `📄 Narahat olmayın, son bronunuz sistemdə qeydə alınıb!\n\n` +
          `• Bron Kodu: #${matchedBooking.id}\n` +
          `• Mülk / Bölgə: ${matchedBooking.villaTitle || `${matchedBooking.region} Bağ Evi`}\n` +
          `• Tarix: ${matchedBooking.checkInDate}${matchedBooking.checkOutDate ? ` → ${matchedBooking.checkOutDate}` : ''}\n` +
          `• Müştəri: ${matchedBooking.customerName} (${matchedBooking.customerPhoneFormatted || matchedBooking.customerPhone})\n` +
          `${matchedBooking.totalPriceAzn ? `• Məbləğ: ${formatAzn(matchedBooking.totalPriceAzn)}\n` : ''}` +
          `• Status: ${matchedBooking.status || 'Təsdiqlənib'}\n\n` +
          `Aşağıdakı düymə ilə rəsmi bron qəbzini dərhal yenidən açıb PDF kimi yükləyə/çap edə bilərsiniz.`,
        quickAction: { label: 'Bron Qəbzini Aç / PDF Çap Et', type: 'open-receipt', booking: matchedBooking },
        secondaryAction: {
          label: 'WhatsApp-la Qəbz İstə',
          type: 'whatsapp',
          whatsappPrefill: `Salam, #${matchedBooking.id} kodlu bronumun qəbzini WhatsApp vasitəsilə yenidən göndərməyinizi xahiş edirəm.`,
        },
        source: 'local',
      };
    }

    return {
      text:
        `📄 Bron kağızınız (qəbziniz) gəlməyibsə, narahat olmayın — bronunuz itməyib! Bunu 3 addımda dərhal bərpa edə bilərsiniz:\n\n` +
        `1. **Şəxsi Kabinet → Bronlarım**: Saytda hesabınıza daxil olaraq bütün aktiv bronlarınızı və #BRN kodunuzu dərhal görə bilərsiniz.\n` +
        `2. **E-poçt Spam qovluğu**: Bəzən təsdiq məktubu (noreply@bagevim.az) Spam/Promotions bölməsinə düşür.\n` +
        `3. **Operator dəstəyi**: Qeydiyyatda yazdığınız mobil nömrəni və ya ad-soyadınızı aşağıdakı WhatsApp düyməsi ilə göndərin, 2 dəqiqə ərzində rəsmi PDF bron qəbzinizi yenidən göndərək.`,
      quickAction: { label: currentUser ? 'Şəxsi Kabinet → Bronlarım' : 'Hesaba Daxil Ol (Bronlarım)', type: 'auth-cabinet' },
      secondaryAction: {
        label: 'WhatsApp-da Qəbzi Yenidən İstə',
        type: 'whatsapp',
        whatsappPrefill: `Salam, bagevim.az-da bron etdim amma bron kağızım (qəbzim) gəlmədi. Zəhmət olmasa yoxlayıb göndərərdiniz.`,
      },
      source: 'local',
    };
  }

  // B. Payment charged / card error / refund timing / deposit issue
  if (
    hasAnyTopicWord(norm, tokens, ['pul', 'kart', 'odenis', 'beh', 'm10', 'birbank', 'balans']) &&
    hasAnyTopicWord(norm, tokens, ['cixdi', 'silindi', 'qaytar', 'geri', 'gelmedi', 'problem', 'xeta', 'kecmedi', 'ne vaxt', 'nece'])
  ) {
    return {
      text:
        `💳 Ödəniş və geri qaytarma məsələləri üzrə dərhal kömək:\n\n` +
        `• **Kartdan pul çıxıb, amma təsdiq görünmürsə**: Bank tranzaksiyası 5–10 dəqiqə ərzində sinxronlaşır; əgər yenə görünməsə, çekin ekran görüntüsünü WhatsApp-a göndərin — dərhal yoxlayıb bronunuzu aktivləşdirək və ya məbləği geri qaytaraq.\n` +
        `• **Geri ödəniş müddəti**: Girişdən 72 saat əvvəl ləğv edilən bronlarda 20% beh 100% geri qaytarılır (bank kartına 1–3 iş günü, m10-a dərhal).\n` +
        `• **Alternativ**: İstəsəniz ödənişi “Yerində Nağd Ödəniş” seçimi ilə kart olmadan da bron edə bilərsiniz.`,
      quickAction: {
        label: 'Ödəniş Dəstəyi (WhatsApp)',
        type: 'whatsapp',
        whatsappPrefill: 'Salam, bagevim.az saytında ödəniş / beh məsələsi ilə bağlı kömək istəyirəm.',
      },
      secondaryAction: { label: 'Şəxsi Kabinetə Bax', type: 'auth-cabinet' },
      source: 'local',
    };
  }

  // C. Date change / modify booking / check-in & check-out hours / late arrival
  if (
    !norm.includes('ad gunu') &&
    hasAnyTopicWord(norm, tokens, ['tarix', 'giris', 'cixis', 'checkin', 'checkout', 'gecik', 'erken', 'uzat', 'bron gunu']) &&
    hasAnyTopicWord(norm, tokens, ['bron', 'deyis', 'saat', 'nece', 'olar', 'mumkun', 'uzat', 'gecik', 'erken', 'giris', 'cixis'])
  ) {
    return {
      text:
        `🕒 Giriş-çıxış saatları və bron tarixinin dəyişdirilməsi:\n\n` +
        `• **Standart saatlar**: Giriş (Check-in) adətən **14:00**-dan, Çıxış (Check-out) isə **12:00**-a qədərdir.\n` +
        `• **Erkən giriş / Gec çıxış**: Evdə həmin gün başqa qonaq yoxdursa, ev sahibi ilə razılaşaraq rahatlıqla uyğunlaşdırılır.\n` +
        `• **Tarix dəyişikliyi və ya uzatma**: Girişə ən azı 48 saat qalmış tarixinizi başqa boş günə ödənişsiz keçirə bilərsiniz. Sadəcə bron kodunuzu (#BRN) bizə yazın!`,
      quickAction: {
        label: 'Tarix Dəyişikliyi İstə (WhatsApp)',
        type: 'whatsapp',
        whatsappPrefill: 'Salam, bagevim.az-dakı bronumun tarixini / giriş saatını dəyişdirmək istəyirəm.',
      },
      source: 'local',
    };
  }

  // D. Login / Password / OTP / Verification code not arriving / Phone format issues
  if (
    hasAnyTopicWord(norm, tokens, ['sifre', 'parol', 'kod', 'otp', 'tesdiq', 'qeydiyyat', 'giris', 'hesab', 'kabinet']) &&
    hasAnyTopicWord(norm, tokens, ['unutdum', 'gelmedi', 'gelmir', 'gire bilmirem', 'alinmir', 'sehv', 'xeta', 'problem', 'islemir', 'nomre'])
  ) {
    return {
      text:
        `🔐 Hesab, şifrə və 6 rəqəmli təsdiq kodu (OTP) problemlərinin həlli:\n\n` +
        `• **6 rəqəmli kod e-poçta gəlmirsə**: Spam qovluğunu yoxlayın və ya təsdiq pəncərəsindəki “Kodu yenidən göndər” düyməsinə klikləyin (test/sandbox rejimində kod birbaşa ekranın altındakı qutuda da göstərilir).\n` +
        `• **Şifrəni unutmusunuzsa**: “Giriş” pəncərəsində “Şifrəni unutdum” bölməsindən 6 rəqəmli kodla 1 dəqiqədə sıfırlaya bilərsiniz.\n` +
        `• **Mobil nömrə xətası**: Nömrə Azərbaycan operatorlarına (050, 051, 055, 070, 077, 099, 010, 060) uyğun 9 rəqəm olmalıdır (+994 50 123 45 67).`,
      quickAction: { label: 'Giriş / Şifrə Bərpasını Aç', type: 'auth-cabinet' },
      secondaryAction: { label: 'Texniki Dəstək (WhatsApp)', type: 'whatsapp' },
      source: 'local',
    };
  }

  // E. Complaint / Host not answering / House not matching photos / Cleanliness / Pool cold
  if (
    hasAnyTopicWord(norm, tokens, ['sikayet', 'narazi', 'cavab vermir', 'acmir', 'soyuq', 'cirli', 'temiz deyil', 'sekildeki kimi deyil', 'aldad', 'problem var', 'pis'])
  ) {
    return {
      text:
        `🚨 Yaşadığınız narahatlığa görə üzr istəyirik — bagevim.az olaraq məsələni dərhal nəzarətə götürürük!\n\n` +
        `• **Ev sahibi cavab vermirsə**: Dəstək komandamız ehtiyat əlaqə xətti ilə dərhal əlaqə yaradır və ya sizə eyni bölgədə alternativ ev təklif edir.\n` +
        `• **Təmizlik / Hovuz temperaturu / Foto uyğunsuzluğu**: Bütün elanlarımız 100% real çəkiliş və sanitariya nəzarəti zəmanəti altındadır. Faktı bizə WhatsApp-la göndərdiyiniz an yerində həll edirik və ya ödənişinizi tam geri qaytarırıq.\n` +
        `• Təcili xətt: **${SITE_CONFIG.contact.phoneDisplay}** (24/7 aktiv).`,
      quickAction: {
        label: 'Təcili Şikayət / Dəstək (WhatsApp)',
        type: 'whatsapp',
        whatsappPrefill: 'Salam, bagevim.az-da təcili problem/şikayət bildirmək istəyirəm:',
      },
      secondaryAction: { label: 'Əlaqə Səhifəsinə Keç', type: 'contact' },
      source: 'local',
    };
  }

  // F. Pets, Children, Parties, Birthdays, Weddings, Noise, BBQ, Wi-Fi, Heating
  if (
    /\b(it|itim|iti|itin|pisik|pet)\b/.test(norm) ||
    hasAnyTopicWord(norm, tokens, [
      'heyvan', 'usaq', 'korpe', 'ad gunu', 'nisan', 'toy', 'meclis', 'party', 'parti',
      'ses', 'musiqi', 'manqal', 'samovar', 'wifi', 'internet', 'istilik', 'kombi', 'kondisioner',
    ])
  ) {
    return {
      text:
        `🏡 Bağ evlərində qaydalar və şərait haqqında:\n\n` +
        `• **Uşaqlar və Ailələr**: Bütün villalar ailəvi istirahət üçün uyğundur; bir çoxunda uşaq ərazisi və qapalı təhlükəsiz həyət var.\n` +
        `• **Ev heyvanları (it/pişik)**: Geniş həyətyanı sahəsi olan (10+ sot) əksər villalarda əvvəlcədən razılaşma ilə icazə verilir.\n` +
        `• **Ad günü / Ailəvi məclis**: Sakit ailəvi qeyd etmələrə icazə verilir (gecə 23:00-dan sonra yüksək səs-küy qonşulara görə məhdudlaşdırılır).\n` +
        `• **Şərait**: Bütün bağ evlərində manqal/samovar guşəsi, sürətli Wi-Fi, qışda kombi/kamin istilik sistemi və filtirlənmiş hovuz mövcuddur.\n\n` +
        `İstədiyiniz bölgəni yazın, sizin tədbirə və ya ailəyə ən uyğun evi seçək!`,
      quickAction: { label: 'İndi Bron Et', type: 'booking' },
      source: 'local',
    };
  }

  // G. Travel / Distance / Weather / Season recommendations ("qışda hara gedək?", "Bakıdan Qəbələyə yol nə qədərdir?")
  if (
    hasAnyTopicWord(norm, tokens, ['mesafe', 'yol', 'nece saat', 'hara gedek', 'hara getmek', 'meslehet', 'hava', 'qis', 'yay', 'romantik', 'transfer', 'masin'])
  ) {
    if (parsed.region) {
      const info = REGION_TRAVEL_INFO[parsed.region];
      const regionVillas = allVillas.filter((v) => v.region === parsed.region && v.period === 'gün').slice(0, 3);
      return {
        text:
          `🗺️ **${parsed.region} Səyahət Bələdçisi**:\n` +
          `• Bakıdan məsafə: **${info.distanceKm} km** (${info.driveTime})\n` +
          `• Ən çox sevilən üstünlüklər: ${info.bestFor}\n` +
          `• Aktiv kupçalı bağ evi sayı: **${allVillas.filter((v) => v.region === parsed.region).length} mülk**\n\n` +
          `Bu bölgədə ən çox seçilən bağ evlərimiz:`,
        villas: regionVillas,
        source: 'local',
      };
    }

    const winterPick = norm.includes('qis') || norm.includes('qar') || norm.includes('xizek');
    const romanticPick = norm.includes('romantik') || norm.includes('2 nefer') || norm.includes('cutluk');
    const recommended = allVillas
      .filter((v) => {
        if (v.period !== 'gün') return false;
        if (winterPick) return (v.region === 'Qəbələ' || v.region === 'Quba' || v.region === 'İsmayıllı') && v.hasSauna;
        if (romanticPick) return v.price <= 280;
        return v.featured;
      })
      .slice(0, 3);

    return {
      text: winterPick
        ? `❄️ **Qış istirahəti üçün ən ideal seçim**: Tufandağ kanatına yaxın **Qəbələ**, qarlı meşələri ilə **Quba** və **İsmayıllı**dır — bu evlərdə həm isidilən isti hovuz, həm sauna, həm də kamin var:`
        : romanticPick
          ? `💛 **2 nəfərlik sakit və romantik istirahət** üçün Nohurgöl mənzərəli A-Frame kotteclər və İsmayıllı meşə evləri əla seçimdir:`
          : `🧭 **Məsafə və İstirahət Məsləhəti**:\n• Yaxın dəniz istirahəti (30 dəq): **Bakı / Mərdəkan / Bilgəh**\n• Sərin meşə & çay (2–2.5 saat): **Quba** və **İsmayıllı**\n• Dağ, göl & qış kurortu (3 saat): **Qəbələ**\n• Tarix & təbiət (3.5–4 saat): **Şəki** və **Gəncə/Göygöl**\n\nƏn populyar 3 seçimimiz:`,
      villas: recommended,
      source: 'local',
    };
  }

  // H. Discounts / Weekend pricing / Commission / Corporate / Group pricing
  if (hasAnyTopicWord(norm, tokens, ['endirim', 'kampaniya', 'komissiya', 'faiz', 'heftesonu', 'korporativ', 'sirket', 'ucuzlas'])) {
    return {
      text:
        `🏷️ Qiymət, Endirim və Komissiya Qaydaları:\n\n` +
        `• **0% Vasitəçi Komissiyası**: Müştərilərdən əlavə makler/vasitəçi haqqı tutulmur — birbaşa sahibkar qiyməti ilə bron edirsiniz.\n` +
        `• **Çoxgünlük Endirim**: 3 gecə və daha uzun qalmalarda sistem avtomatik endirim tətbiq edir (bron pəncərəsində dərhal hesablanır).\n` +
        `• **Həftəiçi vs Həftəsonu**: Bazar ertəsi–Cümə axşamı günləri daha sərfəlidir; Cümə–Şənbə günləri yüksək tələbat tarifidir.\n` +
        `• **Korporativ / Böyük qruplar**: Xüsusi endirim üçün WhatsApp-dan tarix və qonaq sayını yazın.`,
      quickAction: { label: 'Qiyməti Hesabla (Bron Et)', type: 'booking' },
      source: 'local',
    };
  }

  // I. Kupça & security
  if (
    !parsed.region &&
    parsed.maxPrice === undefined &&
    hasAnyTopicWord(norm, tokens, ['kupca', 'cixaris', 'etibarli', 'saxta', 'tehlukesiz', 'zemanet', 'reyestr'])
  ) {
    return {
      text:
        '🛡️ bagevim.az-da təhlükəsizlik 1-ci yerdədir:\n• Bütün bağ evləri rəsmi Çıxarış (Kupça) kodu ilə yoxlanılır.\n• Hər elanın üzərində sahibkarın adı və KUP-AZ reyestr nömrəsi açıq göstərilir.\n• İstənilən evin kodunu “Kupça Yoxla” bölməsində saniyələr içində təsdiqləyə bilərsiniz.',
      quickAction: { label: 'Kupça Yoxlayıcını Aç', type: 'kupca' },
      source: 'local',
    };
  }

  // J. General booking / cancellation / payment rules
  if (
    !parsed.region &&
    parsed.maxPrice === undefined &&
    hasAnyTopicWord(norm, tokens, ['legv', 'geri qaytar', 'beh', 'odenis', 'm10', 'birbank', 'bron nece', 'nece bron', 'nece sifaris'])
  ) {
    return {
      text:
        '💳 Bron, 20% beh və ləğvetmə qaydalarımız:\n• Ödəniş: 20% ilkin beh (Birbank/AZ kart və ya m10 QR) yaxud evə giriş zamanı yerində nağd ödəniş.\n• Ləğvetmə: Giriş tarixinə ən azı 72 saat qalmış ləğv edilən bronlarda beh 100% geri qaytarılır.\n• Qəbz: Bron bitən kimi rəsmi #BRN qəbzini PDF kimi çap edə və WhatsApp-la təsdiqləyə bilərsiniz.',
      quickAction: { label: 'İndi Bron Et', type: 'booking' },
      source: 'local',
    };
  }

  // K. Host / Post or edit listing
  if (
    hasAnyTopicWord(norm, tokens, ['elan yerlesdir', 'ev sahibi', 'kiraye ver', 'oz evimi', 'elanimi', 'elani sil', 'qiymeti deyis', 'vip et'])
  ) {
    return {
      text:
        '🏡 Ev Sahibləri üçün bələdçi:\n1. Yuxarı sağdakı yaşıl **“Elan yerləşdir”** düyməsinə klikləyin və Ev Sahibi kabinetinə daxil olun.\n2. Yeni ev əlavə edin, Kupça kodunu təsdiqləyin, fotoları və qiyməti yazın.\n3. Mövcud elanınızın qiymətini yeniləmək, tarixləri bağlamaq və ya VIP etmək üçün Şəxsi Kabinetinizdən istifadə edə bilərsiniz.',
      quickAction: { label: 'Elan Yerləşdir / Ev Sahibi Kabineti', type: 'post-listing' },
      source: 'local',
    };
  }

  // L. Contact / Address / Hours
  if (
    hasAnyTopicWord(norm, tokens, ['elaqe', 'nomre', 'telefon', 'whatsapp', 'unvan', 'ofis', 'is saati', 'operator', 'canli destek', 'zeng'])
  ) {
    return {
      text:
        `📞 bagevim.az Rəsmi Əlaqə:\n• Telefon / WhatsApp: ${SITE_CONFIG.contact.phoneDisplay}\n• E-poçt: ${SITE_CONFIG.contact.email}\n• Ünvan: ${SITE_CONFIG.contact.address}\n• İş saatları: ${SITE_CONFIG.contact.workingHours}`,
      quickAction: { label: 'WhatsApp-la Yaz', type: 'whatsapp' },
      secondaryAction: { label: 'Əlaqə Səhifəsi', type: 'contact' },
      source: 'local',
    };
  }

  // M. Privacy / Legal / Cookies
  if (hasAnyTopicWord(norm, tokens, ['gizlilik', 'mexfilik', 'cerez', 'cookie', 'sertler', 'muqavile', 'huquqi'])) {
    return {
      text:
        '📜 Hüquqi və Məxfilik Məlumatları:\n• Bütün istifadəçi məlumatları PBKDF2 şifrələmə və JWT təhlükəsizliyi ilə qorunur.\n• Saytın aşağı hissəsindən (Footer) istənilən vaxt **Gizlilik Siyasəti**, **İstifadə Şərtləri** və **Çerez Tənzimləmələri** bölmələrinə baxa bilərsiniz.',
      source: 'local',
    };
  }

  // N. Gratitude / Goodbye
  if (hasAnyTopicWord(norm, tokens, ['sagol', 'sag ol', 'tesekkur', 'cox sag', 'minnetdar', 'ela', 'super', 'yaxsi'])) {
    if (tokens.length <= 4 && !parsed.wantsVillaSearch) {
      return {
        text: 'Dəyməz! 😊 Başqa hər hansı sualınız, bron və ya ev seçimi ilə bağlı köməyə ehtiyacınız olarsa, 24/7 buradayam.',
        source: 'local',
      };
    }
  }

  return null;
}

function buildLocalReply(
  rawQuery: string,
  history: ChatMessage[],
  allVillas: Villa[],
  currentUser?: UserProfile | null
): AiChatReply {
  const norm = normalizeAz(rawQuery.trim());
  const tokens = tokenize(norm);

  // 1. Greetings
  if (/^(salam|salamlar|merhaba|hi|hello|sabahin xeyir|axsamin xeyir|necesen|salam aleykum)[!.?\s]*$/.test(norm)) {
    const dailyMin = Math.min(...allVillas.filter((v) => v.period === 'gün').map((v) => v.price));
    return {
      text:
        `Salam! 👋 Mən bagevim.az 24/7 AI köməkçisiyəm.\n\nTəkcə bağ evi tapmaqda deyil — **bron qəbzi, tarix dəyişikliyi, ödəniş/beh, Kupça yoxlaması, şifrə/kod problemləri, səyahət məsləhəti və şikayətlər** daxil olmaqla hər mövzuda kömək edirəm.\n\nHazırda ${allVillas.length} rəsmi kupçalı ev aktivdir (günlük ${formatAzn(
          dailyMin
        )}-dən). Nə ilə bağlı kömək edə bilərəm?`,
      source: 'local',
    };
  }

  const parsed = parseVillaQuery(rawQuery, history);

  // 2. Explicit Kupça code lookup
  if (parsed.kupcaCode) {
    const found = allVillas.find((v) => v.kupcaCode?.toUpperCase() === parsed.kupcaCode);
    if (found) {
      return {
        text: `✅ ${parsed.kupcaCode} reyestr kodu təsdiqləndi!\n\nBu Kupça rəsmi olaraq "${found.title}" (${found.region}, ${formatAzn(
          found.price
        )}/${found.period}) mülkünə və sahibkar ${found.hostName || 'təsdiqli mülkiyyətçiyə'} məxsusdur.`,
        villas: [found],
        quickAction: { label: 'Kupça Yoxlayıcını Aç', type: 'kupca' },
        source: 'local',
      };
    }
    return {
      text: `⚠️ ${parsed.kupcaCode} kodu aktiv siyahımızda tapılmadı. Dəqiq yoxlama üçün canlı Kupça Reyestr Yoxlayıcısından istifadə edə bilərsiniz.`,
      quickAction: { label: 'Kupça Yoxlayıcını Aç', type: 'kupca' },
      source: 'local',
    };
  }

  // 3. Comprehensive Support, Troubleshooting, Booking Lookup & Knowledge Intents FIRST
  const supportReply = matchSupportOrKnowledgeIntent(rawQuery, norm, tokens, parsed, allVillas, currentUser);
  if (supportReply) {
    return supportReply;
  }

  // 4. Strict Villa Search
  if (parsed.wantsVillaSearch) {
    const result = searchVillasStrictly(parsed, allVillas);

    if (result.exactMatches.length > 0) {
      const top = result.exactMatches.slice(0, 3);
      const criteriaParts: string[] = [];
      if (result.query.region) criteriaParts.push(`${result.query.region} bölgəsində`);
      if (result.query.type === 'Satış') criteriaParts.push('satışda olan');
      if (result.query.type === 'Aylıq') criteriaParts.push('aylıq icarə');
      if (result.query.minPrice !== undefined && result.query.maxPrice !== undefined) {
        criteriaParts.push(`${formatAzn(result.query.minPrice)}–${formatAzn(result.query.maxPrice)} aralığında`);
      } else if (result.query.maxPrice !== undefined) {
        criteriaParts.push(`${formatAzn(result.query.maxPrice)}-dək`);
      } else if (result.query.minPrice !== undefined) {
        criteriaParts.push(`${formatAzn(result.query.minPrice)}-dən yuxarı`);
      }
      if (result.query.maxPerPersonPrice !== undefined) {
        criteriaParts.push(`adambaşı ${formatAzn(result.query.maxPerPersonPrice)}-dək`);
      }
      if (result.query.minGuests !== undefined) criteriaParts.push(`${result.query.minGuests}+ nəfərlik`);
      if (result.query.minBedrooms !== undefined) criteriaParts.push(`${result.query.minBedrooms}+ otaqlı`);
      if (result.query.wantsSauna) criteriaParts.push('saunalı');
      if (result.query.wantsBilliards) criteriaParts.push('bilyardlı');
      if (result.query.wantsHeatedPool) criteriaParts.push('isidilən hovuzlu');
      if (result.query.wantsCheap) criteriaParts.push('ən sərfəli');
      if (result.query.wantsLuxury) criteriaParts.push('VIP');

      const heading =
        criteriaParts.length > 0
          ? `✅ İstəyinizə (${criteriaParts.join(', ')}) tam uyğun ${result.exactMatches.length} bağ evi tapıldı. Ən yaxşı ${top.length} seçim:`
          : `🏡 Sizin üçün seçilmiş ən yaxşı ${top.length} bağ evi:`;

      return {
        text: `${heading}\n\n${formatVillaBulletList(top)}\n\nKartlardan birinə klikləyib fotolara baxa və ya dərhal bron edə bilərsiniz.`,
        villas: top,
        source: 'local',
      };
    }

    return {
      text: `ℹ️ ${result.mismatchReason}\n\n${formatVillaBulletList(
        result.alternatives
      )}\n\nİstəsəniz büdcəni və ya bölgəni dəyişərək yenidən soruşa bilərsiniz.`,
      villas: result.alternatives,
      quickAction: { label: 'WhatsApp-da Fərdi Seçim İstə', type: 'whatsapp' },
      source: 'local',
    };
  }

  // 5. Helpful conversational fallback (never dismissive — acknowledges the user's exact topic and offers immediate next step)
  return {
    text:
      `Mesajınızı aldım (“${rawQuery.trim().slice(0, 70)}${rawQuery.trim().length > 70 ? '...' : ''}”).\n\n` +
      `Sizə daha dəqiq cavab verə bilməyim üçün qısa detal yaza bilərsiniz (məsələn: bron kodunuz #BRN, bölgə/büdcə və ya yaşadığınız texniki hal) — ya da 1 kliklə canlı WhatsApp operatorumuza mesajınızı birbaşa yönləndirə bilərsiniz:`,
    quickAction: {
      label: 'Bu Sualı Canlı Operatora Göndər',
      type: 'whatsapp',
      whatsappPrefill: `Salam, bagevim.az AI çatdan yazıram. Sualım: ${rawQuery.trim()}`,
    },
    secondaryAction: { label: 'Əlaqə Formunu Aç', type: 'contact' },
    source: 'local',
  };
}

export async function askBagevimAiChat(
  userMessage: string,
  history: ChatMessage[],
  allVillas: Villa[],
  currentUser?: UserProfile | null
): Promise<AiChatReply> {
  const apiKey = (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY || ''
  ).trim();
  const parsed = parseVillaQuery(userMessage, history);
  const strictResult = searchVillasStrictly(parsed, allVillas);
  const localBookings = getLocalSavedBookings();

  // If no Gemini API key is configured, use our comprehensive local AI concierge engine
  if (!apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return buildLocalReply(userMessage, history, allVillas, currentUser);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const allowedVillas =
      strictResult.exactMatches.length > 0
        ? strictResult.exactMatches.slice(0, 6)
        : strictResult.alternatives.length > 0
          ? strictResult.alternatives.slice(0, 3)
          : allVillas.slice(0, 10);

    const candidateSummary = allowedVillas
      .map(
        (v) =>
          `[${v.id}] ${v.title} | ${v.region} (${v.zone}) | ${v.price} AZN/${v.period} | ${v.bedrooms} otaq | ${v.capacity} nəfər | ${v.poolType} | Sauna:${v.hasSauna ? 'Hə' : 'Yox'} | Kupça:${v.kupcaCode || '-'}`
      )
      .join('\n');

    const userBookingContext =
      localBookings.length > 0
        ? `İstifadəçinin bu brauzerdə qeydə alınmış son bronları:\n${localBookings
            .slice(0, 3)
            .map(
              (b) =>
                `- #${b.id} | ${b.villaTitle || b.region} | ${b.checkInDate}→${b.checkOutDate || ''} | ${b.customerName} | Status: ${b.status}`
            )
            .join('\n')}`
        : 'Bu brauzerdə hələ yerli bron qeydi yoxdur.';

    const strictConstraintNote =
      parsed.wantsVillaSearch && strictResult.exactMatches.length === 0 && strictResult.mismatchReason
        ? `VACİB BÜDCƏ/FİLTR FAKTI (bunu dürüst de): ${strictResult.mismatchReason}`
        : parsed.wantsVillaSearch
          ? `Tam uyğun tapılan elan sayı: ${strictResult.exactMatches.length}`
          : 'Bu sual ümumi dəstək / kömək / məsləhət sualıdır — istifadəçinin konkret problemini səmimi və addım-addım həll et.';

    const recentContext = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'İstifadəçi' : 'Köməkçi'}: ${m.text}`)
      .join('\n');

    const systemInstruction = `Sən bagevim.az (Azərbaycanın rəsmi kupçalı bağ evi və villa portalı) saytının hər mövzuda kömək edən ağıllı, səmimi və peşəkar AI köməkçisisən.
QƏTİ QAYDALAR:
- Təkcə ev axtarışına deyil, İSTƏNİLƏN suala (bron kağızı/qəbzi gəlməyib, ödəniş/beh problemi, giriş-çıxış saatı, tarix dəyişikliyi, şifrə/OTP kodu, şikayət, ev heyvanı/məclis, səyahət məsləhəti, ev sahibi elanı, hətta ümumi suallar) dəqiq, empatik və praktik cavab ver.
- İstifadəçinin yazdığı dildə (əsasən Azərbaycan dili) təbii və qısa cavab yaz, imla səhvlərini (məs: "gelmdei", "kagizim") rahat başa düş.
- ${strictConstraintNote}
- ${userBookingContext}
- Büdcə və filtr qaydalarına QƏTİ əməl et: heç vaxt büdcədən baha evi "uyğun" kimi təqdim etmə!
- Real əlaqə: ${SITE_CONFIG.contact.phoneDisplay}, ${SITE_CONFIG.contact.email}, ${SITE_CONFIG.contact.address}, ${SITE_CONFIG.contact.workingHours}.
- Ödəniş: 20% beh (Birbank/AZ kart, m10 QR) və ya yerində nağd. 72 saat əvvəl ləğvdə beh 100% qaytarılır. Bütün evlər rəsmi Kupça (Çıxarış) ilə yoxlanılır.
- YALNIZ istifadəçi ev tövsiyəsi istədikdə cavabın sonuna bu siyahıdan 1-3 ID yaz: VILLAS:[id1,id2]

REAL EVLƏR SİYAHISI:
${candidateSummary}`;

    const prompt = recentContext
      ? `Əvvəlki söhbət:\n${recentContext}\n\nYeni mesaj: ${userMessage}`
      : userMessage;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.45,
        maxOutputTokens: 500,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return buildLocalReply(userMessage, history, allVillas, currentUser);
    }

    let cleanedText = rawText;
    let suggestedVillas: Villa[] | undefined;
    const tagMatch = rawText.match(/VILLAS:\s*\[([^\]]+)\]/i);
    if (tagMatch) {
      cleanedText = rawText.replace(tagMatch[0], '').trim();
      const allowedIds = new Set(allowedVillas.map((v) => v.id.toLowerCase()));
      const ids = tagMatch[1]
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, '').toLowerCase())
        .filter((id) => allowedIds.has(id));
      const found = ids
        .map((id) => allowedVillas.find((v) => v.id.toLowerCase() === id))
        .filter((v): v is Villa => Boolean(v));
      if (found.length > 0) {
        suggestedVillas = found.slice(0, 3);
      }
    }

    // Attach helpful quick actions if relevant (e.g. receipt lookup)
    const localProbe = matchSupportOrKnowledgeIntent(
      userMessage,
      normalizeAz(userMessage),
      tokenize(normalizeAz(userMessage)),
      parsed,
      allVillas,
      currentUser
    );

    return {
      text: cleanedText,
      villas: suggestedVillas,
      quickAction: localProbe?.quickAction,
      secondaryAction: localProbe?.secondaryAction,
      source: 'gemini',
    };
  } catch {
    return buildLocalReply(userMessage, history, allVillas, currentUser);
  }
}
