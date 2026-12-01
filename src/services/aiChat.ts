import { GoogleGenAI } from '@google/genai';
import { Villa } from '../data/villas';
import { SITE_CONFIG } from '../config/siteConfig';
import { formatAzn } from '../utils/ticker';

export type ChatQuickActionType = 'booking' | 'kupca' | 'post-listing' | 'contact' | 'whatsapp';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  villas?: Villa[];
  quickAction?: {
    label: string;
    type: ChatQuickActionType;
  };
  source?: 'gemini' | 'local';
  timestamp: string;
}

export interface AiChatReply {
  text: string;
  villas?: Villa[];
  quickAction?: {
    label: string;
    type: ChatQuickActionType;
  };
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

const REGION_KEYWORDS: Record<Villa['region'], string[]> = {
  Qəbələ: ['qebele', 'tufandag', 'nohur', 'nohurgol', 'gabala', 'qabala'],
  Quba: ['quba', 'qecres', 'qudyalcay', 'guba'],
  Bakı: ['baki', 'baku', 'abseron', 'merdekan', 'bilgeh', 'suvelan', 'novxani', 'buzovna', 'sea breeze'],
  Naxçıvan: ['naxcivan', 'batabat', 'ordubad', 'nakhchivan'],
  Gəncə: ['gence', 'goygol', 'hacikend', 'ganja'],
  İsmayıllı: ['ismayilli', 'lahic', 'qaranohur', 'ismailli', 'buynuz'],
  Şəki: ['seki', 'kis', 'xan sarayi', 'sheki'],
};

function detectRegionInText(norm: string): Villa['region'] | undefined {
  for (const [region, words] of Object.entries(REGION_KEYWORDS) as [Villa['region'], string[]][]) {
    if (words.some((w) => norm.includes(w))) {
      return region;
    }
  }
  return undefined;
}

export function parseVillaQuery(rawQuery: string, history: ChatMessage[] = []): ParsedVillaQuery {
  const norm = normalizeAz(rawQuery.trim());

  const kupcaMatch = rawQuery.match(/KUP-AZ-\d+/i);
  const kupcaCode = kupcaMatch ? kupcaMatch[0].toUpperCase() : undefined;

  let region = detectRegionInText(norm);

  // Follow-up context: if current query asks a short follow-up like "ən ucuzu?" or "saunalısı?" without a region,
  // inherit region from the immediately preceding user message if it mentioned one
  const isFollowUpWord =
    /\b(bes|onda|oradan|orada|onun|en ucuz|ucuzu|bahalisi|saunali|hovuzlu|bilyardli|daha ucuz|basqa)\b/.test(norm);
  if (!region && isFollowUpWord && history.length > 0) {
    const prevUserMsgs = history.filter((m) => m.role === 'user');
    const prev = prevUserMsgs[prevUserMsgs.length - 2] || prevUserMsgs[prevUserMsgs.length - 1];
    if (prev && prev.text !== rawQuery) {
      region = detectRegionInText(normalizeAz(prev.text));
    }
  }

  // Rental / Sale type detection
  let type: Villa['type'] | undefined;
  if (norm.includes('satis') || norm.includes('satiliq') || norm.includes('almaq') || norm.includes('satilan')) {
    type = 'Satış';
  } else if (norm.includes('ayliq') || norm.includes('movsum')) {
    type = 'Aylıq';
  } else if (norm.includes('gunluk') || norm.includes('gece') || norm.includes('heftesonu')) {
    type = 'Günlük';
  }

  // Price parsing: per-person, range, min, or max/target
  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  let maxPerPersonPrice: number | undefined;

  // Per-person price: "adambasi 40 manat", "adam basina 35 azn", "nefer basi 50"
  const perPersonMatch = norm.match(
    /(?:adambasi|adam\s*basi(?:na)?|nefer\s*basi(?:na)?|her\s*adam)\D{0,10}(\d{1,4})/
  );
  if (perPersonMatch) {
    maxPerPersonPrice = Number(perPersonMatch[1]);
  } else {
    // Range: "200-300", "200 - 300 manat", "200 ile 300 arasi", "200-den 300-e"
    const rangeMatch = norm.match(
      /(\d{2,6})\s*(?:-|–|ile|ve|dan|den|-dan|-den)\s*(\d{2,6})\s*(?:azn|manat\w*|man\b|₼|arasi|qeder|dek|kimi)?/
    );
    if (rangeMatch && !norm.includes('kup-az')) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      if (a >= 20 && b > a) {
        minPrice = a;
        maxPrice = b;
      }
    }

    if (maxPrice === undefined && minPrice === undefined) {
      // Lower bound: "400-den yuxari", "400+ manat", "400-den baha"
      const minMatch = norm.match(/(\d{2,6})\s*(?:\+|dan\s*yuxari|den\s*yuxari|-dan\s*yuxari|-den\s*yuxari|dan\s*baha|den\s*baha|dan\s*cox|den\s*cox)/);
      if (minMatch) {
        minPrice = Number(minMatch[1]);
      } else {
        // Explicit currency or budget target: "100 manata", "100 manatliq", "100 azn", "250 ₼", "250-dek", "250-e qeder", "max 300", "budce 200"
        const explicitPriceMatch =
          norm.match(/(\d{2,6})\s*(?:azn|manat\w*|man\b|₼|m\b|-?dek|-?e\s*qeder|-?a\s*qeder|qeder|kimi|alti|asagi)/) ||
          norm.match(/(?:max|maksimum|budce\w*|qiymet\w*)\D{0,8}(\d{2,6})/);
        if (explicitPriceMatch) {
          const val = Number(explicitPriceMatch[1]);
          // Guard against mistaking "20% beh" or "72 saat" for a house price
          if (val >= 20 && !norm.includes(`${val}%`) && !norm.includes(`${val} saat`) && !norm.includes(`${val} nefer`) && !norm.includes(`${val} otaq`)) {
            maxPrice = val;
          }
        }
      }
    }
  }

