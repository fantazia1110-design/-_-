/**
 * نظام الدول العربية — بيانات الدول والمدن والعملات والاقتصاد
 * =============================================================
 * كل دولة تُعرّف بـ: العلم، العملة، رأس المال، 8 مجموعات لونية بأسماء محلية،
 * و23 مكانًا حقيقيًا (محافظة/مدينة/منطقة/معلم) موزّعة على المجموعات.
 *
 * كل الأسعار داخل اللعبة افتراضية للتوازن — وليست تقييمات عقارية أو أسعار صرف.
 * التوازن: أسعار كل دولة = (نسبة ثابتة من رأس مال البداية) × رأس مال الدولة،
 * لذلك صعوبة اللعب متطابقة في الـ22 دولة مهما اختلفت العملة.
 */
import { TILES } from './data';
import type { GroupId, Tile } from './data';

export type PlaceType = 'governorate' | 'city' | 'region' | 'landmark';

export const PLACE_TYPE_AR: Record<PlaceType, string> = {
  governorate: 'محافظة',
  city: 'مدينة',
  region: 'منطقة',
  landmark: 'معلم',
};

/**
 * المسمّى الإداري الإقليمي الصحيح لكل دولة (مفرد/جمع).
 * ليست كل الدول «محافظات»: الإمارات إمارات، الجزائر/تونس/عُمان ولايات،
 * المغرب جهات، قطر/ليبيا بلديات، السعودية/الصومال/جيبوتي مناطق، جزر القمر جزر.
 */
export const ADMIN_UNITS: Record<string, [string, string]> = {
  eg: ['محافظة', 'محافظات'],
  sa: ['منطقة', 'مناطق'],
  ae: ['إمارة', 'إمارات'],
  kw: ['محافظة', 'محافظات'],
  qa: ['بلدية', 'بلديات'],
  bh: ['محافظة', 'محافظات'],
  om: ['ولاية', 'ولايات'],
  jo: ['محافظة', 'محافظات'],
  ps: ['محافظة', 'محافظات'],
  lb: ['محافظة', 'محافظات'],
  sy: ['محافظة', 'محافظات'],
  iq: ['محافظة', 'محافظات'],
  ye: ['محافظة', 'محافظات'],
  ma: ['جهة', 'جهات'],
  dz: ['ولاية', 'ولايات'],
  tn: ['ولاية', 'ولايات'],
  ly: ['بلدية', 'بلديات'],
  sd: ['ولاية', 'ولايات'],
  mr: ['ولاية', 'ولايات'],
  so: ['منطقة', 'مناطق'],
  dj: ['منطقة', 'مناطق'],
  km: ['جزيرة', 'جزر'],
  giza: ['منطقة', 'مناطق'],
  cairo: ['منطقة', 'مناطق'],
  alex: ['منطقة', 'مناطق'],
  saeed: ['منطقة', 'مناطق'],
};

export const adminUnitOf = (id: string): { one: string; many: string } => {
  const row = ADMIN_UNITS[id] ?? ['محافظة', 'محافظات'];
  return { one: row[0], many: row[1] };
};

export interface Currency {
  code: string;
  symbol: string;
  nameAr: string;
}

export interface CountryPlace {
  id: string;
  nameAr: string;
  type: PlaceType;
  group: GroupId;
  note?: string;
  /** ترتيب العقار على اللوحة (غائب للأماكن الإضافية خارج اللوحة) */
  tile?: number;
}

export interface Country {
  id: string;
  nameAr: string;
  nameEn: string;
  flag: string;
  currency: Currency;
  altCurrencies: Currency[];
  economy: {
    startingBalance: number;
    salary: number;
    /** أصغر وحدة تقريب للنقود في هذه العملة */
    step: number;
  };
  groupNames: Record<GroupId, string>;
  /** المسمّى الإداري المحلي: محافظة/ولاية/إمارة/منطقة/بلدية/جهة/جزيرة */
  adminUnit: { one: string; many: string };
  /** 23 مكانًا على اللوحة بترتيب الخانات */
  places: CountryPlace[];
  /** أماكن إضافية للمعاينة فقط (خارج اللوحة) */
  extra: CountryPlace[];
  board: Tile[];
}

export const GROUP_ORDER: GroupId[] = ['sky', 'red', 'orange', 'teal', 'green', 'pink', 'gold', 'brown'];
export const GROUP_SLOTS: Record<GroupId, number> = { sky: 3, red: 4, orange: 2, teal: 3, green: 3, pink: 3, gold: 2, brown: 3 };
export const BOARD_PROPERTIES = 23;

/** رأس المال المرجعي الذي بُنيت عليه أسعار لوحة القاهرة الأصلية */
const BASE_START = 15_000_000;

/* ------------------------------ helpers ------------------------------ */
const digits = (n: number) => Math.floor(Math.log10(Math.max(1, n))) + 1;
export const moneyStep = (start: number) => Math.pow(10, digits(start) - 4);

/** تقريب لرقمين معنويين — يعطي أرقامًا "نظيفة" بأي عملة */
export function nice(v: number): number {
  if (!isFinite(v) || v <= 0) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 2);
  return Math.max(p, Math.round(v / p) * p);
}

const placeId = (countryId: string, group: GroupId, k: number) => `${countryId}.${group}.${k}`;

/* ------------------------------ raw data ------------------------------ */
type Row = [name: string, type: PlaceType, note?: string];
const p = (name: string, type: PlaceType = 'city', note?: string): Row => [name, type, note];
const G = (name: string, type: PlaceType = 'city'): Row => [name, type];
const L = (name: string, note: string): Row => [name, 'landmark', note];

interface RawCountry {
  id: string;
  nameAr: string;
  nameEn: string;
  flag: string;
  currency: [string, string, string];
  alt?: [string, string, string][];
  start: number;
  groups: [string, string, string, string, string, string, string, string];
  places: Record<GroupId, Row[]>;
  extra?: Row[];
}

