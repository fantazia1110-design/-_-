export type CharId = 'youssef' | 'layla' | 'karim' | 'mona';
export type Mood = 'idle' | 'cheer' | 'sad' | 'wow' | 'win' | 'lose';

export interface CharDef {
  id: CharId;
  name: string;
  en: string;
  color: string;
  dark: string;
  light: string;
  bio: string;
}

export const CHARS: CharDef[] = [
  { id: 'youssef', name: 'يوسف', en: 'Youssef', color: '#F5B700', dark: '#B07A00', light: '#FFF1B8', bio: 'مستثمر شاطر وبيحب الأهرامات' },
  { id: 'layla', name: 'ليلى', en: 'Layla', color: '#22B455', dark: '#13803A', light: '#C9F4D6', bio: 'هادية وذكية وعينها على المعادي' },
  { id: 'karim', name: 'كريم', en: 'Karim', color: '#EF3E4A', dark: '#B31E2A', light: '#FFD0D4', bio: 'جريء وبيحب المخاطرة والمزادات' },
  { id: 'mona', name: 'منى', en: 'Mona', color: '#3B82F6', dark: '#1D4FB8', light: '#CFE2FF', bio: 'حاسبة كل قرش وبتبني بسرعة' },
];
export const charOf = (id: CharId) => CHARS.find((c) => c.id === id)!;

/* ---------------- board ---------------- */
export const N = 34;
export type TileKind = 'start' | 'prop' | 'chance' | 'stamp' | 'mixed' | 'disaster' | 'jail' | 'monorail' | 'club';
export type GroupId = 'sky' | 'red' | 'orange' | 'teal' | 'green' | 'pink' | 'gold' | 'brown';

export const GROUPS: Record<GroupId, { name: string; color: string; dark: string }> = {
  sky: { name: 'النيل والزمالك', color: '#38A8F0', dark: '#1673B5' },
  red: { name: 'القاهرة الجديدة', color: '#EF4B5B', dark: '#B52235' },
  orange: { name: 'قلب الجيزة', color: '#FF9A2E', dark: '#C46A06' },
  teal: { name: 'المدن الغربية', color: '#18B5A5', dark: '#0B8074' },
  green: { name: 'المعادي الخضراء', color: '#3DBE5C', dark: '#238A3C' },
  pink: { name: 'شرق القاهرة', color: '#F06AA6', dark: '#BC3A78' },
  gold: { name: 'هضبة الأهرامات', color: '#F2B90F', dark: '#B58300' },
  brown: { name: 'القاهرة التاريخية', color: '#A9733F', dark: '#76491F' },
};

export interface Tile {
  i: number;
  kind: TileKind;
  name: string;
  col: number;
  row: number;
  side: 'top' | 'bottom' | 'left' | 'right' | 'corner';
  price: number;
  rent: number;
  group?: GroupId;
  tag?: string;
  desc?: string;
}

function pos(i: number): Pick<Tile, 'col' | 'row' | 'side'> {
  if (i === 0) return { col: 0, row: 7, side: 'corner' };
  if (i <= 9) return { col: i, row: 7, side: 'bottom' };
  if (i === 10) return { col: 10, row: 7, side: 'corner' };
  if (i <= 16) return { col: 10, row: 7 - (i - 10), side: 'right' };
  if (i === 17) return { col: 10, row: 0, side: 'corner' };
  if (i <= 26) return { col: 10 - (i - 17), row: 0, side: 'top' };
  if (i === 27) return { col: 0, row: 0, side: 'corner' };
  return { col: 0, row: i - 27, side: 'left' };
}

