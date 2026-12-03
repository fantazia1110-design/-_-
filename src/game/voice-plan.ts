/* =========================================================================
   مخطط الأصوات — طبقة نقية (بلا DOM وبلا شبكة)
   -------------------------------------------------------------------------
   وظيفتها الوحيدة: تحويل «حدث اللعبة» إلى مسار ملف صوتي + أولوية تشغيل،
   مع سلسلة بدائل (fallback) عند عدم وجود الملف.
   كل الدوال هنا قابلة للاختبار في Node بدون متصفح:
       node scripts/voice-plan-test.mjs
   ========================================================================= */

import type { CharId } from './data';

/* ------------------------------ أحداث الشخصيات ------------------------------ */
export type VoiceEvent =
  | 'turn-start' | 'dice-roll' | 'good-luck' | 'bad-luck' | 'buy' | 'refuse'
  | 'pay-rent' | 'collect-rent' | 'auction-enter' | 'auction-win' | 'auction-lose'
  | 'jail-in' | 'jail-out' | 'bankruptcy' | 'victory'
  /* أحداث أُضيفت مع نظام التعليق الشامل */
  | 'tax' | 'reward' | 'build' | 'insufficient' | 'owned-other'
  /* أحداث أُضيفت في مرحلة «النظام التفاعلي» (نصوص جاهزة، ملفات لم تُولّد بعد) */
  | 'card-draw' | 'salary' | 'doubles' | 'installment' | 'sell-to-bank'
  /* حظ حلو + وحش في حدث واحد (قرار حسام) */
  | 'luck'
  /* عمليات البنك والاتفاقات — ملفاتها وصلت في دفعة الأصوات الكاملة */
  | 'mortgage' | 'loan' | 'court' | 'alliance';

export const VOICE_EVENTS: VoiceEvent[] = [
  'turn-start', 'dice-roll', 'good-luck', 'bad-luck', 'buy', 'refuse',
  'pay-rent', 'collect-rent', 'auction-enter', 'auction-win', 'auction-lose',
  'jail-in', 'jail-out', 'bankruptcy', 'victory',
  'tax', 'reward', 'build', 'insufficient', 'owned-other',
  /* الأحداث الخمسة الجديدة — بلا ملفات صوتية حتى الآن، والكود يجرّب البديل */
  'card-draw', 'salary', 'doubles', 'installment', 'sell-to-bank',
  /* عمليات البنك والاتفاقات */
  'mortgage', 'loan', 'court', 'alliance',
];

export const VOICE_EVENT_AR: Record<VoiceEvent, string> = {
  'turn-start': 'بداية الدور',
  'dice-roll': 'رمي النرد',
  'good-luck': 'الحظ الجيد',
  'bad-luck': 'الحظ السيئ',
  buy: 'شراء عقار',
  refuse: 'رفض الشراء',
  'pay-rent': 'دفع الإيجار',
  'collect-rent': 'تحصيل الإيجار',
  'auction-enter': 'دخول المزاد',
  'auction-win': 'الفوز بالمزاد',
  'auction-lose': 'الخسارة بالمزاد',
  'jail-in': 'دخول الحجز/الزحمة',
  'jail-out': 'الخروج من الحجز',
  bankruptcy: 'الإفلاس',
  victory: 'الفوز بالمباراة',
  tax: 'دفع ضرائب أو رسوم',
  reward: 'مكافأة أو جائزة',
  build: 'بناء منزل أو برج',
  insufficient: 'الفلوس مش كفاية',
  'owned-other': 'الوقوف على عقار لاعب آخر',
  'card-draw': 'سحب بطاقة (حظ/دمغة)',
  salary: 'استلام الراتب عند المرور بالبداية',
  doubles: 'دبل النرد — دور إضافي',
  installment: 'سداد قسط العقار',
  'sell-to-bank': 'بيع عقار للبنك لسداد دين',
  mortgage: 'رهن عقار',
  loan: 'قرض من البنك',
  court: 'محكمة',
  alliance: 'اتفاق تحالف',
  luck: 'حظ (حلو أو وحش)',
};

/* ------------------------------ راجل المزاد ------------------------------ */
export type AuctionEvent =
  | 'auction-start' | 'lot-announce' | 'open-bid' | 'raise-bid' | 'no-bids'
  | 'going-once' | 'going-twice' | 'sold' | 'passed-in' | 'round-start';