const RAW: RawCountry[] = [
  {
    id: 'eg', nameAr: 'مصر', nameEn: 'Egypt', flag: '🇪🇬',
    currency: ['EGP', 'ج.م', 'الجنيه المصري'],
    start: 15_000_000,
    groups: ['الساحل الشمالي', 'قلب الدلتا', 'القاهرة الكبرى', 'بداية الصعيد', 'وسط الصعيد', 'أقصى الجنوب', 'البحر الأحمر وسيناء', 'قناة السويس'],
    places: {
      /* ترتيب جغرافي حقيقي على مسار اللوحة: الساحل غرب→شرق، الدلتا، القاهرة، نزولًا بالنيل حتى أسوان،
         ثم رجوعًا شمالًا على البحر الأحمر وقناة السويس حتى بورسعيد — خط قبلي وخط بحري مترابطان.
         (داخل كل مجموعة: الأغلى أولًا لأن الخانات مرتبة تنازليًا بالسعر، والاتجاه الجغرافي يتبع المسار) */
      sky: [G('كفر الشيخ', 'governorate'), G('الإسكندرية', 'governorate'), G('مطروح', 'governorate')],
      red: [G('دمياط', 'governorate'), G('الدقهلية', 'governorate'), G('الغربية', 'governorate'), G('المنوفية', 'governorate')],
      orange: [G('القاهرة', 'governorate'), G('القليوبية', 'governorate')],
      teal: [G('بني سويف', 'governorate'), G('الفيوم', 'governorate'), G('الجيزة', 'governorate')],
      green: [G('سوهاج', 'governorate'), G('أسيوط', 'governorate'), G('المنيا', 'governorate')],
      pink: [G('أسوان', 'governorate'), G('الأقصر', 'governorate'), G('قنا', 'governorate')],
      gold: [G('البحر الأحمر', 'governorate'), G('جنوب سيناء', 'governorate')],
      brown: [G('بورسعيد', 'governorate'), G('الإسماعيلية', 'governorate'), G('السويس', 'governorate')],
    },
    /* خارج اللوحة: معلمان ليسا محافظات + محافظات لم تسعها الخانات */
    extra: [L('الأهرامات', 'أشهر معلم في العالم — عجيبة الدنيا الوحيدة الباقية'), L('برج القاهرة', 'أعلى مبنى في مصر — إطلالة على النيل'), G('الشرقية', 'governorate'), G('الوادي الجديد', 'governorate'), G('شمال سيناء', 'governorate')],
  },
  /* ==================== أطوار مصر الإقليمية ==================== */
  {
    id: 'giza', nameAr: 'طور الجيزة', nameEn: 'Giza Mode', flag: '🏜️',
    currency: ['EGP', 'ج.م', 'الجنيه المصري'],
    start: 15_000_000,
    groups: ['الدقي والمهندسين', 'الهرم وفيصل', 'بولاق والعمرانية', 'أكتوبر وزايد', 'جنوب الجيزة', 'الصفاية', 'المعالم', 'إمبابة والوراق'],
    places: {
      sky: [p('الدقي', 'region'), p('المهندسين', 'region'), p('العجوزة', 'region')],
      red: [p('الهرم', 'region'), p('فيصل', 'region'), p('الطالبية', 'region'), p('حدائق الأهرام', 'region')],
      orange: [p('بولاق الدكرور', 'region'), p('العمرانية', 'region')],
      teal: [p('6 أكتوبر', 'city'), p('الشيخ زايد', 'city'), p('حدائق أكتوبر', 'city')],
      green: [p('البدرشين', 'city'), p('العياط', 'city'), p('الصف', 'city')],
      pink: [p('أبو النمرس', 'city'), p('الحوامدية', 'city'), p('منشأة القناطر', 'city')],
      gold: [L('أهرامات الجيزة', 'عجيبة الدنيا الوحيدة الباقية'), L('المتحف المصري الكبير', 'أكبر متحف أثري في العالم')],
      brown: [p('إمبابة', 'region'), p('الوراق', 'region'), p('أوسيم', 'region')],
    },
    extra: [p('كرداسة', 'city'), p('أبو صير', 'city'), p('منيل شيحة', 'city')],
  },
  {
    id: 'cairo', nameAr: 'طور القاهرة', nameEn: 'Cairo Mode', flag: '🌆',
    currency: ['EGP', 'ج.م', 'الجنيه المصري'],
    start: 15_000_000,
    groups: ['الزمالك والوسط', 'شرق القاهرة', 'جنوب القاهرة', 'القاهرة الجديدة', 'شمال القاهرة', 'القاهرة التاريخية', 'المعالم', 'الأطراف'],
    places: {
      sky: [p('الزمالك', 'region'), p('وسط البلد', 'region'), p('مصر الجديدة', 'region')],
      red: [p('مدينة نصر', 'region'), p('المعادي', 'region'), p('عين شمس', 'region'), p('شبرا', 'region')],
      orange: [p('حلوان', 'city'), p('التبين', 'region')],
      teal: [p('التجمع الخامس', 'city'), p('الرحاب', 'city'), p('القطامية', 'region')],
      green: [p('المقطم', 'region'), p('المطرية', 'region'), p('السلام', 'city')],
      pink: [p('الزيتون', 'region'), p('الحسين', 'region'), p('السيدة زينب', 'region')],
      gold: [L('برج القاهرة', 'أعلى مبنى في مصر — إطلالة على النيل'), L('قلعة صلاح الدين', 'قلعة الجبل وحاكمة القاهرة')],
      brown: [p('روض الفرج', 'region'), p('شبرا الخيمة', 'city'), p('المرج', 'region')],
    },
    extra: [p('الشروق', 'city'), p('بدر', 'city'), p('مدينتي', 'city')],
  },
  {
    id: 'alex', nameAr: 'طور إسكندرية', nameEn: 'Alexandria Mode', flag: '⚓',
    currency: ['EGP', 'ج.م', 'الجنيه المصري'],
    start: 15_000_000,
    groups: ['سموحة وكامب شيزار', 'قلب إسكندرية', 'المنتزه والمعمورة', 'العجمي والساحل', 'برج العرب والعامرية', 'الميامي والمندرة', 'المعالم', 'شرق المدينة'],
    places: {
      sky: [p('سموحة', 'region'), p('سيدي جابر', 'region'), p('كامب شيزار', 'region')],
      red: [p('المنشية', 'region'), p('محرم بك', 'region'), p('العطارين', 'region'), p('رملة', 'region')],
      orange: [p('المنتزه', 'region'), p('المعمورة', 'region')],
      teal: [p('العجمي', 'region'), p('البيطاش', 'region'), p('أبو يوسف', 'region')],
      green: [p('برج العرب', 'city'), p('العامرية', 'region'), p('الأنفوشي', 'region')],
      pink: [p('ميامي', 'region'), p('سيدي بشر', 'region'), p('المندرة', 'region')],
      gold: [L('قلعة قايتباي', 'حارسة البحر المتوسط على موضع المنارة القديمة'), L('مكتبة الإسكندرية', 'منارة العلم الجديدة على الكورنيش')],
      brown: [p('العصافرة', 'region'), p('باكوس', 'region'), p('فلمنج', 'region')],
    },
    extra: [p('الهانوفيل', 'region'), p('الدخيلة', 'region'), p('وادي القمر', 'region')],
  },
  {
    id: 'saeed', nameAr: 'طور الصعيد', nameEn: 'Upper Egypt Mode', flag: '🌅',
    currency: ['EGP', 'ج.م', 'الجنيه المصري'],
    start: 15_000_000,
    groups: ['الأقصر وأسوان', 'كبار الصعيد', 'نجع حمادي وقوص', 'إدفو وكوم أمبو', 'طهطا وجرجا', 'إسنا وأرمنت', 'المعالم', 'قفط ودشنا'],
    places: {
      sky: [p('الأقصر', 'city'), p('أسوان', 'city'), p('قنا', 'city')],
      red: [p('سوهاج', 'city'), p('أسيوط', 'city'), p('المنيا', 'city'), p('بني سويف', 'city')],
      orange: [p('نجع حمادي', 'city'), p('قوص', 'city')],
      teal: [p('إدفو', 'city'), p('كوم أمبو', 'city'), p('الأقصر الجديدة', 'city')],
      green: [p('طهطا', 'city'), p('جرجا', 'city'), p('أخميم', 'city')],
      pink: [p('إسنا', 'city'), p('أرمنت', 'city'), p('دراو', 'city')],
      gold: [L('معبد الكرنك', 'أعظم معابد الدنيا'), L('وادي الملوك', 'مقابر ملوك الفراعنة')],
      brown: [p('قفط', 'city'), p('دشنا', 'city'), p('البلينا', 'city')],
    },
    extra: [p('أسوان الجديدة', 'city'), p('سوهاج الجديدة', 'city'), p('الكوثر', 'city')],
  },
  {
    id: 'sa', nameAr: 'السعودية', nameEn: 'Saudi Arabia', flag: '🇸🇦',
    currency: ['SAR', 'ر.س', 'الريال السعودي'],
    start: 5_000_000,
    groups: ['الرياض الكبرى', 'الغربية', 'الساحل الشرقي', 'الشرقية', 'الجنوبية', 'الشمالية', 'المعالم', 'المناطق الداخلية'],
    places: {
      sky: [p('حي السفارات', 'region'), p('كورنيش جدة', 'region'), p('الدرعية', 'city')],
      red: [p('الرياض'), p('جدة'), p('مكة المكرمة', 'governorate'), p('العلا', 'governorate')],
      orange: [p('الظهران', 'city'), p('الأحساء', 'governorate')],
      teal: [p('ينبع'), p('الجبيل'), G('القطيف', 'governorate')],
      green: [G('أبها'), G('تبوك'), G('نجران')],
      pink: [p('الدمام'), p('الطائف'), p('المدينة المنورة', 'governorate')],
      gold: [L('برج المملكة', 'أشهر برج في الرياض — فتحة الملك فهد'), L('الحرم المكي', 'أقدس بقاع الأرض وقلب مكة')],
      brown: [p('بريدة'), p('حائل'), G('جازان')],
    },
    extra: [p('عرعر'), p('سكاكا'), p('الباحة'), p('القصيم'), p('الخفجي')],
  },
  {
    id: 'ae', nameAr: 'الإمارات', nameEn: 'UAE', flag: '🇦🇪',
    currency: ['AED', 'د.إ', 'الدرهم الإماراتي'],
    start: 5_000_000,
    groups: ['نيو دبي', 'المدن الكبرى', 'دبي القديمة', 'الإمارات الشمالية', 'الساحل الشرقي', 'الواحات', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('جزيرة ياس', 'region'), p('نخلة جميرا', 'region'), p('مرسى دبي', 'region')],
      red: [p('أبوظبي', 'governorate'), p('دبي', 'governorate'), p('الشارقة', 'governorate'), p('العين', 'city')],
      orange: [p('ديرة', 'region'), p('بر دبي', 'region')],
      teal: [p('عجمان'), p('أم القيوين'), p('رأس الخيمة')],
      green: [p('الفجيرة'), p('خورفكان'), p('كلباء')],
      pink: [p('الذيد'), p('حتا'), p('ليوا', 'region')],
      gold: [L('برج خليفة', 'أعلى برج في العالم — 828 مترًا'), L('برج العرب', 'فندق سبعة نجوم على شكل شراع')],
      brown: [p('مصفح', 'region'), p('الوثبة', 'region'), p('غياثي')],
    },
    extra: [p('الرويس'), p('دلما'), p('السعديات')],
  },
  {
    id: 'kw', nameAr: 'الكويت', nameEn: 'Kuwait', flag: '🇰🇼',
    currency: ['KWD', 'د.ك', 'الدينار الكويتي'],
    start: 400_000,
    groups: ['السالمية والخليج', 'العاصمة', 'الشرق والمرقاب', 'الجهراء', 'الجنوب الساحلي', 'الضواحي الحديثة', 'المعالم', 'المناطق الشعبية'],
    places: {
      sky: [p('السالمية', 'region'), p('الجابرية', 'region'), p('الخالدية', 'region')],
      red: [p('مدينة الكويت'), p('حولي', 'governorate'), p('الفروانية', 'governorate'), p('الأحمدي', 'governorate')],
      orange: [p('الشرق', 'region'), p('المرقاب', 'region')],
      teal: [p('الجهراء', 'governorate'), p('مبارك الكبير', 'governorate'), p('الفحيحيل', 'region')],
      green: [p('الرقة', 'region'), p('أبو حليفة', 'region'), p('صباح السالم', 'region')],
      pink: [p('الفنطاس', 'region'), p('الرميثية', 'region'), p('بيان', 'region')],
      gold: [L('أبراج الكويت', 'ثلاثة أبراج على ساحل الخليج — رمز الكويت'), L('برج الحمراء', 'أول ناطحة سحاب في الكويت')],
      brown: [p('صباح الناصر', 'region'), p('جليب الشيوخ', 'region'), p('العارضية', 'region')],
    },
    extra: [p('الوفرة'), p('الخيران'), p('الصبية')],
  },
  {
    id: 'qa', nameAr: 'قطر', nameEn: 'Qatar', flag: '🇶🇦',
    currency: ['QAR', 'ر.ق', 'الريال القطري'],
    start: 5_000_000,
    groups: ['لوسيل والدفنة', 'الدوحة الكبرى', 'قلب الدوحة', 'الصناعية والساحل', 'الضواحي', 'الشمال', 'المعالم', 'المناطق التقليدية'],
    places: {
      sky: [p('لوسيل', 'city'), p('الدفنة', 'region'), p('الخليج الغربي', 'region')],
      red: [p('الدوحة'), p('الوكرة'), p('الريان'), p('الخور')],
      orange: [p('السد', 'region'), p('بن محمود', 'region')],
      teal: [p('مسيعيد', 'city'), p('دخان', 'city'), p('الشمال', 'city')],
      green: [p('أم صلال', 'city'), p('الغرافة', 'region'), p('الثمامة', 'region')],
      pink: [p('الزبارة', 'city'), p('رأس لفان', 'city'), p('الذخيرة', 'city')],
      gold: [L('سوق واقف', 'السوق التراثي الأشهر في الدوحة'), L('متحف الفن الإسلامي', 'تحفة معمارية على كورنيش الدوحة')],
      brown: [p('الوكير', 'city'), p('أبو ظلوف', 'region'), p('الكرعانة', 'region')],
    },
    extra: [p('الشحانية'), p('دخان الشمالي'), p('الوكرة القديمة')],
  },
  {
    id: 'bh', nameAr: 'البحرين', nameEn: 'Bahrain', flag: '🇧🇭',
    currency: ['BHD', 'د.ب', 'الدينار البحريني'],
    start: 500_000,
    groups: ['المنامة الحديثة', 'المحافظات', 'المنامة التجارية', 'القرى الساحلية', 'الشمالية', 'الوسطى', 'المعالم', 'القرى القديمة'],
    places: {
      sky: [p('المنامة'), p('السيف', 'region'), p('الجفير', 'region')],
      red: [p('المحرق', 'governorate'), p('الرفاع', 'city'), p('مدينة حمد', 'city'), p('مدينة عيسى', 'city')],
      orange: [p('العدلية', 'region'), p('الزلاق', 'region')],
      teal: [p('سترة', 'city'), p('جدحفص', 'city'), p('سنابس', 'region')],
      green: [p('البديع', 'city'), p('عراد', 'city'), p('الدير', 'region')],
      pink: [p('عالي', 'city'), p('سار', 'city'), p('بوري', 'city')],
      gold: [L('باب البحرين', 'بوابة المنامة القديمة وسوقها'), L('قلعة عراد', 'قلعة برتغالية على ساحل المحرق')],
      brown: [p('كرزكان', 'region'), p('المالكية', 'region'), p('دمستان', 'region')],
    },
    extra: [p('الحد'), p('المنطقة الصناعية'), p('الرفاع الشرقي')],
  },
  {
    id: 'om', nameAr: 'سلطنة عُمان', nameEn: 'Oman', flag: '🇴🇲',
    currency: ['OMR', 'ر.ع', 'الريال العُماني'],
    start: 500_000,
    groups: ['مسقط الحديثة', 'الكبرى', 'قلب مسقط', 'الداخلية', 'الشرقية', 'الباطنة', 'المعالم', 'الولايات البعيدة'],
    places: {
      sky: [p('مسقط'), p('شاطئ القرم', 'region'), p('الخوير', 'region')],
      red: [p('صلالة'), p('صحار'), p('نزوى'), p('صور')],
      orange: [p('روي', 'region'), p('الوطية', 'region')],
      teal: [p('عبري'), p('البريمي'), p('خصب')],
      green: [p('إبراء'), p('بهلاء'), p('الرستاق')],
      pink: [p('بركاء'), p('السيب'), p('العامرات')],
      gold: [L('دار الأوبرا السلطانية', 'أول دار أوبرا في الخليج'), L('قلعة نزوى', 'قلعة دائرية من القرن السابع عشر')],
      brown: [p('ثمريت'), p('محوت'), p('مصيرة')],
    },
    extra: [p('الدقم'), p('هيما'), p('الكامل والوافي')],
  },
  {
    id: 'jo', nameAr: 'الأردن', nameEn: 'Jordan', flag: '🇯🇴',
    currency: ['JOD', 'د.أ', 'الدينار الأردني'],
    start: 2_000_000,
    groups: ['غرب عمّان', 'المدن الكبرى', 'قلب عمّان', 'الوسط', 'الشمال الأخضر', 'الجنوب', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('عبدون', 'region'), p('الدوار السابع', 'region'), p('دابوق', 'region')],
      red: [p('عمّان', 'governorate'), p('إربد', 'governorate'), p('الزرقاء', 'governorate'), p('العقبة', 'governorate')],
      orange: [p('تلاع العلي', 'region'), p('الشميساني', 'region')],
      teal: [p('السلط'), p('مادبا'), p('الكرك')],
      green: [p('جرش'), p('عجلون'), G('الفحيص')],
      pink: [p('معان'), p('الطفيلة'), p('الأزرق')],
      gold: [L('البتراء', 'المدينة الوردية — إحدى عجائب الدنيا السبع'), L('جبل القلعة', 'آثار رومانية تطل على عمّان القديمة')],
      brown: [p('الرصيفة', 'city'), p('سحاب', 'city'), p('الجيزة', 'city')],
    },
    extra: [p('ماحص'), p('الرمثا'), p('وادي موسى')],
  },
  {
    id: 'ps', nameAr: 'فلسطين', nameEn: 'Palestine', flag: '🇵🇸',
    currency: ['JOD', 'د.أ', 'الدينار الأردني'],
    alt: [['ILS', '₪', 'الشيكل الإسرائيلي'], ['USD', '$', 'الدولار الأمريكي']],
    start: 1_000_000,
    groups: ['رام الله والبيرة', 'المدن الكبرى', 'قلب القدس', 'الشمال', 'الأغوار', 'غزة', 'المعالم', 'القرى'],
    places: {
      sky: [p('رام الله'), p('البيرة'), p('بيتونيا')],
      red: [p('القدس'), p('غزة'), p('نابلس'), p('الخليل')],
      orange: [p('البلدة القديمة', 'region'), p('كفر عقب', 'region')],
      teal: [p('جنين'), p('بيت لحم'), p('طولكرم')],
      green: [p('أريحا'), p('قلقيلية'), p('سلفيت')],
      pink: [p('خان يونس'), p('رفح'), p('دير البلح')],
      gold: [L('المسجد الأقصى', 'أولى القبلتين وثالث الحرمين'), L('كنيسة المهد', 'مهد المسيح عليه السلام في بيت لحم')],
      brown: [p('طوباس'), p('حلحول'), p('يعبد')],
    },
    extra: [p('سعير'), p('بيت جالا'), p('عقابا')],
  },
  {
    id: 'lb', nameAr: 'لبنان', nameEn: 'Lebanon', flag: '🇱🇧',
    currency: ['LBP', 'ل.ل', 'الليرة اللبنانية'],
    start: 300_000_000,
    groups: ['بيروت الحديثة', 'المدن الكبرى', 'قلب بيروت', 'البقاع', 'جبل لبنان', 'الجنوب', 'المعالم', 'المناطق الشعبية'],
    places: {
      sky: [p('بيروت', 'governorate'), p('الأشرفية', 'region'), p('الحمرا', 'region')],
      red: [p('طرابلس'), p('صيدا'), p('صور'), p('جونية')],
      orange: [p('فردان', 'region'), p('الروشة', 'region')],
      teal: [p('زحلة'), p('بعلبك'), p('جبيل')],
      green: [p('بيت مري'), p('برمانا'), p('بحمدون')],
      pink: [p('النبطية'), p('بنت جبيل'), p('مرجعيون')],
      gold: [L('مغارة جعيتا', 'أجمل مغارة كارستية في العالم'), L('قصر بيت الدين', 'قصر أميري من القرن التاسع عشر')],
      brown: [p('عكار'), p('حلبا'), p('الهرمل')],
    },
    extra: [p('جونية القديمة'), p('شكا'), p('البترون')],
  },
  {
    id: 'sy', nameAr: 'سوريا', nameEn: 'Syria', flag: '🇸🇾',
    currency: ['SYP', 'ل.س', 'الليرة السورية'],
    start: 50_000_000,
    groups: ['دمشق الحديثة', 'المدن الكبرى', 'أحياء دمشق', 'الساحل', 'الجنوب', 'الشرق', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('دمشق'), p('المزة', 'region'), p('أبو رمانة', 'region')],
      red: [p('حلب'), p('حمص'), p('حماة'), p('اللاذقية')],
      orange: [p('الشعلان', 'region'), p('المهاجرين', 'region')],
      teal: [p('طرطوس'), p('إدلب'), p('درعا')],
      green: [p('السويداء'), p('القنيطرة'), p('القامشلي')],
      pink: [p('دير الزور'), p('الرقة'), p('الحسكة')],
      gold: [L('الجامع الأموي', 'أحد أقدم وأعظم مساجد العالم'), L('قلعة حلب', 'قلعة من أضخم قلاع العالم القديم')],
      brown: [p('دوما', 'city'), p('داريا', 'city'), p('التل', 'city')],
    },
    extra: [p('بانياس'), p('جسر الشغور'), p('معرة النعمان')],
  },
  {
    id: 'iq', nameAr: 'العراق', nameEn: 'Iraq', flag: '🇮🇶',
    currency: ['IQD', 'د.ع', 'الدينار العراقي'],
    start: 30_000_000,
    groups: ['بغداد الحديثة', 'المدن الكبرى', 'أحياء بغداد', 'الوسط والجنوب', 'الشمال', 'الفرات الأوسط', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('بغداد'), p('الكرادة', 'region'), p('المنصور', 'region')],
      red: [p('البصرة'), p('الموصل'), p('أربيل'), p('النجف')],
      orange: [p('الأعظمية', 'region'), p('الجادرية', 'region')],
      teal: [p('كربلاء'), p('السليمانية'), p('كركوك')],
      green: [p('دهوك'), p('الحلة'), p('الديوانية')],
      pink: [p('الناصرية'), p('الرمادي'), p('سامراء')],
      gold: [L('شارع المتنبي', 'شارع الكتب والثقافة في بغداد'), L('بابل', 'حضارة بابل وآثارها الخالدة')],
      brown: [p('الشعلة', 'region'), p('الحسينية', 'region'), p('أبو غريب', 'city')],
    },
    extra: [p('زاخو'), p('كوت'), p('العمارة'), p('الأهوار')],
  },
  {
    id: 'ye', nameAr: 'اليمن', nameEn: 'Yemen', flag: '🇾🇪',
    currency: ['YER', 'ر.ي', 'الريال اليمني'],
    start: 10_000_000,
    groups: ['صنعاء الحديثة', 'المدن الكبرى', 'أحياء صنعاء', 'الساحل الغربي', 'المرتفعات', 'حضرموت', 'المعالم', 'المناطق الشعبية'],
    places: {
      sky: [p('صنعاء'), p('حدة', 'region'), p('الروضة', 'region')],
      red: [p('عدن'), p('تعز'), p('المكلا'), p('إب')],
      orange: [p('التواهي', 'region'), p('كريتر', 'region')],
      teal: [p('الحديدة'), p('مأرب'), p('سيئون')],
      green: [p('ذمار'), p('عمران'), p('حجة')],
      pink: [p('زنجبار'), p('شبام'), p('تريم')],
      gold: [L('صنعاء القديمة', 'مدينة تراث عالمي بمبانيها الطينية'), L('سقطرى', 'جزيرة نادرة التنوع الحيوي')],
      brown: [p('البيضاء', 'city'), p('لحج'), p('الضالع')],
    },
    extra: [p('شبام حضرموت'), p('المخا'), p('رداع')],
  },
  {
    id: 'ma', nameAr: 'المغرب', nameEn: 'Morocco', flag: '🇲🇦',
    currency: ['MAD', 'د.م', 'الدرهم المغربي'],
    start: 2_000_000,
    groups: ['الدار البيضاء والرباط', 'المدن الكبرى', 'المدن الساحلية', 'الشمال', 'الأطلس', 'الجنوب', 'المعالم', 'المناطق الداخلية'],
    places: {
      sky: [p('الدار البيضاء'), p('الرباط'), p('الصخيرات')],
      red: [p('مراكش'), p('طنجة'), p('فاس'), p('أكادير')],
      orange: [p('سلا'), p('المحمدية')],
      teal: [p('مكناس'), p('تطوان'), p('وجدة')],
      green: [p('القنيطرة'), p('الجديدة'), p('بني ملال')],
      pink: [p('أصيلة'), p('شفشاون'), p('الصويرة')],
      gold: [L('جامع الحسن الثاني', 'أعلى مئذنة في العالم — الدار البيضاء'), L('جامع الفنا', 'قلب مراكش النابض وساحتها الأسطورية')],
      brown: [p('خريبكة'), p('سيدي قاسم'), p('تازة')],
    },
    extra: [p('العيون'), p('الداخلة'), p('ورزازات')],
  },
  {
    id: 'dz', nameAr: 'الجزائر', nameEn: 'Algeria', flag: '🇩🇿',
    currency: ['DZD', 'د.ج', 'الدينار الجزائري'],
    start: 30_000_000,
    groups: ['الجزائر العاصمة', 'المدن الكبرى', 'أحياء العاصمة', 'الغرب', 'الشرق', 'الصحراء', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('الجزائر العاصمة'), p('حيدرة', 'region'), p('باب الزوار', 'region')],
      red: [p('وهران'), p('قسنطينة'), p('عنابة'), p('سطيف')],
      orange: [p('القبة', 'region'), p('بئر مراد رايس', 'region')],
      teal: [p('تلمسان'), p('بجاية'), p('تيزي وزو')],
      green: [p('ورقلة'), p('بسكرة'), p('غرداية')],
      pink: [p('تيارت'), p('مستغانم'), p('سيدي بلعباس')],
      gold: [L('جامع الجزائر', 'أكبر مسجد في أفريقيا — الجزائر العاصمة'), L('مقام الشهيد', 'نصب تذكاري يطل على خليج الجزائر')],
      brown: [p('البليدة'), p('الشلف'), p('معسكر')],
    },
    extra: [p('تقرت'), p('الوادي'), p('عنابة القديمة')],
  },
  {
    id: 'tn', nameAr: 'تونس', nameEn: 'Tunisia', flag: '🇹🇳',
    currency: ['TND', 'د.ت', 'الدينار التونسي'],
    start: 2_000_000,
    groups: ['قرطاج والمرسى', 'المدن الكبرى', 'ضفاف البحيرة', 'الساحل', 'الوطن القبلي', 'الوسط', 'المعالم', 'المناطق الداخلية'],
    places: {
      sky: [p('تونس'), p('قرطاج'), p('المرسى')],
      red: [p('صفاقس'), p('سوسة'), p('القيروان'), p('بنزرت')],
      orange: [p('المنار', 'region'), p('البحيرة', 'region')],
      teal: [p('قابس'), p('المنستير'), p('الحمامات')],
      green: [p('نابل'), p('جربة'), p('زغوان')],
      pink: [p('قفصة'), p('سليانة'), p('باجة')],
      gold: [L('جامع الزيتونة', 'أقدم وأشهر جامع في تونس'), L('مسرح قرطاج', 'مسرح روماني على البحر')],
      brown: [p('مدنين'), p('توزر'), p('جندوبة')],
    },
    extra: [p('سيدي بوزيد'), p('القصرين'), p('الكاف')],
  },
  {
    id: 'ly', nameAr: 'ليبيا', nameEn: 'Libya', flag: '🇱🇾',
    currency: ['LYD', 'د.ل', 'الدينار الليبي'],
    start: 2_000_000,
    groups: ['طرابلس الحديثة', 'المدن الكبرى', 'قلب طرابلس', 'الساحل الشرقي', 'الجبل الغربي', 'الجنوب', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('طرابلس'), p('حي الأندلس', 'region'), p('جنزور', 'region')],
      red: [p('بنغازي'), p('مصراتة'), p('سبها'), p('البيضاء')],
      orange: [p('المدينة القديمة', 'region'), p('تاجوراء', 'region')],
      teal: [p('درنة'), p('الزاوية'), p('طبرق')],
      green: [p('غريان'), p('سرت'), p('الخمس')],
      pink: [p('زليتن'), p('أجدابيا'), p('جالو')],
      gold: [L('قوس ماركوس أوريليوس', 'قوس روماني شهير في قلب طرابلس'), L('سرايا الحمراء', 'متحف ليبيا الوطني في طرابلس')],
      brown: [p('صبراتة'), p('شحات'), p('لبدة')],
    },
    extra: [p('مرزق'), p('الكفرة'), p('أوباري'), p('بنغازي القديمة')],
  },
  {
    id: 'sd', nameAr: 'السودان', nameEn: 'Sudan', flag: '🇸🇩',
    currency: ['SDG', 'ج.س', 'الجنيه السوداني'],
    start: 20_000_000,
    groups: ['الخرطوم الحديثة', 'المدن الكبرى', 'الخرطوم القديمة', 'وسط البلاد', 'الشرق', 'دارفور', 'المعالم', 'الضواحي'],
    places: {
      sky: [p('الخرطوم'), p('الطائف', 'region'), p('الرياض', 'region')],
      red: [p('أم درمان'), p('بورتسودان'), p('كسلا'), p('ود مدني')],
      orange: [p('الخرطوم بحري'), p('شرق النيل')],
      teal: [p('الأبيض'), p('القضارف'), p('دنقلا')],
      green: [p('عطبرة'), p('شندي'), p('سنار')],
      pink: [p('الفاشر'), p('نيالا'), p('الجنينة')],
      gold: [L('ملتقى النيلين', 'التقاء النيل الأزرق والأبيض عند الخرطوم'), L('متحف السودان القومي', 'آثار نوبية على ضفاف النيل')],
      brown: [p('الحصاحيصا'), p('كوستي'), p('الدويم')],
    },
    extra: [p('مدني القديمة'), p('سواكن'), p('كادوقلي')],
  },
  {
    id: 'mr', nameAr: 'موريتانيا', nameEn: 'Mauritania', flag: '🇲🇷',
    currency: ['MRU', 'أ.م', 'الأوقية الموريتانية'],
    start: 4_000_000,
    groups: ['نواكشوط الحديثة', 'المدن الكبرى', 'أحياء نواكشوط', 'الشمال الصحراوي', 'الجنوب الزراعي', 'الشرق', 'المعالم', 'المناطق الشعبية'],
    places: {
      sky: [p('نواكشوط'), p('تفرغ زينة', 'region'), p('لكصر', 'region')],
      red: [p('نواذيبو'), p('أطار'), p('كيهيدي'), p('روصو')],
      orange: [p('السبخة', 'region'), p('دار النعيم', 'region')],
      teal: [p('تجكجة'), p('ألاك'), p('زويرات')],
      green: [p('سيلبابي'), p('كيفة'), p('عيون العتروس')],
      pink: [p('بوتلميت'), p('مقطع لحجار'), p('بابابي')],
      gold: [L('المسجد العتيق', 'أقدم مساجد نواكشوط'), L('ميناء الصداقة', 'المرفأ الرئيسي على المحيط')],
      brown: [p('شنقيط'), p('وادان'), p('تيشيت')],
    },
    extra: [p('النعمة'), p('بومديد'), p('ألاك القديمة')],
  },
  {
    id: 'so', nameAr: 'الصومال', nameEn: 'Somalia', flag: '🇸🇴',
    currency: ['SOS', 'ش.ص', 'الشلن الصومالي'],
    start: 5_000_000,
    groups: ['مقديشو الحديثة', 'المدن الكبرى', 'أحياء مقديشو', 'الشمال', 'الوسط', 'الجنوب', 'المعالم', 'المناطق الشعبية'],
    places: {
      sky: [p('مقديشو'), p('شبيلي', 'region'), p('بونطيري', 'region')],
      red: [p('هرجيسا'), p('بوصاصو'), p('كيسمايو'), p('جالكعيو')],
      orange: [p('همر وين', 'region'), p('وابري', 'region')],
      teal: [p('بيدوا'), p('بربرة'), p('بلد وين')],
      green: [p('جوهر'), p('مركا'), p('بلدوين')],
      pink: [p('جروي'), p('غاروي'), p('لاس عانود')],
      gold: [L('سوق باكارا', 'أشهر أسواق مقديشو'), L('جامع الأربع ركعات', 'مسجد تاريخي في مقديشو')],
      brown: [p('أفغوي'), p('بورما'), p('عيرجابو')],
    },
    extra: [p('بوصاصو القديمة'), p('بلحاج'), p('جلب')],
  },
  {
    id: 'dj', nameAr: 'جيبوتي', nameEn: 'Djibouti', flag: '🇩🇯',
    currency: ['DJF', 'ف.ج', 'الفرنك الجيبوتي'],
    start: 3_000_000,
    groups: ['جيبوتي الحديثة', 'المدن الكبرى', 'المرفأ والمنطقة الحرة', 'الشمال', 'الساحل', 'البحيرات', 'المعالم', 'الأحياء الشعبية'],
    places: {
      sky: [p('مدينة جيبوتي'), p('هراموس', 'region'), p('بلبلة', 'region')],
      red: [p('علي صبيح'), p('تاجورة'), p('أوبوك'), p('دخيل')],
      orange: [p('المرفأ', 'region'), p('المنطقة الحرة', 'region')],
      teal: [p('أرتا'), p('رنده'), p('علي عدي')],
      green: [p('يوبوكي'), p('خور أنغار'), p('سيبيه')],
      pink: [p('موسى علي'), p('بحيرة أبيع'), p('بحيرة عسل')],
      gold: [L('جزيرة ماشا', 'جزيرة مرجانية قبالة الساحل'), L('جبل جودا', 'أعلى قمة في جيبوتي')],
      brown: [p('أرحبا', 'region'), p('بولاوس', 'region'), p('غابودي', 'region')],
    },
    extra: [p('دوراليه'), p('بالهو'), p('لويادا')],
  },
  {
    id: 'km', nameAr: 'جزر القمر', nameEn: 'Comoros', flag: '🇰🇲',
    currency: ['KMF', 'ف.ق', 'الفرنك القمري'],
    start: 2_000_000,
    groups: ['موروني الكبرى', 'الجزر الثلاث', 'أحياء موروني', 'أنزواني', 'موهيلي', 'مايوت', 'المعالم', 'القرى الساحلية'],
    places: {
      sky: [p('موروني'), p('موتسامودو'), p('فومبوني')],
      red: [p('دوموني'), p('تسيمبيهو'), p('ميتساميولي'), p('مبيني')],
      orange: [p('إيكوني', 'region'), p('وفاني', 'region')],
      teal: [p('سيمة'), p('مويا'), p('أواني')],
      green: [p('دزياني'), p('ديمبيني'), p('أدجير')],
      pink: [p('باراكاني'), p('أوسيفو'), p('بامبايو')],
      gold: [L('المسجد القديم', 'مسجد تاريخي في موروني'), L('شاطئ ميتساميولي', 'أشهر شواطئ جزر القمر')],
      brown: [p('أندرو'), p('غالاوا'), p('كواني')],
    },
    extra: [p('هاتسايا'), p('دوموني القديمة'), p('شواني')],
  },
];