type Raw = [TileKind, string, number?, GroupId?, string?, string?];
const M = 1_000_000;
const RAW: Raw[] = [
  ['start', 'البداية'],
  ['prop', 'الزمالك', 9.5 * M, 'sky', 'القاهرة النيلية الفاخرة', 'جزيرة هادية على النيل وبرج القاهرة قدامك.'],
  ['prop', 'جاردن سيتي', 10.5 * M, 'sky', 'فيلات الزمن الجميل', 'شوارع متعرجة وفيلات قديمة وأشجار عملاقة.'],
  ['stamp', 'ختم النسر'],
  ['prop', 'العجوزة', 12 * M, 'sky', 'كورنيش النيل', 'كباري وكورنيش ومراكب فلوكة على طول النيل.'],
  ['chance', 'إشعار'],
  ['prop', 'التجمع الخامس', 6.8 * M, 'red', 'القاهرة الجديدة', 'فيلات عصرية وشوارع واسعة وجامعات.'],
  ['prop', 'العاصمة الإدارية', 7.2 * M, 'red', 'مدينة المستقبل', 'الأبراج الأعلى في أفريقيا والحي الحكومي.'],
  ['prop', 'مدينتي', 7.8 * M, 'red', 'كمبوند متكامل', 'بوابات ضخمة وخدمات ومساحات خضراء.'],
  ['prop', 'الرحاب', 8.4 * M, 'red', 'حياة هادية', 'بحيرات وحدائق وحياة أسرية.'],
  ['club', 'النادي'],
  ['prop', 'المهندسين', 5.6 * M, 'orange', 'قلب الجيزة النابض', 'أبراج ومحلات ومطاعم لا تنام.'],
  ['prop', 'الدقي', 6 * M, 'orange', 'جامعة وحدايق', 'شوارع حيوية وقباب الجامعة الشهيرة.'],
  ['mixed', 'إشعار أو ختم النسر'],
  ['prop', 'نيو جيزة', 2.2 * M, 'teal', 'على حدود الأهرامات', 'فيلات حديثة بإطلالة على الأهرامات.'],
  ['prop', 'الشيخ زايد', 2.5 * M, 'teal', 'المول الأكبر', 'مولات ونوادي وحدائق مفتوحة.'],
  ['prop', '6 أكتوبر', 2.8 * M, 'teal', 'مدينة الترفيه', 'مدينة ملاهي ومصانع ومناطق صناعية.'],
  ['monorail', 'المترو'],
  ['prop', 'المعادي', 3.2 * M, 'green', 'ضواحي الخضرة', 'فيلات هادية وشوارع مليانة شجر.'],
  ['prop', 'زهراء المعادي', 3.4 * M, 'green', 'عمارات ونادي', 'عمارات حديثة وسط الخضرة.'],
  ['disaster', 'كارثة الدائري'],
  ['prop', 'حدائق المعادي', 3.7 * M, 'green', 'جنة خضراء', 'نافورات وحدائق ومساحات للأطفال.'],
  ['chance', 'إشعار'],
  ['prop', 'مصر الجديدة', 4.2 * M, 'pink', 'قصور هليوبوليس', 'قصور تاريخية وقباب وطراز معماري نادر.'],
  ['stamp', 'ختم النسر'],
  ['prop', 'النزهة', 4.5 * M, 'pink', 'نزهة وهدوء', 'حدائق وبحيرة وبالونات في السما.'],
  ['prop', 'مدينة نصر', 4.9 * M, 'pink', 'ملعب وأسواق', 'استاد كبير وأحياء حيوية.'],
  ['jail', 'السجن'],
  ['prop', 'الهرم', 6.5 * M, 'gold', 'عجائب الدنيا', 'أشهر معلم في العالم تحت إيدك.'],
  ['prop', 'فيصل', 6 * M, 'gold', 'شعبي وحيوي', 'عمارات وأسواق وزحمة حلوة.'],
  ['mixed', 'إشعار وختم النسر'],
  ['prop', 'حلمية الزيتون', 1 * M, 'brown', 'مآذن وزيتون', 'مساجد قديمة وأشجار زيتون.'],
  ['prop', 'عين شمس', 1.1 * M, 'brown', 'مسلة الشمس', 'مسلة قديمة من عصر الفراعنة.'],
  ['prop', 'المطرية', 1.3 * M, 'brown', 'شجرة العذراء', 'الشجرة الشهيرة وبساطة الحي.'],
];