export const AUCTION_EVENTS: AuctionEvent[] = [
  'auction-start', 'lot-announce', 'open-bid', 'raise-bid', 'no-bids',
  'going-once', 'going-twice', 'sold', 'passed-in', 'round-start',
];

export const AUCTION_EVENT_AR: Record<AuctionEvent, string> = {
  'auction-start': 'بدء المزاد',
  'lot-announce': 'إعلان العقار المعروض',
  'open-bid': 'طلب أول سعر',
  'raise-bid': 'طلب زيادة السعر',
  'no-bids': 'لا يوجد مزايدات',
  'going-once': 'العد التنازلي — مرة أولى',
  'going-twice': 'العد التنازلي — مرة ثانية',
  sold: 'إعلان البيع والفائز',
  'round-start': 'استعداد دورة المزاد',
  'passed-in': 'انتهاء المزاد دون بيع',
};

/* -------------------------------- الأولويات -------------------------------- */
/** 10 = قابل للإسقاط · 100 = يقطع أي شيء (نهاية اللعبة) */
export const PRIORITY = { place: 20, normal: 40, high: 60, critical: 100 } as const;

export function priorityOfChar(event: VoiceEvent): number {
  if (event === 'victory' || event === 'bankruptcy') return PRIORITY.critical;
  if (event === 'pay-rent' || event === 'collect-rent' || event === 'buy'
    || event === 'auction-enter' || event === 'auction-win' || event === 'auction-lose'
    || event === 'insufficient' || event === 'owned-other'
    || event === 'sell-to-bank' || event === 'installment'
    || event === 'mortgage' || event === 'loan' || event === 'court' || event === 'alliance') return PRIORITY.high;
  return PRIORITY.normal;
}

export function priorityOfAuction(_event: AuctionEvent): number {
  return PRIORITY.high;
}

/* --------------------------- دلالات المزاد التسعة --------------------------- */
export type AuctionPhase = 'start' | 'bid' | 'countdown' | 'sold' | 'nosale';

/**
 * يحدّد الجمل الصحيحة لمرحلة المزاد الحالية فقط (لا تشغيل عشوائي):
 *  start      → بدء + إعلان العقار + طلب أول سعر
 *  bid        → طلب زيادة (وليس عند أول مزايدة، لأنها طُلبت في البداية)
 *  countdown  → مرة أولى عند 3 ثوانٍ · مرة ثانية عند 2
 *  sold       → إعلان البيع والفائز
 *  nosale     → لا مزايدات + انتهاء دون بيع
 */
export function auctionCues(phase: AuctionPhase, opt: { first?: boolean; sec?: number } = {}): AuctionEvent[] {
  switch (phase) {
    case 'start': return ['auction-start', 'lot-announce', 'open-bid'];
    case 'bid': return opt.first ? [] : ['raise-bid'];
    case 'countdown': return opt.sec === 3 ? ['going-once'] : opt.sec === 2 ? ['going-twice'] : [];
    case 'sold': return ['sold'];
    case 'nosale': return ['no-bids', 'passed-in'];
    default: return [];
  }
}

/* ------------------------------- مسارات الملفات ------------------------------- */
export const AUDIO_ROOT = 'audio';
export const charDir = (c: CharId | string) => `${AUDIO_ROOT}/characters/${c}`;
export const auctionDir = () => `${AUDIO_ROOT}/auctioneer`;
export const placeDir = (countryId: string) => `${AUDIO_ROOT}/places/${countryId}`;

export const charPath = (c: CharId | string, file: string) => `${charDir(c)}/${file}.mp3`;
export const auctionPath = (file: string) => `${auctionDir()}/${file}.mp3`;
export const auctionRegionPath = (region: string, file: string) => `${auctionDir()}/${region}/${file}.mp3`;
export const placePath = (countryId: string, file: string) => `${placeDir(countryId)}/${file}.mp3`;

/** أسماء الملفات المسموح بها في الفهرس (حماية من مسارات غريبة) */
const FILE_RE = /^[a-z0-9][a-z0-9-]{0,63}$/i;

export interface VoiceIndex {
  /** ملفات كل شخصية (أسماء بدون .wav) */
  clips: Record<string, string[]>;
  /** ملفات راجل المزاد */
  auction: string[];
  /** راجل المزاد بلهجة كل طور: countryId → أسماء ملفات */
  auctionRegions: Record<string, string[]>;
  /** ملفات التعليق على الأماكن: countryId → أسماء ملفات (رقم الخانة أو default) */
  places: Record<string, string[]>;
}