/* ------------------------------ build ------------------------------ */
const baseProps = TILES.filter((t) => t.kind === 'prop');

/** الخانات مرتبة داخل كل مجموعة تنازليًا بالسعر الأصلي */
const groupSlots: Record<GroupId, { tile: number; frac: number }[]> = GROUP_ORDER.reduce((acc, g) => {
  acc[g] = baseProps
    .filter((t) => t.group === g)
    .sort((a, b) => b.price - a.price)
    .map((t) => ({ tile: t.i, frac: t.price / BASE_START }));
  return acc;
}, {} as Record<GroupId, { tile: number; frac: number }[]>);

function buildCountry(raw: RawCountry): Country {
  const economy = { startingBalance: raw.start, salary: nice(raw.start * 0.2), step: moneyStep(raw.start) };
  const groupNames = GROUP_ORDER.reduce((acc, g, i) => { acc[g] = raw.groups[i]; return acc; }, {} as Record<GroupId, string>);

  const places: CountryPlace[] = [];
  const board = TILES.map((t) => ({ ...t }));

  for (const g of GROUP_ORDER) {
    const rows = raw.places[g];
    groupSlots[g].forEach((slot, k) => {
      const row = rows[k];
      if (!row) return;
      const [nameAr, type, note] = row;
      const price = nice(raw.start * slot.frac);
      const unit = Math.max(1, economy.step / 10);
      const rent = Math.max(unit, Math.round((price * 0.12) / unit) * unit);
      places.push({ id: placeId(raw.id, g, k), nameAr, type, group: g, note, tile: slot.tile });
      board[slot.tile] = {
        ...board[slot.tile],
        name: nameAr,
        group: g,
        price,
        rent,
        tag: note ?? PLACE_TYPE_AR[type],
        desc: note ?? `${PLACE_TYPE_AR[type]} في ${raw.nameAr} — ${groupNames[g]}`,
      };
    });
  }

  const extra: CountryPlace[] = (raw.extra ?? []).map((row, k) => ({
    id: `${raw.id}.extra.${k}`, nameAr: row[0], type: row[1], group: 'sky', note: row[2],
  }));

  return {
    id: raw.id,
    nameAr: raw.nameAr,
    nameEn: raw.nameEn,
    flag: raw.flag,
    currency: { code: raw.currency[0], symbol: raw.currency[1], nameAr: raw.currency[2] },
    altCurrencies: (raw.alt ?? []).map(([code, symbol, nameAr]) => ({ code, symbol, nameAr })),
    economy,
    groupNames,
    adminUnit: adminUnitOf(raw.id),
    places,
    extra,
    board,
  };
}