export const TILES: Tile[] = RAW.map((r, i) => {
  const price = r[2] ?? 0;
  return {
    i,
    kind: r[0],
    name: r[1],
    group: r[3],
    tag: r[4],
    desc: r[5],
    price,
    rent: price ? Math.round(price * 0.12) : 0,
    ...pos(i),
  };
});

export const SALARY = 1_500_000;
/** مضاعفات الإيجار للمستويات الست: أرض / بيت / عمارة / برج / فندق / مشروع */
export const RENT_MULT = [1, 4, 10, 22, 36, 55];
export const LEVEL_NAMES = ['أرض فاضية', 'بيت', 'عمارة', 'برج', 'فندق', 'مشروع'];
export const MAX_LEVEL = RENT_MULT.length - 1;
/** تكلفة كل مستوى = 50% من سعر العقار */
export const buildCost = (t: Tile) => Math.round(t.price * 0.5);
/** رسوم الخروج من السجن (بالمليون الأساسي 15 = 4% من رصيد البداية) */
export const JAIL_FEE = 600_000;
export const JAIL_MAX_TRIES = 3;
export const groupTiles = (g: GroupId) => TILES.filter((t) => t.group === g);

/* ---------------- money format ---------------- */
const trim = (x: number) => parseFloat(x.toFixed(2)).toString();
export function fmt(n: number): string {
  const a = Math.abs(Math.round(n));
  let s: string;
  if (a >= 1_000_000) s = `${trim(a / 1_000_000)} مليون`;
  else if (a >= 1000) s = `${trim(a / 1000)} ألف`;
  else s = `${a}`;
  return n < 0 ? `-${s}` : s;
}
export const fmtNum = (n: number) => Math.round(n).toLocaleString('en-US');
/** مختصر جدًا للأماكن الضيقة: 24.11م · 980أ · 750 */
export function fmtShort(n: number): string {
  const a = Math.abs(Math.round(n));
  if (a >= 1_000_000) return `${n < 0 ? '-' : ''}${trim(a / 1_000_000)}م`;
  if (a >= 1000) return `${n < 0 ? '-' : ''}${trim(a / 1000)}أ`;
  return `${n < 0 ? '-' : ''}${a}`;
}

/* ---------------- cards ---------------- */
export type CardFx =
  | { t: 'gain'; v: number }
  | { t: 'pay'; v: number }
  | { t: 'move'; v: number }
  | { t: 'goto'; v: number }
  | { t: 'collectAll'; v: number }
  | { t: 'payAll'; v: number }
  | { t: 'skip' }
  | { t: 'jail' }
  | { t: 'jailfree' }
  | { t: 'propTax'; v: number };

export interface CardDef { id: string; deck: 'chance' | 'stamp'; title: string; text: string; icon: string; fx: CardFx }