const dedupe = (a: string[]) => Array.from(new Set(a));
const cleanList = (v: unknown): string[] =>
  Array.isArray(v) ? dedupe(v.filter((x): x is string => typeof x === 'string' && FILE_RE.test(x))) : [];

/**
 * يقرأ فهرس الأصوات بأي إصدار:
 *  - v1 (القديم): { clips: { youssef: ['dice-roll', …] } }
 *  - v2 (الجديد): { clips: {...}, auction: [...], places: { eg: ['3','7'] } }
 * الإصدار القديم يبقى صالحًا كما هو (توافق خلفي كامل).
 */
export function normalizeIndex(json: unknown): VoiceIndex {
  const out: VoiceIndex = { clips: {}, auction: [], auctionRegions: {}, places: {} };
  if (!json || typeof json !== 'object') return out;
  const j = json as Record<string, unknown>;

  const clips = j.clips;
  if (clips && typeof clips === 'object' && !Array.isArray(clips)) {
    for (const [charId, list] of Object.entries(clips as Record<string, unknown>)) {
      const files = cleanList(list);
      if (files.length) out.clips[charId] = files;
    }
  }
  out.auction = cleanList(j.auction);
  const ar = j.auctionRegions;
  if (ar && typeof ar === 'object' && !Array.isArray(ar)) {
    for (const [region, list] of Object.entries(ar as Record<string, unknown>)) {
      const files = cleanList(list);
      if (files.length) out.auctionRegions[region] = files;
    }
  }
  const places = j.places;
  if (places && typeof places === 'object' && !Array.isArray(places)) {
    for (const [countryId, list] of Object.entries(places as Record<string, unknown>)) {
      const files = cleanList(list);
      if (files.length) out.places[countryId] = files;
    }
  }
  return out;
}

/** ملفات حدث شخصية معيّن، مرتّبة (الأساس أولًا ثم -2 و -3 …) */
export function variantsOf(files: string[] | undefined, base: string): string[] {
  if (!files || !files.length) return [];
  const out = files.filter((f) => f === base || (f.startsWith(`${base}-`) && /^\d+$/.test(f.slice(base.length + 1))));
  return out.sort((a, b) => a.length - b.length || a.localeCompare(b));
}

export function hasChar(index: VoiceIndex, charId: string, event: VoiceEvent): boolean {
  return variantsOf(index.clips[charId], event).length > 0;
}

export function hasAuction(index: VoiceIndex, event: AuctionEvent, region?: string): boolean {
  const folder = auctionFolderFor(region);
  return variantsOf(folder ? index.auctionRegions[folder] : undefined, event).length > 0
    || variantsOf(index.auction, event).length > 0;
}

/**
 * مسار تعليق المكان مع سلسلة بدائل:
 *   1) ملف الخانة نفسها داخل الدولة    audio/places/<country>/<tile>.wav
 *   2) الافتراضي داخل الدولة           audio/places/<country>/default.wav
 *   3) العام                            audio/places/default.wav
 *   (لا شيء) → صمت تام بلا أي خطأ
 */
/** نوع المكان عندهم اسمه district، وعندنا region */
const kindFile = (kind: string) => (kind === 'region' ? 'district' : kind);

export function resolvePlace(
  index: VoiceIndex,
  countryId: string,
  tile: number,
  kind: string = 'default',
  rnd: () => number = () => 0
): { path: string; file: string } | null {
  const pick = (arr: string[]) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];

  // 1) ملف الخانة نفسها داخل الدولة: places/eg/12.mp3 و12-2.mp3
  const own = variantsOf(index.places[countryId], String(tile));
  if (own.length) return { path: placePath(countryId, pick(own)), file: own[0] };

  // 2) افتراضي الدولة: places/eg/default.mp3
  const def = variantsOf(index.places[countryId], 'default');
  if (def.length) return { path: placePath(countryId, pick(def)), file: 'default' };

  // 3) العام حسب النوع: places/default/governorate.mp3 · city · district · landmark
  const generic = variantsOf(index.places.default, kindFile(kind));
  if (generic.length) return { path: placePath('default', pick(generic)), file: kindFile(kind) };

  // 4) العام المطلق: places/default/default.mp3
  const fallback = variantsOf(index.places.default, 'default');
  if (fallback.length) return { path: placePath('default', pick(fallback)), file: 'default' };

  return null;
}