  // Guest count: "8 nefer", "10 neferlik", "6 qonaq", "12 adam", "8 kisi"
  let minGuests: number | undefined;
  const guestMatch = norm.match(/(\d{1,2})\s*(?:nefer\w*|qonaq\w*|adam\w*|kisi\w*)/);
  if (guestMatch) {
    minGuests = Number(guestMatch[1]);
  }

  // Bedrooms: "4 otaq", "5 otaqli", "3 yataq otagi"
  let minBedrooms: number | undefined;
  const bedroomMatch = norm.match(/(\d{1,2})\s*(?:yataq\s*)?otaq\w*/);
  if (bedroomMatch) {
    minBedrooms = Number(bedroomMatch[1]);
  }

  const wantsHeatedPool =
    norm.includes('isidilen') || norm.includes('isti hovuz') || norm.includes('hovuz');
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
  };
}

export function searchVillasStrictly(query: ParsedVillaQuery, allVillas: Villa[]): VillaSearchResult {
  if (!query.wantsVillaSearch) {
    return { query, exactMatches: [], alternatives: [] };
  }

  // 1. Exact Kupça code lookup
  if (query.kupcaCode) {
    const exact = allVillas.filter((v) => v.kupcaCode?.toUpperCase() === query.kupcaCode);
    return { query, exactMatches: exact, alternatives: [] };
  }

  // 2. Determine base type pool (default to Günlük unless user explicitly asked for Aylıq / Satış,
  //    or entered a huge price like 400000 which implies Satış)
  let effectiveType: Villa['type'] = query.type || 'Günlük';
  if (!query.type && ((query.maxPrice && query.maxPrice >= 50000) || (query.minPrice && query.minPrice >= 50000))) {
    effectiveType = 'Satış';
  }

  const typePool = allVillas.filter((v) => v.type === effectiveType);
  const regionPool = query.region ? typePool.filter((v) => v.region === query.region) : typePool;

  // 3. Apply ALL strict constraints — NEVER silently drop a constraint!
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

  // Sort exact matches intelligently based on user intent
  const sortedExact = [...exactMatches].sort((a, b) => {
    if (query.wantsCheap || query.maxPrice !== undefined || query.maxPerPersonPrice !== undefined) {
      // Price-sensitive queries -> cheapest first!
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

  // 4. ZERO EXACT MATCHES: Diagnose exact reason and pick honest, closest alternatives!
  const scopeLabel = query.region ? `${query.region} bölgəsində` : 'Platformamızda';
  const typeLabel =
    effectiveType === 'Satış' ? 'satış' : effectiveType === 'Aylıq' ? 'aylıq icarə' : 'günlük';

  // Case 4a: No listings of that type in that region (e.g. "Qubada satış ev" or "Qəbələdə aylıq ev")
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

  // Case 4b: Price budget too low! (e.g., "100 manata ev" when min is 220 ₼)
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

  // Case 4c: Guest capacity too high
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

  // Case 4d: Bedroom count too high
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

  // Case 4e: Combination of filters had 0 exact matches (e.g. region + budget + sauna)
  // Rank alternatives strictly by how close they are to budget and matching criteria!
  const scoredAlternatives = [...regionPool]
    .map((v) => {
      let penalty = 0;
      if (query.maxPrice !== undefined && v.price > query.maxPrice) {
        penalty += (v.price - query.maxPrice) * 2;
      }
      if (query.minPrice !== undefined && v.price < query.minPrice) {
        penalty += (query.minPrice - v.price) * 2;
      }
      if (query.minGuests !== undefined && v.capacity < query.minGuests) {
        penalty += (query.minGuests - v.capacity) * 80;
      }
      if (query.minBedrooms !== undefined && v.bedrooms < query.minBedrooms) {
        penalty += (query.minBedrooms - v.bedrooms) * 120;
      }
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

function buildLocalReply(rawQuery: string, history: ChatMessage[], allVillas: Villa[]): AiChatReply {
  const norm = normalizeAz(rawQuery.trim());

  // 1. Greetings
  if (/^(salam|salamlar|merhaba|hi|hello|sabahin xeyir|axsamin xeyir|necesen)[!.?\s]*$/.test(norm)) {
    const dailyMin = Math.min(...allVillas.filter((v) => v.period === 'gün').map((v) => v.price));
    return {
      text:
        `Salam! 👋 Mən bagevim.az AI köməkçisiyəm.\n\nHazırda ${allVillas.length} rəsmi kupçalı bağ evi bazamda aktivdir (günlük qiymətlər ${formatAzn(
          dailyMin
        )}-dən başlayır). Mənə bölgə, büdcə, qonaq sayı və ya bron/Kupça suallarınızı yaza bilərsiniz.\n\nMəsələn:\n• “250 manata qədər evlər”\n• “Qəbələdə 8 nəfərlik isidilən hovuzlu villa”`,
      source: 'local',
    };
  }

  // 2. Explicit Kupça code lookup
  const parsed = parseVillaQuery(rawQuery, history);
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

  // 3. FAQ intents (checked BEFORE villa search only when no explicit price/region filter is requested)
  const hasSpecificSearchFilter =
    Boolean(parsed.region) ||
    parsed.maxPrice !== undefined ||
    parsed.minPrice !== undefined ||
    parsed.maxPerPersonPrice !== undefined ||
    parsed.minGuests !== undefined ||
    parsed.minBedrooms !== undefined;

  if (!hasSpecificSearchFilter) {
    if (norm.includes('kupca') || norm.includes('cixaris') || norm.includes('etibarli') || norm.includes('saxta') || norm.includes('tehlukesiz')) {
      return {
        text:
          '🛡️ bagevim.az-da təhlükəsizlik 1-ci yerdədir:\n• Bütün bağ evləri rəsmi Çıxarış (Kupça) kodu ilə yoxlanılır.\n• Hər elanın üzərində sahibkarın adı və KUP-AZ reyestr nömrəsi açıq göstərilir.\n• İstənilən evin kodunu “Kupça Yoxla” bölməsində saniyələr içində yoxlaya bilərsiniz.',
        quickAction: { label: 'Kupça Yoxlayıcını Aç', type: 'kupca' },
        source: 'local',
      };
    }

    if (
      norm.includes('legv') ||
      norm.includes('geri qaytar') ||
      norm.includes('beh') ||
      norm.includes('odenis') ||
      norm.includes('kart') ||
      norm.includes('m10') ||
      norm.includes('birbank') ||
      norm.includes('bron nece') ||
      norm.includes('nece bron')
    ) {
      return {
        text:
          '💳 Bron, 20% beh və ləğvetmə qaydalarımız:\n• Ödəniş: 20% ilkin beh (Birbank/AZ kart və ya m10 QR) yaxud yerində nağd ödəniş.\n• Ləğvetmə: Giriş tarixinə ən azı 72 saat qalmış ləğv edilən bronlarda beh 100% geri qaytarılır.\n• Endirim: 3+ gecəlik bronlarda avtomatik çoxgünlük endirim hesablanır.',
        quickAction: { label: 'İndi Bron Et', type: 'booking' },
        source: 'local',
      };
    }

    if (norm.includes('elan yerlesdir') || norm.includes('ev sahibi') || norm.includes('kiraye ver') || norm.includes('oz evimi')) {
      return {
        text:
          '🏡 Öz bağ evinizi bagevim.az-da yerləşdirmək üçün:\n1. Yuxarı sağdakı yaşıl “Elan yerləşdir” düyməsinə klikləyin.\n2. Ev Sahibi hesabı ilə qeydiyyatdan keçin.\n3. Kupça kodunu, fotoları və qiyməti əlavə edib elanı yayımlayın.',
        quickAction: { label: 'Elan Yerləşdir', type: 'post-listing' },
        source: 'local',
      };
    }

    if (norm.includes('elaqe') || norm.includes('nomre') || norm.includes('telefon') || norm.includes('whatsapp') || norm.includes('unvan') || norm.includes('ofis') || norm.includes('saat')) {
      return {
        text:
          `📞 bagevim.az Rəsmi Əlaqə:\n• Telefon / WhatsApp: ${SITE_CONFIG.contact.phoneDisplay}\n• E-poçt: ${SITE_CONFIG.contact.email}\n• Ünvan: ${SITE_CONFIG.contact.address}\n• İş saatları: ${SITE_CONFIG.contact.workingHours}`,
        quickAction: { label: 'WhatsApp-la Yaz', type: 'whatsapp' },
        source: 'local',
      };
    }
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

    // Zero exact matches — give honest explanation + closest/cheapest real alternatives
    return {
      text: `ℹ️ ${result.mismatchReason}\n\n${formatVillaBulletList(
        result.alternatives
      )}\n\nİstəsəniz büdcəni və ya bölgəni dəyişərək yenidən soruşa bilərsiniz.`,
      villas: result.alternatives,
      quickAction: { label: 'WhatsApp-da Fərdi Seçim İstə', type: 'whatsapp' },
      source: 'local',
    };
  }

  // 5. General fallback
  const minDaily = Math.min(...allVillas.filter((v) => v.period === 'gün').map((v) => v.price));
  return {
    text:
      `Sizə dəqiq bağ evi tapmaq üçün bölgə, büdcə və ya qonaq sayını yaza bilərsiniz 😊\n\nPlatformada ${allVillas.length} rəsmi kupçalı bağ evi var (günlük qiymətlər ${formatAzn(
        minDaily
      )}-dən başlayır). Məsələn:\n• “250 manata qədər evlər”\n• “Qubada 8 nəfərlik saunalı ev”\n• “Bron və 20% beh necə işləyir?”`,
    quickAction: { label: 'WhatsApp Canlı Dəstək', type: 'whatsapp' },
    source: 'local',
  };
}

export async function askBagevimAiChat(
  userMessage: string,
  history: ChatMessage[],
  allVillas: Villa[]
): Promise<AiChatReply> {
  const apiKey = (((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY) || '').trim();
  const parsed = parseVillaQuery(userMessage, history);
  const strictResult = searchVillasStrictly(parsed, allVillas);

  // If no Gemini API key is set, answer immediately via strict deterministic concierge engine
  if (!apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return buildLocalReply(userMessage, history, allVillas);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Ground Gemini strictly on pre-filtered real candidates so it can NEVER recommend a 600 AZN house for a 100 AZN budget
    const allowedVillas =
      strictResult.exactMatches.length > 0
        ? strictResult.exactMatches.slice(0, 6)
        : strictResult.alternatives.length > 0
          ? strictResult.alternatives.slice(0, 3)
          : allVillas.slice(0, 12);

    const candidateSummary = allowedVillas
      .map(
        (v) =>
          `[${v.id}] ${v.title} | ${v.region} (${v.zone}) | ${v.price} AZN/${v.period} | ${v.bedrooms} otaq | ${v.capacity} nəfər | ${v.poolType} | Sauna:${v.hasSauna ? 'Hə' : 'Yox'} | Kupça:${v.kupcaCode || '-'}`
      )
      .join('\n');

    const strictConstraintNote =
      strictResult.exactMatches.length === 0 && strictResult.mismatchReason
        ? `VACİB FAKT (bunu istifadəçiyə dürüst de): ${strictResult.mismatchReason}`
        : `Tam uyğun tapılan elan sayı: ${strictResult.exactMatches.length}`;

    const recentContext = history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'İstifadəçi' : 'Köməkçi'}: ${m.text}`)
      .join('\n');

    const systemInstruction = `Sən bagevim.az (Azərbaycanın rəsmi kupçalı bağ evi portalı) AI köməkçisisən.
QƏTİ QAYDALAR:
- İstifadəçinin büdcəsinə və filtrlərinə DƏQİQ əməl et. Heç vaxt büdcəyə uyğun olmayan bahalı evi uyğun kimi təqdim etmə!
- ${strictConstraintNote}
- Yalnız aşağıdakı siyahıdakı real evlərdən danış, qiymət və ya ev uydurma.
- İstifadəçinin dilində (əsasən Azərbaycan dili) qısa, səmimi və dəqiq cavab ver.
- Əlaqə: ${SITE_CONFIG.contact.phoneDisplay}, ${SITE_CONFIG.contact.email}, ${SITE_CONFIG.contact.address}.
- Ödəniş: 20% beh (Birbank/AZ kart, m10 QR) və ya yerində nağd. 72 saat əvvəl ləğvdə beh 100% qaytarılır.
- Cavabın sonuna YALNIZ aşağıdakı siyahıdan seçdiyin 1-3 villa ID-sini yaz: VILLAS:[id1,id2]

UYĞUN / ƏN YAXIN REAL EVLƏR:
${candidateSummary}`;

    const prompt = recentContext
      ? `Əvvəlki söhbət:\n${recentContext}\n\nYeni sual: ${userMessage}`
      : userMessage;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.3,
        maxOutputTokens: 400,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return buildLocalReply(userMessage, history, allVillas);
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

    // Always attach strictly validated villas if query was a villa search
    if (!suggestedVillas && parsed.wantsVillaSearch) {
      suggestedVillas =
        strictResult.exactMatches.length > 0
          ? strictResult.exactMatches.slice(0, 3)
          : strictResult.alternatives.slice(0, 3);
    }

    return {
      text: cleanedText,
      villas: suggestedVillas,
      source: 'gemini',
    };
  } catch {
    return buildLocalReply(userMessage, history, allVillas);
  }
}