export const CARDS: CardDef[] = [
  { id: 'c1', deck: 'chance', icon: '💸', title: 'تحويل بنكي', text: 'وصلك إشعار تحويل من عميل قديم: 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 'c2', deck: 'chance', icon: '📈', title: 'أسهمك طلعت!', text: 'اشتريت أسهم صح في الوقت الصح: +1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 'c3', deck: 'chance', icon: '💡', title: 'فاتورة الكهرباء', text: 'الفاتورة جت نار الشهر ده: ادفع 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c4', deck: 'chance', icon: '📸', title: 'رادار الدائري', text: 'غرامة سرعة على الدائري: ادفع 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c5', deck: 'chance', icon: '⏪', title: 'رجّع 3 خطوات', text: 'سكتك اتغيّرت! ارجع 3 خانات لورا.', fx: { t: 'move', v: -3 } },
  { id: 'c6', deck: 'chance', icon: '🚀', title: 'اتقدّم 4 خطوات', text: 'مواصلة سريعة: اتقدم 4 خانات.', fx: { t: 'move', v: 4 } },
  { id: 'c7', deck: 'chance', icon: '🏁', title: 'ارجع البداية', text: 'روح للبداية واقبض مرتبك.', fx: { t: 'goto', v: 0 } },
  { id: 'c8', deck: 'chance', icon: '🎂', title: 'عيد ميلادك', text: 'كل لاعب يديك 300 ألف هدية!', fx: { t: 'collectAll', v: 300_000 } },
  { id: 'c9', deck: 'chance', icon: '🍰', title: 'عزومة الشلة', text: 'عزمت الشلة كلها: ادفع 200 ألف لكل لاعب.', fx: { t: 'payAll', v: 200_000 } },
  { id: 'c10', deck: 'chance', icon: '🚔', title: 'اذهب إلى السجن حالًا', text: 'وقفوك في كمين وودّوك السجن: ادخل السجن على طول (من غير ما تقبض المرتب).', fx: { t: 'jail' } },
  { id: 's1', deck: 'stamp', icon: '🦅', title: 'رد ضرايب', text: 'ختم النسر: استرديت ضرايب 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's2', deck: 'stamp', icon: '📜', title: 'رسوم ترخيص', text: 'ختم النسر: رسوم تسجيل 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 's3', deck: 'stamp', icon: '🏅', title: 'مكافأة حكومية', text: 'ختم النسر: مكافأة استثمار 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's4', deck: 'stamp', icon: '🏛️', title: 'ضريبة عقارية', text: 'ادفع 150 ألف عن كل عقار تملكه.', fx: { t: 'propTax', v: 150_000 } },
  { id: 's5', deck: 'stamp', icon: '🛡️', title: 'تعويض تأمين', text: 'شركة التأمين دفعتلك 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's6', deck: 'stamp', icon: '🚇', title: 'تذكرة مترو', text: 'اركب المترو: روح لمحطة المترو.', fx: { t: 'goto', v: 17 } },
  { id: 's7', deck: 'stamp', icon: '🏊', title: 'عضوية النادي', text: 'اتفضل عالنادي: روح لخانة النادي.', fx: { t: 'goto', v: 27 } },
  { id: 's9', deck: 'stamp', icon: '🗝️', title: 'كارت خروج من السجن', text: 'ختم النسر: احتفظ بالكارت واستعمله تخرج من السجن ببلاش.', fx: { t: 'jailfree' } },
  { id: 's8', deck: 'stamp', icon: '🤝', title: 'مناقصة ناجحة', text: 'كل لاعب يدفعلك 250 ألف.', fx: { t: 'collectAll', v: 250_000 } },
  /* ==== أحداث الحياة اليومية: مصاريف (1-3% من رأس المال) ==== */
  { id: 'c11', deck: 'chance', icon: '🚗', title: 'كسرت عربيتك', text: 'العفشة بايظة: تصليح 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c12', deck: 'chance', icon: '👶', title: 'مراتك ولدت', text: 'مبروك البيبي! مصاريف الولادة والسبوع: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c13', deck: 'chance', icon: '🏋️', title: 'اشتراك الجيم', text: 'قررت تاخد جسمك بجد: اشتراك سنة 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c14', deck: 'chance', icon: '💒', title: 'فرح صاحبك', text: 'لازم تتفضل وتجامل: هدية الفرح 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c15', deck: 'chance', icon: '🦷', title: 'كشف أسنان', text: 'ضرسك وجعك في نص الليل: كشف وحشو 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c16', deck: 'chance', icon: '📱', title: 'موبايلك وقع', text: 'الشاشة اتكسرت: شاشة جديدة 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c17', deck: 'chance', icon: '📚', title: 'دروس ابنك', text: 'مستر عربي ورياضيات وإنجليزي: مصاريف الدروس 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c18', deck: 'chance', icon: '🚿', title: 'السخان خرب', text: 'في عز الشتا: سخان جديد وتركيب 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c19', deck: 'chance', icon: '🔧', title: 'السباكة بايظة', text: 'المواسير فجرت والبيت اتغرق: سباك وخامات 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c20', deck: 'chance', icon: '❄️', title: 'التكييف خرب', text: 'في عز الحر: فني تكييف وفريون 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  /* ==== أحداث الحياة اليومية: مكاسب (نص مرتب أو أقل) ==== */
  { id: 'c21', deck: 'chance', icon: '💼', title: 'علاوة في الشغل', text: 'المدير قدّر مجهودك: علاوة 750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c22', deck: 'chance', icon: '🛋️', title: 'بعت حاجة قديمة', text: 'الكنبة القديمة اتباعت على أوليكس: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c23', deck: 'chance', icon: '💰', title: 'دين قديم رجع', text: 'صاحبك رجعلك فلوسك بعد طول نسيان: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c24', deck: 'chance', icon: '🧧', title: 'عيدية العيلة', text: 'العيدية جمعت من خالك وعمك وجدو: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c25', deck: 'chance', icon: '🎯', title: 'كسبت مسابقة', text: 'جاوبت على كل الأسئلة: جايزة 450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c26', deck: 'chance', icon: '🛒', title: 'كاش باك', text: 'المحفظة رجعتلك نسبة من مشترياتك: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c27', deck: 'chance', icon: '🌾', title: 'نصيبك من الأرض', text: 'جه موسم الأرض في البلد: نصيبك 750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c28', deck: 'chance', icon: '💻', title: 'شغلانة فري لانس', text: 'خلصت مشروع على جنب: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 'c29', deck: 'chance', icon: '🃏', title: 'كسبت في الكوتشينة', text: 'سهرة كوتشينة مع العيلة وانت صاحب الحظ: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c30', deck: 'chance', icon: '🤝', title: 'عمولة وساطة', text: 'جمعت بين بائع ومشتري وخدت عمولتك: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
];

/* ==================== كروت المفاجآت الأسطورية (19 كارت) ====================
   القيم كلها نسب موثقة على أساس من اقتصاد اللعبة الفعلي (ممنوع مبالغ مخترعة):
   · % من كاش اللاعب وقت التنفيذ (أساس: كارثة الدائري 6%)
   · % من رأس المال الابتدائي (أساس: كفالة السجن 600k = 4%، بونص البداية 300k = 2%، الضريبة العقارية 150k = 1%)
   · وحدة المرتب = 10% من رأس المال (أساس: كروت المكاسب الموجودة 1.6M ≈ مرتب)
   · المدد = جولة واحدة (أساس: مدة السجن) */
export type LegendGroup = 'wealth' | 'attack' | 'estate' | 'shield' | 'chaos';
export type LegendFx =
  | { t: 'richTax'; pct: number }        // انقلاب الثروة: % من كاش أغنى منافس (أساس نسبة الإيجار 12%)
  | { t: 'bankBonus'; salaryMult: number } // خزنة البنك: مكافأة = مرتب × المعامل
  | { t: 'marketCrash'; pct: number }    // انهيار السوق: الكل يخسر % من كاشه للبنك (كارت فقط، مش حدث عشوائي)
  | { t: 'swapCash' }                    // الملك الجديد: تبادل الكاش مع منافس مختار (ملخص قبل التنفيذ)
  | { t: 'disasterStrike'; pct: number; salaryMult: number } // ضربة الكارثة: الكل يخسر % + صاحب الكارت مكافأة
  | { t: 'freeze'; rounds: number }      // تجميد الثروة: منع شراء/بناء/تداول جولة (أساس مدة السجن)
  | { t: 'seizeRents'; rounds: number }  // مصادرة الأرباح: إيجارات المستهدف المؤهلة لصاحب الكارت جولة
  | { t: 'blackPaper'; startPct: number }// الورقة السوداء: مطالبة = % من رأس المال (أساس كفالة السجن 4%)
  | { t: 'duel'; startPct: number }      // تحدي الملوك: الفائز من الخاسر % من رأس المال (أساس بونص البداية 2%)
  | { t: 'courtFine'; pct: number }      // محكمة الطوارئ: غرامة % من كاش المستهدف (أساس كارثة الدائري)
  | { t: 'inherit' }                     // ميراث مفاجئ: عقار عشوائي غير مملوك وغير مرهون
  | { t: 'forceAuction' }                // مزاد إجباري لعقار منافس مؤهل (بقواعد المزاد الموجودة)
  | { t: 'buyOffer' }                    // مفتاح الاستحواذ: عرض بالسعر الأساسي وللمالك القبول أو الرفض
  | { t: 'estateFire'; startPctPerLevel: number } // حريق العقارات: صيانة % من رأس المال لكل مستوى (أساس الضريبة العقارية 1%)
  | { t: 'royalImmunity'; rounds: number } // الحصانة الملكية: حصانة من الإيجارات والضرائب جولة (محتفظ به)
  | { t: 'rentFreeze'; rounds: number }  // تجميد الإيجار: محدش يحصل إيجار من صاحبه جولة (محتفظ به)
  | { t: 'rescue'; salaryMult: number }  // عودة من الإفلاس: دعم = مرتب × المعامل، مرة واحدة في الماتش (محتفظ به)
  | { t: 'forceMove' }                   // انتقال إجباري: نقل منافس لخانة محددة وتطبيق قواعدها
  | { t: 'goldenDice' };                 // النرد الذهبي: دور إضافي فوري واحد بلا تسلسل (محتفظ به)

export interface LegendDef { id: string; deck: 'legend'; group: LegendGroup; title: string; text: string; icon: string; fx: LegendFx; holdable?: boolean }

/** فرصة ظهور كارت أسطوري عند نقاط السحب المؤهلة (داخل نطاق 5-8% المعتمد) */
export const LEGEND_CHANCE = 0.06;
/** الحد الأقصى للكروت المحتفظ بها لدى اللاعب */
export const LEGEND_HAND_MAX = 2;

export const LEGEND_CARDS: LegendDef[] = [
  /* المجموعة الأولى: الثروة والانقلابات المالية */
  { id: 'L1', deck: 'legend', group: 'wealth', icon: '👑', title: 'انقلاب الثروة', text: 'تاخد 12% من كاش أغنى منافس ليك.', fx: { t: 'richTax', pct: 12 } },
  { id: 'L2', deck: 'legend', group: 'wealth', icon: '🏦', title: 'خزنة البنك', text: 'مكافأة استثنائية من البنك = مرتب كامل.', fx: { t: 'bankBonus', salaryMult: 1 } },
  { id: 'L3', deck: 'legend', group: 'wealth', icon: '📉', title: 'انهيار السوق', text: 'كل اللاعبين (ومنهم إنت) يخسروا 8% من كاشهم للبنك.', fx: { t: 'marketCrash', pct: 8 } },
  { id: 'L4', deck: 'legend', group: 'wealth', icon: '🔄', title: 'الملك الجديد', text: 'تبادل الكاش كاملًا مع منافس تختاره. العقارات والديون لا تنتقل.', fx: { t: 'swapCash' } },
  { id: 'L5', deck: 'legend', group: 'wealth', icon: '☄️', title: 'ضربة الكارثة', text: 'الكل يخسر 6% من كاشه، وإنت تاخد نص مرتب من البنك.', fx: { t: 'disasterStrike', pct: 6, salaryMult: 0.5 } },
  /* المجموعة الثانية: الهجوم والسيطرة */
  { id: 'L6', deck: 'legend', group: 'attack', icon: '🧊', title: 'تجميد الثروة', text: 'جمّد منافسًا جولة كاملة: ممنوع شراء وبناء وتداول (الإيجار وتسوية الديون شغالين).', fx: { t: 'freeze', rounds: 1 } },
  { id: 'L7', deck: 'legend', group: 'attack', icon: '🏴', title: 'مصادرة الأرباح', text: 'إيجارات عقارات منافس تروح ليك جولة كاملة. الملكية لا تنتقل.', fx: { t: 'seizeRents', rounds: 1 } },
  { id: 'L8', deck: 'legend', group: 'attack', icon: '📜', title: 'الورقة السوداء', text: 'طالب منافسًا بتسوية = 4% من رأس المال. المش قادر يقدر يبيع عقارًا للبنك بإرادته.', fx: { t: 'blackPaper', startPct: 4 } },
  { id: 'L9', deck: 'legend', group: 'attack', icon: '⚔️', title: 'تحدي الملوك', text: 'تحدي نرد مع منافس: الفائز ياخد من الخاسر 2% من رأس المال. التعادل = إعادة.', fx: { t: 'duel', startPct: 2 } },
  { id: 'L10', deck: 'legend', group: 'attack', icon: '⚖️', title: 'محكمة الطوارئ', text: 'أحِل منافسًا لمحكمة: غرامة = 6% من كاشه. التفاصيل تظهر قبل التنفيذ.', fx: { t: 'courtFine', pct: 6 } },
  /* المجموعة الثالثة: العقارات والاستحواذ */
  { id: 'L11', deck: 'legend', group: 'estate', icon: '🎁', title: 'ميراث مفاجئ', text: 'عقار عشوائي غير مملوك وغير مرهون هدية من البنك.', fx: { t: 'inherit' } },
  { id: 'L12', deck: 'legend', group: 'estate', icon: '🔨', title: 'مزاد إجباري', text: 'اطرح عقار منافس مؤهل في مزاد عام. المالك يحتفظ به لو مفيش بيع صحيح.', fx: { t: 'forceAuction' } },
  { id: 'L13', deck: 'legend', group: 'estate', icon: '🗝️', title: 'مفتاح الاستحواذ', text: 'قدّم عرض شراء بالسعر الأساسي لعقار منافس — وللمالك القبول أو الرفض.', fx: { t: 'buyOffer' } },
  { id: 'L14', deck: 'legend', group: 'estate', icon: '🔥', title: 'حريق العقارات', text: 'كارثة عقارية على منافس: صيانة = 1% من رأس المال عن كل مستوى تطوير عنده.', fx: { t: 'estateFire', startPctPerLevel: 1 } },
  /* المجموعة الرابعة: الحماية والنجاة (محتفظ بها) */
  { id: 'L15', deck: 'legend', group: 'shield', icon: '🛡️', title: 'الحصانة الملكية', text: 'حصانة من الإيجارات والضرائب المؤهلة جولة كاملة. لا تشمل ديونًا سابقة.', fx: { t: 'royalImmunity', rounds: 1 }, holdable: true },
  { id: 'L16', deck: 'legend', group: 'shield', icon: '🧾', title: 'تجميد الإيجار', text: 'محدش يحصل إيجار منك جولة كاملة. الإيجارات المؤجلة لا تتراكم.', fx: { t: 'rentFreeze', rounds: 1 }, holdable: true },
  { id: 'L17', deck: 'legend', group: 'shield', icon: '🚑', title: 'عودة من الإفلاس', text: 'دعم من البنك = مرتب كامل لتسوية التزاماتك. مرة واحدة في الماتش.', fx: { t: 'rescue', salaryMult: 1 }, holdable: true },
  /* المجموعة الخامسة: الحركة والفوضى */
  { id: 'L18', deck: 'legend', group: 'chaos', icon: '🧲', title: 'انتقال إجباري', text: 'انقل منافسًا لخانة تختارها على اللوحة، وقواعد الخانة تتطبق طبيعي.', fx: { t: 'forceMove' } },
  { id: 'L19', deck: 'legend', group: 'chaos', icon: '🎲', title: 'النرد الذهبي', text: 'دور إضافي فوري واحد. ممنوع تلعبه جوه دور إضافي.', fx: { t: 'goldenDice' }, holdable: true },
];

/** الكروت المفعّلة حاليًا في كومة السحب (الفورية أولًا؛ المستهدفة والمحتفظ بها تتفعّل مع واجهتها) */
/** وشوش الكروت الأسطورية المتولّدة (WebP 440×660) — المعرفات المتاحة فقط */
export const LEGEND_ART: ReadonlySet<string> = new Set(['L1','L2','L3','L4','L5','L6','L7','L8','L9','L10','L11','L12','L13','L14','L15','L16','L17','L18','L19']);
export const legendArtUrl = (id: string, base: (p: string) => string): string | null =>
  LEGEND_ART.has(id) ? base(`images/cards/${id}.webp`) : null;

export const LEGEND_ENABLED: ReadonlySet<string> = new Set(['L1', 'L2', 'L3', 'L5', 'L11']);