/** المسار الكامل لملف شخصية (null لو غير موجود في الفهرس) */
export function resolveChar(index: VoiceIndex, charId: CharId | string, event: VoiceEvent): string[] {
  return variantsOf(index.clips[charId], event).map((f) => charPath(charId, f));
}

/** فولدر صوت الدلال لكل بلد (countryId → فولدر حقيقي تحت auctioneer): الصعيد=saeed · الساحل=bahary · القاهرة=cairo · الباقي=alex */
export function auctionFolderFor(region?: string): string | undefined {
  if (!region) return undefined;
  switch (region) {
    case 'cairo': return 'cairo';
    case 'alex': return 'bahary';
    case 'giza':
    case 'saeed': return 'saeed';
    default: return 'alex';
  }
}

/** المسار الكامل لملف راجل المزاد (null لو غير موجود) */
export function resolveAuction(index: VoiceIndex, event: AuctionEvent, region?: string): string[] {
  const folder = auctionFolderFor(region);
  const regional = folder ? variantsOf(index.auctionRegions[folder], event).map((f) => auctionRegionPath(folder, f)) : [];
  return regional.length ? regional : variantsOf(index.auction, event).map((f) => auctionPath(f));
}

/* ------------------------------- اختيار البديل ------------------------------- */
/**
 * يختار نسخة مختلفة عن آخر نسخة شُغّلت لنفس المفتاح؛ لو مفيش إلا واحدة يرجعها.
 * (تنويع الجمل بدل تكرار نفس الملف)
 */
export function pickVariant(candidates: string[], lastUsedIdx: number, rnd: () => number = Math.random): number {
  if (candidates.length <= 1) return 0;
  if (lastUsedIdx < 0 || lastUsedIdx >= candidates.length) return Math.floor(rnd() * candidates.length);
  let i = Math.floor(rnd() * (candidates.length - 1));
  if (i >= lastUsedIdx) i += 1;
  return i;
}

/* ------------------------------- خطة المرحلة ------------------------------- */
/** عناصر المرحلة التجريبية الأولى — ملفات مستقلة تمامًا عن المكتبة الحالية */
export interface StageClip {
  id: string;
  kind: 'char' | 'auction' | 'place';
  path: string;
  speaker: string;
  voice: string;
  line: string;
  trigger: string;
}

export const STAGE1: StageClip[] = [
  {
    id: 's1-youssef-dice', kind: 'char', path: charPath('youssef', 'dice-roll'),
    speaker: 'يوسف', voice: 'Puck', line: 'يلا بينا… النرد في إيدي!',
    trigger: 'الضغط على رمي النرد (دور يوسف)',
  },
  {
    id: 's2-auction-start', kind: 'auction', path: auctionPath('auction-start'),
    speaker: 'راجل المزاد', voice: 'Orus (صوت مستقل)', line: 'يلا نبدأ المزاد يا جماعة!',
    trigger: 'بدء المزاد',
  },
  {
    id: 's3-auction-raise', kind: 'auction', path: auctionPath('raise-bid'),
    speaker: 'راجل المزاد', voice: 'Orus (صوت مستقل)', line: 'في حد هيزود؟ آخر فرصة يا جماعة!',
    trigger: 'طلب زيادة السعر',
  },
  {
    id: 's4-place-eg-1', kind: 'place', path: placePath('eg', '1'),
    speaker: 'المعلّق', voice: 'Zephyr (صوت مستقل)', line: 'القاهرة… محافظة، في مصر!',
    trigger: 'الوقوف على الخانة 1 في مصر (القاهرة — موجودة فعلًا في بيانات اللعبة)',
  },
  {
    id: 's5-layla-pay-rent', kind: 'char', path: charPath('layla', 'pay-rent'),
    speaker: 'ليلى', voice: 'Kore', line: 'خد الإيجار… بس ده هيطلع من حسابي!',
    trigger: 'دفع الإيجار (ليلى تدفع)',
  },
  {
    id: 's6-karim-collect-rent', kind: 'char', path: charPath('karim', 'collect-rent'),
    speaker: 'كريم', voice: 'Charon', line: 'الإيجار وصل… ولو مفيش، برّه!',
    trigger: 'استلام الإيجار (كريم المالك)',
  },
];