/** مصر (الطور الأساسي) + أطوار الأقاليم الأربعة — باقي الدول جاهزة في RAW وتتفعّل بإضافة معرّفها هنا */
export const ENABLED_COUNTRY_IDS: string[] = ['eg', 'giza', 'cairo', 'alex', 'saeed'];
export const COUNTRIES: Country[] = RAW.filter((r) => ENABLED_COUNTRY_IDS.includes(r.id)).map(buildCountry);
export const DEFAULT_COUNTRY_ID = 'eg';

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));
export const countryOf = (id?: string | null): Country => byId.get(id ?? '') ?? byId.get(DEFAULT_COUNTRY_ID)!;
export const hasCountry = (id?: string | null): boolean => !!id && byId.has(id);

/** نوع المكان (محافظة/مدينة/منطقة/معلم) على اللوحة — للتعليق الصوتي العام */
export function placeTypeAt(countryId: string, tile: number): PlaceType | null {
  const c = byId.get(countryId);
  const p = c?.places.find((x) => x.tile === tile);
  return p ? p.type : null;
}

/** بحث بالاسم العربي أو الإنجليزي أو رمز العملة */
export function searchCountries(q: string): Country[] {
  const s = q.trim().toLowerCase();
  if (!s) return COUNTRIES;
  return COUNTRIES.filter((c) =>
    c.nameAr.includes(q.trim()) ||
    c.nameEn.toLowerCase().includes(s) ||
    c.currency.code.toLowerCase().includes(s) ||
    c.currency.nameAr.includes(q.trim()),
  );
}

/** ترتيب أبجدي عربي */
export const alphabetical = (list: Country[]): Country[] =>
  [...list].sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));

/** فحص سلامة البيانات — يُستخدم في الاختبارات */
export function validateCountries(): string[] {
  const errs: string[] = [];
  if (COUNTRIES.length !== ENABLED_COUNTRY_IDS.length) errs.push(`عدد الدول ${COUNTRIES.length} بدل ${ENABLED_COUNTRY_IDS.length}`);
  const ids = new Set<string>();
  for (const c of COUNTRIES) {
    if (ids.has(c.id)) errs.push(`معرف دولة مكرر: ${c.id}`);
    ids.add(c.id);
    if (c.places.length !== BOARD_PROPERTIES) errs.push(`${c.id}: ${c.places.length} عقار بدل ${BOARD_PROPERTIES}`);
    const seen = new Set<string>();
    for (const pl of c.places) {
      if (seen.has(pl.nameAr)) errs.push(`${c.id}: اسم مكرر «${pl.nameAr}»`);
      seen.add(pl.nameAr);
      if (!pl.nameAr.trim()) errs.push(`${c.id}: اسم فارغ`);
    }
    const propTiles = c.board.filter((t) => t.kind === 'prop');
    if (propTiles.some((t) => !t.name || !t.price)) errs.push(`${c.id}: عقار بدون اسم أو سعر`);
    const pids = new Set(propTiles.map((t) => `${c.id}:${t.i}`));
    if (pids.size !== propTiles.length) errs.push(`${c.id}: معرفات عقارات مكررة`);
    for (const g of GROUP_ORDER) {
      const n = propTiles.filter((t) => t.group === g).length;
      if (n !== GROUP_SLOTS[g]) errs.push(`${c.id}: مجموعة ${g} بها ${n} بدل ${GROUP_SLOTS[g]}`);
    }
    if (propTiles.some((t) => !(t.price > 0) || !(t.rent > 0))) errs.push(`${c.id}: سعر أو إيجار غير صالح`);
    const sorted = [...propTiles].sort((a, b) => b.price - a.price);
    if (sorted[0].price <= sorted[sorted.length - 1].price) errs.push(`${c.id}: تدرّج أسعار غير منطقي`);
    if (!c.currency.code || !c.currency.symbol) errs.push(`${c.id}: عملة ناقصة`);
  }
  return errs;
}
