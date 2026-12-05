export type CharId = 'youssef' | 'layla' | 'karim' | 'mona'
  | 'nabawia' | 'sayed' | 'fouad' | 'nadia' | 'omar' | 'sherine' | 'hamada' | 'tarek' | 'gaber' | 'omali' | 'hala' | 'hesham' | 'tamer' | 'nour' | 'abdo' | 'suaad';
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
  { id: 'nabawia', name: 'الحاجة نبوية', en: 'Haga Nabawia', color: '#8E5BD6', dark: '#5F34A3', light: '#E6D6FA', bio: 'ست كبيرة طيبة، بتحسبها بالقرش وبتحب العقارات القديمة' },
  { id: 'sayed', name: 'عم سيد', en: 'Am Sayed', color: '#7A8B3A', dark: '#52601F', light: '#E4EBC4', bio: 'راجل غلبان وصبور، قليل الكلام وبيكسب بالصبر' },
  { id: 'fouad', name: 'فؤاد باشا', en: 'Fouad Basha', color: '#B8860B', dark: '#7E5A00', light: '#F6E7B0', bio: 'باشا غني من الزمن الجميل، بيشتري الغالي بس' },
  { id: 'nadia', name: 'مدام نادية', en: 'Madam Nadia', color: '#D6336C', dark: '#9E1D4B', light: '#FBD3E1', bio: 'ست أرستقراطية بتحب الفخامة والمزادات' },
  { id: 'omar', name: 'عمر', en: 'Omar', color: '#0EA5E9', dark: '#0A6F9E', light: '#C9ECFB', bio: 'طالب جامعة متحمس، بيتعلم اللعبة بسرعة' },
  { id: 'sherine', name: 'شيرين', en: 'Sherine', color: '#F472B6', dark: '#C2377F', light: '#FCD5E8', bio: 'بنت عصرية ذكية، بتحب المجازفة الحلوة' },
  { id: 'hamada', name: 'حمادة', en: 'Hamada', color: '#F97316', dark: '#B54A05', light: '#FEDDBF', bio: 'صايع جدع، بيلعب بالفهلوة والكلام' },
  { id: 'tarek', name: 'دكتور طارق', en: 'Dr. Tarek', color: '#14B8A6', dark: '#0B7D71', light: '#C6F2EC', bio: 'محترم هادي، قراراته محسوبة بالمنطق' },
  { id: 'gaber', name: 'الأسطى جابر', en: 'Osta Gaber', color: '#2563EB', dark: '#173F9E', light: '#CBDCFC', bio: 'صنايعي شاطر، بيبني بإيده وبيحب التعمير' },
  { id: 'omali', name: 'أم علي', en: 'Umm Ali', color: '#DC2626', dark: '#951616', light: '#FBCFCF', bio: 'ست غلبانة وجدعة، عينها على الإيجارات الصغيرة' },
  { id: 'hala', name: 'م. هالة', en: 'Eng. Hala', color: '#4F46E5', dark: '#2F2A9E', light: '#D5D2FA', bio: 'مهندسة سيدة أعمال، بتخطط لبعيد' },
  { id: 'hesham', name: 'كابتن هشام', en: 'Captain Hesham', color: '#475569', dark: '#2B3544', light: '#D6DCE5', bio: 'طيار متقاعد، منضبط وبيحب المخاطرة المحسوبة' },
  { id: 'tamer', name: 'تامر', en: 'Tamer', color: '#A855F7', dark: '#7324B8', light: '#EBD3FC', bio: 'ابن ناس مدلّع، بيصرف من غير حساب' },
  { id: 'nour', name: 'نور', en: 'Nour', color: '#EC4899', dark: '#A8226B', light: '#FBD0E6', bio: 'بنت صغيرة شقية، بتفاجئ الكل بحركاتها' },
  { id: 'abdo', name: 'الشيخ عبده', en: 'Sheikh Abdo', color: '#65A30D', dark: '#437000', light: '#DDF0B5', bio: 'شيخ حكيم، قليل الكلام وبركته كتيرة' },
  { id: 'suaad', name: 'أبلة سعاد', en: 'Abla Souad', color: '#CA8A04', dark: '#8A5C00', light: '#F8E8AA', bio: 'مدرّسة صارمة، بتحاسب على كل مليم' },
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
  ['stamp', 'المحكمة'],
  ['prop', 'العجوزة', 12 * M, 'sky', 'كورنيش النيل', 'كباري وكورنيش ومراكب فلوكة على طول النيل.'],
  ['chance', 'إشعار'],
  ['prop', 'التجمع الخامس', 6.8 * M, 'red', 'القاهرة الجديدة', 'فيلات عصرية وشوارع واسعة وجامعات.'],
  ['prop', 'العاصمة الإدارية', 7.2 * M, 'red', 'مدينة المستقبل', 'الأبراج الأعلى في أفريقيا والحي الحكومي.'],
  ['prop', 'مدينتي', 7.8 * M, 'red', 'كمبوند متكامل', 'بوابات ضخمة وخدمات ومساحات خضراء.'],
  ['prop', 'الرحاب', 8.4 * M, 'red', 'حياة هادية', 'بحيرات وحدائق وحياة أسرية.'],
  ['club', 'البنك'],
  ['prop', 'المهندسين', 5.6 * M, 'orange', 'قلب الجيزة النابض', 'أبراج ومحلات ومطاعم لا تنام.'],
  ['prop', 'الدقي', 6 * M, 'orange', 'جامعة وحدايق', 'شوارع حيوية وقباب الجامعة الشهيرة.'],
  ['mixed', 'إشعار أو محكمة'],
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
  ['stamp', 'المحكمة'],
  ['prop', 'النزهة', 4.5 * M, 'pink', 'نزهة وهدوء', 'حدائق وبحيرة وبالونات في السما.'],
  ['prop', 'مدينة نصر', 4.9 * M, 'pink', 'ملعب وأسواق', 'استاد كبير وأحياء حيوية.'],
  ['jail', 'السجن'],
  ['prop', 'الهرم', 6.5 * M, 'gold', 'عجائب الدنيا', 'أشهر معلم في العالم تحت إيدك.'],
  ['prop', 'فيصل', 6 * M, 'gold', 'شعبي وحيوي', 'عمارات وأسواق وزحمة حلوة.'],
  ['mixed', 'إشعار ومحكمة'],
  ['prop', 'حلمية الزيتون', 1 * M, 'brown', 'مآذن وزيتون', 'مساجد قديمة وأشجار زيتون.'],
  ['prop', 'عين شمس', 1.1 * M, 'brown', 'مسلة الشمس', 'مسلة قديمة من عصر الفراعنة.'],
  ['prop', 'المطرية', 1.3 * M, 'brown', 'شجرة العذراء', 'الشجرة الشهيرة وبساطة الحي.'],
];

/* ---------------- أرقام الاقتصاد (مصدر واحد لكل الأرقام) ---------------- */
/** نسبة الإيجار الأساسي من سعر العقار (أرض فاضية) */
export const RENT_RATIO = 0.12;
/** نسبة مرتب اللفة من رأس المال الابتدائي للدولة */
export const SALARY_RATIO = 0.30;
/** فايدة القرض لكل لفة (٪ من المستحق) */
export const LOAN_INTEREST_PCT = 10;
/** تصاعد الإيجار الافتراضي كل جولة (٪ تراكمي) — 9 يعني ×1.09 كل جولة */
export const RENT_GROWTH_PCT = 9;
/** ضريبة الإيجار الافتراضية (٪ من الإيجار تروح للبنك) */
export const RENT_TAX_PCT = 2;

/** مضاعفات الإيجار للمستويات الست: أرض / بيت / عمارة / برج / فندق / مشروع */
export const RENT_MULT = [1, 3, 7, 14, 22, 34];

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
    rent: price ? Math.round(price * RENT_RATIO) : 0,
    ...pos(i),
  };
});

export const SALARY = 1_500_000;
export const LEVEL_NAMES = ['أرض فاضية', 'بيت', 'عمارة', 'برج', 'فندق', 'مشروع'];
export const MAX_LEVEL = RENT_MULT.length - 1;
/** تكلفة كل مستوى = 50% من سعر العقار */
export const buildCost = (t: Tile) => Math.round(t.price * 0.5);
/** رسوم الخروج من السجن (بالمليون الأساسي 15 = 4% من رصيد البداية) */
export const JAIL_FEE = 600_000;
export const JAIL_MAX_TRIES = 3;
export const groupTiles = (g: GroupId) => TILES.filter((t) => t.group === g);

/* ---------------- money format (دالة واحدة لكل الأرقام) ---------------- */
const trim = (x: number) => parseFloat(x.toFixed(2)).toString();
const grouped = (a: number) => a.toLocaleString('en-US', { maximumFractionDigits: 2 });
/** التنسيق الوحيد للأرقام: أرقام لاتينية + فاصل آلاف + عتبات مختصرة ثابتة.
 *  money(n)              → 750 · 12.5 ألف · 1.25 مليون · 1.25 مليار
 *  money(n,{unit:'letter'}) → 750 · 12.5أ · 1.25م
 *  money(n,{full:true})  → 1,234,567.89 (القيمة الكاملة للتلميح والتلميح) */
export function money(n: number, o: { full?: boolean; unit?: 'word' | 'letter' } = {}): string {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (o.full) return sign + grouped(a);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const w = (v: number, word: string, letter: string) => `${sign}${trim(r2(v))} ${o.unit === 'letter' ? letter : word}`;
  if (a >= 1_000_000_000) return w(a / 1_000_000_000, 'مليار', 'م');
  if (a >= 1_000_000) return r2(a / 1_000_000) >= 1000 ? w(a / 1_000_000_000, 'مليار', 'م') : w(a / 1_000_000, 'مليون', 'م');
  if (a >= 1000) return r2(a / 1000) >= 1000 ? w(a / 1_000_000, 'مليون', 'م') : w(a / 1000, 'ألف', 'أ');
  return sign + grouped(Math.round(a));
}
/** القيمة الكاملة للتلميح (title) — أرقام لاتينية بفاصل آلاف وكسر عشري */
export const moneyFull = (n: number) => money(n, { full: true });
export const fmt = (n: number) => money(n);
export const fmtNum = (n: number) => moneyFull(n);
export const fmtShort = (n: number) => money(n, { unit: 'letter' }).replace(' ', '');
/** يفصل الرقم عن وحدة الكلمة الكاملة: 1.05 مليون → { num:'1.05', unit:'مليون' } — للأرقام الصغيرة unit فاضي */
export function moneyParts(n: number): { num: string; unit: string } {
  const s = money(n);
  const i = s.lastIndexOf(' ');
  return i < 0 ? { num: s, unit: '' } : { num: s.slice(0, i), unit: s.slice(i + 1) };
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

/** فئات الكروت العادية — اللون حسب الفئة (العيلة = بنفسجي) */
export type CardCat = 'family' | 'money' | 'home' | 'bills' | 'health' | 'move';
export const CARD_CATS: Record<CardCat, { name: string; color: string; bright: string; deep: string }> = {
  family: { name: 'العيلة', color: '#8b5cff', bright: '#c4b0ff', deep: '#2a0a5e' },
  money: { name: 'فلوس وشغل', color: '#22b573', bright: '#8ff0c2', deep: '#06381f' },
  home: { name: 'البيت', color: '#3d9df0', bright: '#a8d8ff', deep: '#0a2a4a' },
  bills: { name: 'فواتير وغرامات', color: '#e05252', bright: '#ffb3b3', deep: '#4a0e0e' },
  health: { name: 'الصحة', color: '#f06aa8', bright: '#ffc2dd', deep: '#4a0e2c' },
  move: { name: 'حركة ومواصلات', color: '#22c3d6', bright: '#a5f3fc', deep: '#083a42' },
};

export interface CardDef { id: string; deck: 'chance' | 'stamp'; cat: CardCat; title: string; text: string; icon: string; fx: CardFx }

export const CARDS: CardDef[] = [
  { id: 'c1', deck: 'chance', cat: 'money', icon: '💸', title: 'تحويل بنكي', text: 'وصلك إشعار تحويل من عميل قديم: 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 'c2', deck: 'chance', cat: 'money', icon: '📈', title: 'أسهمك طلعت!', text: 'اشتريت أسهم صح في الوقت الصح: +1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 'c3', deck: 'chance', cat: 'bills', icon: '💡', title: 'فاتورة الكهرباء', text: 'الفاتورة جت نار الشهر ده: ادفع 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c4', deck: 'chance', cat: 'bills', icon: '📸', title: 'رادار الدائري', text: 'غرامة سرعة على الدائري: ادفع 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c5', deck: 'chance', cat: 'move', icon: '⏪', title: 'رجّع 3 خطوات', text: 'سكتك اتغيّرت! ارجع 3 خانات لورا.', fx: { t: 'move', v: -3 } },
  { id: 'c6', deck: 'chance', cat: 'move', icon: '🚀', title: 'اتقدّم 4 خطوات', text: 'مواصلة سريعة: اتقدم 4 خانات.', fx: { t: 'move', v: 4 } },
  { id: 'c7', deck: 'chance', cat: 'move', icon: '🏁', title: 'ارجع البداية', text: 'روح للبداية واقبض مرتبك.', fx: { t: 'goto', v: 0 } },
  { id: 'c8', deck: 'chance', cat: 'family', icon: '🎂', title: 'عيد ميلادك', text: 'كل لاعب يديك 300 ألف هدية!', fx: { t: 'collectAll', v: 300_000 } },
  { id: 'c9', deck: 'chance', cat: 'family', icon: '🍰', title: 'عزومة الشلة', text: 'عزمت الشلة كلها: ادفع 200 ألف لكل لاعب.', fx: { t: 'payAll', v: 200_000 } },
  { id: 'c10', deck: 'chance', cat: 'bills', icon: '🚔', title: 'اذهب إلى السجن حالًا', text: 'وقفوك في كمين وودّوك السجن: ادخل السجن على طول (من غير ما تقبض المرتب).', fx: { t: 'jail' } },
  { id: 's1', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'رد ضرايب', text: 'المحكمة: استرديت ضرايب 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's2', deck: 'stamp', cat: 'bills', icon: '📜', title: 'رسوم ترخيص', text: 'المحكمة: رسوم تسجيل 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 's3', deck: 'stamp', cat: 'money', icon: '🏅', title: 'مكافأة حكومية', text: 'المحكمة: مكافأة استثمار 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's4', deck: 'stamp', cat: 'bills', icon: '🏛️', title: 'ضريبة عقارية', text: 'ادفع 150 ألف عن كل عقار تملكه.', fx: { t: 'propTax', v: 150_000 } },
  { id: 's5', deck: 'stamp', cat: 'money', icon: '🛡️', title: 'تعويض تأمين', text: 'شركة التأمين دفعتلك 1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 's6', deck: 'stamp', cat: 'move', icon: '🚇', title: 'تذكرة مترو', text: 'اركب المترو: روح لمحطة المترو.', fx: { t: 'goto', v: 17 } },
  { id: 's7', deck: 'stamp', cat: 'move', icon: '🏦', title: 'زيارة البنك', text: 'اتفضل عالبنك: روح لخانة البنك.', fx: { t: 'goto', v: 27 } },
  { id: 's9', deck: 'stamp', cat: 'bills', icon: '🗝️', title: 'كارت خروج من السجن', text: 'المحكمة: احتفظ بالكارت واستعمله تخرج من السجن ببلاش.', fx: { t: 'jailfree' } },
  { id: 's8', deck: 'stamp', cat: 'money', icon: '🤝', title: 'مناقصة ناجحة', text: 'كل لاعب يدفعلك 250 ألف.', fx: { t: 'collectAll', v: 250_000 } },
  /* ==== أحداث الحياة اليومية: مصاريف (1-3% من رأس المال) ==== */
  { id: 'c11', deck: 'chance', cat: 'move', icon: '🚗', title: 'كسرت عربيتك', text: 'العفشة بايظة: تصليح 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c12', deck: 'chance', cat: 'family', icon: '👶', title: 'مراتك ولدت', text: 'مبروك البيبي! مصاريف الولادة والسبوع: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c13', deck: 'chance', cat: 'health', icon: '🏋️', title: 'اشتراك الجيم', text: 'قررت تاخد جسمك بجد: اشتراك سنة 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c14', deck: 'chance', cat: 'family', icon: '💒', title: 'فرح صاحبك', text: 'لازم تتفضل وتجامل: هدية الفرح 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c15', deck: 'chance', cat: 'health', icon: '🦷', title: 'كشف أسنان', text: 'ضرسك وجعك في نص الليل: كشف وحشو 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c16', deck: 'chance', cat: 'home', icon: '📱', title: 'موبايلك وقع', text: 'الشاشة اتكسرت: شاشة جديدة 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c17', deck: 'chance', cat: 'family', icon: '📚', title: 'دروس ابنك', text: 'مستر عربي ورياضيات وإنجليزي: مصاريف الدروس 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c18', deck: 'chance', cat: 'home', icon: '🚿', title: 'السخان خرب', text: 'في عز الشتا: سخان جديد وتركيب 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c19', deck: 'chance', cat: 'home', icon: '🔧', title: 'السباكة بايظة', text: 'المواسير فجرت والبيت اتغرق: سباك وخامات 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c20', deck: 'chance', cat: 'home', icon: '❄️', title: 'التكييف خرب', text: 'في عز الحر: فني تكييف وفريون 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  /* ==== أحداث الحياة اليومية: مكاسب (نص مرتب أو أقل) ==== */
  { id: 'c21', deck: 'chance', cat: 'money', icon: '💼', title: 'علاوة في الشغل', text: 'المدير قدّر مجهودك: علاوة 750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c22', deck: 'chance', cat: 'money', icon: '🛋️', title: 'بعت حاجة قديمة', text: 'الكنبة القديمة اتباعت على أوليكس: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c23', deck: 'chance', cat: 'money', icon: '💰', title: 'دين قديم رجع', text: 'صاحبك رجعلك فلوسك بعد طول نسيان: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c24', deck: 'chance', cat: 'family', icon: '🧧', title: 'عيدية العيلة', text: 'العيدية جمعت من خالك وعمك وجدو: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c25', deck: 'chance', cat: 'money', icon: '🎯', title: 'كسبت مسابقة', text: 'جاوبت على كل الأسئلة: جايزة 450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c26', deck: 'chance', cat: 'money', icon: '🛒', title: 'كاش باك', text: 'المحفظة رجعتلك نسبة من مشترياتك: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c27', deck: 'chance', cat: 'money', icon: '🌾', title: 'نصيبك من الأرض', text: 'جه موسم الأرض في البلد: نصيبك 750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c28', deck: 'chance', cat: 'money', icon: '💻', title: 'شغلانة فري لانس', text: 'خلصت مشروع على جنب: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 'c29', deck: 'chance', cat: 'family', icon: '🃏', title: 'كسبت في الكوتشينة', text: 'سهرة كوتشينة مع العيلة وانت صاحب الحظ: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c30', deck: 'chance', cat: 'money', icon: '🤝', title: 'عمولة وساطة', text: 'جمعت بين بائع ومشتري وخدت عمولتك: +450 ألف.', fx: { t: 'gain', v: 450_000 } },

  /* ==== توسعة الـ 100 كارت عادي (c31-c70) ==== */
  /* العيلة — بنفسجي */
  { id: 'c31', deck: 'chance', cat: 'family', icon: '💍', title: 'خطوبة ابنك', text: 'جهّزت الشبكة والقاعة: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c32', deck: 'chance', cat: 'family', icon: '💐', title: 'عيد الأم', text: 'هدية لست الحبايب: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c33', deck: 'chance', cat: 'family', icon: '🌙', title: 'عزومة رمضان', text: 'العيلة كلها عندك على الإفطار: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c34', deck: 'chance', cat: 'family', icon: '🍼', title: 'سبوع ابن خالك', text: 'القاعة والحلاوة المولد: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c35', deck: 'chance', cat: 'family', icon: '🤲', title: 'مساعدة أخوك', text: 'أخوك محتاج يكمّل قسط: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c36', deck: 'chance', cat: 'family', icon: '🧧', title: 'خُبطة العيد', text: 'العيدية على كل اللي قاعدين: ادفع 150 ألف لكل لاعب.', fx: { t: 'payAll', v: 150_000 } },
  { id: 'c37', deck: 'chance', cat: 'family', icon: '👴', title: 'مصروف جدو', text: 'جدو مديلك مصروف زي زمان: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c38', deck: 'chance', cat: 'family', icon: '🎈', title: 'عيد ميلاد ابنك', text: 'تورتة وبلالين وهدايا: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c39', deck: 'chance', cat: 'family', icon: '🏖️', title: 'رحلة العيلة', text: 'يوم على البحر مع العيلة: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c40', deck: 'chance', cat: 'family', icon: '👩‍👧', title: 'خالتك رجعت الدين', text: 'فلوسك اللي عند خالتك رجعت أخيرًا: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  /* فلوس وشغل — أخضر */
  { id: 'c41', deck: 'chance', cat: 'money', icon: '🎉', title: 'بونص نهاية السنة', text: 'الشركة وزعت الأرباح: +750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c42', deck: 'chance', cat: 'money', icon: '☕', title: 'مشروعك كسب', text: 'كشك القهوة اللي فتحته بيدخل كويس: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 'c43', deck: 'chance', cat: 'money', icon: '🎯', title: 'قسمة الغنيمة', text: 'صفقة كسبت وشركاءك فيها: كل لاعب يديك 150 ألف.', fx: { t: 'collectAll', v: 150_000 } },
  { id: 'c44', deck: 'chance', cat: 'money', icon: '🏦', title: 'فايدة الشهادات', text: 'شهادات الادخار صرفت: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c45', deck: 'chance', cat: 'money', icon: '🏬', title: 'إيجار المحل', text: 'المحل اللي بتأجّره دفع في المعاد: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c46', deck: 'chance', cat: 'money', icon: '🏆', title: 'موظف الشهر', text: 'تقدير من شغلك: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c47', deck: 'chance', cat: 'move', icon: '🛺', title: 'توك توك سريع', text: 'وصلة وفّرتلك وقت: اتقدم 3 خانات.', fx: { t: 'move', v: 3 } },
  { id: 'c48', deck: 'chance', cat: 'money', icon: '🌾', title: 'محصول السنة', text: 'محصول السنة اللي فاتت اتقبض: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 'c49', deck: 'chance', cat: 'money', icon: '🎓', title: 'كورس أونلاين', text: 'بعت كورسك على المنصة: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c50', deck: 'chance', cat: 'money', icon: '📲', title: 'سحب المحفظة', text: 'كسبت في سحب المحفظة الإلكترونية: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  /* البيت — أزرق */
  { id: 'c51', deck: 'chance', cat: 'home', icon: '🧊', title: 'تلاجة جديدة', text: 'التلاجة فصلت خالص: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c52', deck: 'chance', cat: 'home', icon: '🎨', title: 'دهان الشقة', text: 'نقاشة ودهانات ومعجون: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c53', deck: 'chance', cat: 'home', icon: '🛋️', title: 'فرش الصالة', text: 'كنب جديد للصالة: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c54', deck: 'chance', cat: 'home', icon: '🛗', title: 'صيانة العمارة', text: 'حصتك في صيانة المصعد والسُلّم: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c55', deck: 'chance', cat: 'home', icon: '📡', title: 'الراوتر حما', text: 'راوتر جديد وتركيب: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c56', deck: 'chance', cat: 'home', icon: '🌊', title: 'الغسالة غرقت البيت', text: 'موتور الغسالة فجر المياه: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c57', deck: 'chance', cat: 'home', icon: '😴', title: 'غفوة القيلولة', text: 'غفوت على نفسك وسط اليوم: هتفوّت دورك الجاي.', fx: { t: 'skip' } },
  { id: 'c58', deck: 'chance', cat: 'move', icon: '🚌', title: 'أتوبيس النقل', text: 'سبت عربيتك وركبت الأتوبيس: ارجع خطوتين.', fx: { t: 'move', v: -2 } },
  /* فواتير وغرامات — أحمر */
  { id: 'c59', deck: 'chance', cat: 'bills', icon: '🚰', title: 'فاتورة المياه', text: 'عداد المياه اتلفت الشهر ده: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c60', deck: 'chance', cat: 'bills', icon: '🔥', title: 'فاتورة الغاز', text: 'الغاز الطبيعي زاد: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c61', deck: 'chance', cat: 'bills', icon: '🅿️', title: 'مخالفة ركن', text: 'ركنت في الممنوع: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c62', deck: 'chance', cat: 'bills', icon: '🌐', title: 'فاتورة النت', text: 'باقة النت الأرضي اتجددت: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c63', deck: 'chance', cat: 'bills', icon: '🏟️', title: 'تجديد النادي', text: 'اشتراك النادي السنوي: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c64', deck: 'chance', cat: 'bills', icon: '⏰', title: 'غرامة تأخير', text: 'اتأخرت في قسط: غرامة 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  /* الصحة — وردي */
  { id: 'c65', deck: 'chance', cat: 'health', icon: '🏥', title: 'كشف شامل', text: 'تحاليل وأشعة تطمنك: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c66', deck: 'chance', cat: 'health', icon: '👓', title: 'نظارة جديدة', text: 'نظرك ضعف شوية: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c67', deck: 'chance', cat: 'health', icon: '🦴', title: 'علاج طبيعي', text: 'رقبتك شدّت: جلسات علاج طبيعي 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c68', deck: 'chance', cat: 'health', icon: '💊', title: 'دوا الشهر', text: 'علاجك الشهري: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c69', deck: 'chance', cat: 'health', icon: '👁️', title: 'عملية ليزك', text: 'خلاص هتشيل النظارة: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c70', deck: 'chance', cat: 'move', icon: '🚕', title: 'المواصلات غلت', text: 'أسعار الأوبر والميكروباص زادت: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  /* ==== كروت الحظ: توسعة (c71-c100) ==== */
  { id: 'c71', deck: 'chance', cat: 'money', icon: '💵', title: 'مكافأة تميز', text: 'شغلك اتقدّر: مكافأة 300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c72', deck: 'chance', cat: 'money', icon: '🧿', title: 'حظ الساعة', text: 'لقيت فلوس في جيب جاكيت قديم: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c73', deck: 'chance', cat: 'money', icon: '💰', title: 'عملة قديمة', text: 'بعت عملة نادرة لهواة التحف: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c74', deck: 'chance', cat: 'money', icon: '🎰', title: 'ورقة يانصيب', text: 'ورقة يانصيب من المكتبة كسبت: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 'c75', deck: 'chance', cat: 'money', icon: '🏪', title: 'شراكة كشك', text: 'دخلت شريك في كشك سجاير وكسبت نصيبك: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c76', deck: 'chance', cat: 'money', icon: '📦', title: 'طلبات أونلاين', text: 'بضاعتك على النت خلصت بالكامل: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 'c77', deck: 'chance', cat: 'money', icon: '🚜', title: 'إيجار الجرار', text: 'أجّرت جرار الأرض في الموسم: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c78', deck: 'chance', cat: 'money', icon: '🧀', title: 'تجارة الجبنة', text: 'صفقة جبنة بلدي للمحلات كسبت: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 'c79', deck: 'chance', cat: 'money', icon: '🎪', title: 'فرقة العيد', text: 'فرقتك الفنية اتحجزت في الأفراح: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 'c80', deck: 'chance', cat: 'money', icon: '💸', title: 'وريث بعيد', text: 'محامي في أمريكا بعتلتلك ميراث عمك الغتيت: +1.6 مليون.', fx: { t: 'gain', v: 1_600_000 } },
  { id: 'c81', deck: 'chance', cat: 'home', icon: '🧴', title: 'غسيل السجاد', text: 'السجاد كله اتغسل قبل العيد: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c82', deck: 'chance', cat: 'home', icon: '🔑', title: 'قفل الباب', text: 'ضيّعت مفتاح الشقة: كالون جديد ونسخ: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c83', deck: 'chance', cat: 'family', icon: '🐈', title: 'تطعيم القطة', text: 'قطة البيت اتطعمت عند البيطري: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c84', deck: 'chance', cat: 'home', icon: '🛋️', title: 'كنبة الصالون', text: 'الكنبة اتخربت من العيال: تنجيد جديد 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c85', deck: 'chance', cat: 'home', icon: '🚪', title: 'باب الشقة', text: 'الباب اتأكل من الرطوبة: باب مصفح جديد 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c86', deck: 'chance', cat: 'home', icon: '🧯', title: 'طفاية الحريق', text: 'جهزت طفاية للشقة والمحل: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c87', deck: 'chance', cat: 'health', icon: '🦷', title: 'تقويم أسنان', text: 'ابنك ركّب تقويم: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c88', deck: 'chance', cat: 'health', icon: '🤒', title: 'برد التكييف', text: 'قعدت قدام التكييف كتير: دوا وكشف 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 'c89', deck: 'chance', cat: 'family', icon: '👶', title: 'حضانة ابنك', text: 'قسط الحضانة الدولي: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c90', deck: 'chance', cat: 'family', icon: '💒', title: 'فرح ابن خالك', text: 'النقطة والهدية والبدلة: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c91', deck: 'chance', cat: 'family', icon: '🎓', title: 'مصاريف الجامعة', text: 'قسط الجامعة الخاصة لابنتك: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 'c92', deck: 'chance', cat: 'family', icon: '🧳', title: 'شنطة السفر', text: 'جهّزت شنطة سفر العمرة للوالدة: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 'c93', deck: 'chance', cat: 'move', icon: '🛵', title: 'موتوسيكل سريع', text: 'وصلة موتوسيكل وفّرتلك الطريق: اتقدم خطوتين.', fx: { t: 'move', v: 2 } },
  { id: 'c94', deck: 'chance', cat: 'move', icon: '🚇', title: 'محطة غلط', text: 'نمت في المترو وعدّيت محطتك: ارجع خطوتين.', fx: { t: 'move', v: -2 } },
  { id: 'c95', deck: 'chance', cat: 'move', icon: '🏃', title: 'لحقت الميكروباص', text: 'جريت ولحقت الميكروباص: اتقدم 3 خانات.', fx: { t: 'move', v: 3 } },
  { id: 'c96', deck: 'chance', cat: 'move', icon: '🚦', title: 'إشارة قفلت', text: 'الإشارة قفلت في وشك: ارجع خانة.', fx: { t: 'move', v: -1 } },
  { id: 'c97', deck: 'chance', cat: 'family', icon: '🎁', title: 'عيدية متأخرة', text: 'كل واحد في الشلة فكّر إنه مدينلك: كل لاعب يديك 150 ألف.', fx: { t: 'collectAll', v: 150_000 } },
  { id: 'c98', deck: 'chance', cat: 'family', icon: '🍽️', title: 'عزومة العيلة الكبيرة', text: 'العيلة الكبيرة عندك على العشا: ادفع 150 ألف لكل لاعب.', fx: { t: 'payAll', v: 150_000 } },
  { id: 'c99', deck: 'chance', cat: 'money', icon: '🏦', title: 'وديعة استحقّت', text: 'وديعة قديمة في البنك استحقّت بعوائدها: +750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 'c100', deck: 'chance', cat: 'money', icon: '🎊', title: 'سنة جديدة', text: 'بداية سنة وبونص من كل مكان شغال فيه: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  /* ==== المحكمة: توسعة (s10-s30) ==== */
  { id: 's10', deck: 'stamp', cat: 'bills', icon: '📋', title: 'رسوم قيد', text: 'قيد عقار في الشهر العقاري: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's11', deck: 'stamp', cat: 'money', icon: '🏷️', title: 'خصم جمارك', text: 'خصم رسمي على بضاعتك: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 's12', deck: 'stamp', cat: 'money', icon: '🏛️', title: 'منحة تدريب', text: 'منحة حكومية لتطوير شغلك: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 's13', deck: 'stamp', cat: 'bills', icon: '💳', title: 'تجديد البطاقة', text: 'رسوم ورق رسمي: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's14', deck: 'stamp', cat: 'bills', icon: '📑', title: 'عقد موثق', text: 'توثيق عقد في الشهر العقاري: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's15', deck: 'stamp', cat: 'money', icon: '🌾', title: 'دعم التموين', text: 'فارق نقاط الخبز رجعلك: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 's16', deck: 'stamp', cat: 'home', icon: '🏗️', title: 'ترخيص بناء', text: 'رخصة التعديلات في شقتك: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's17', deck: 'stamp', cat: 'bills', icon: '🏠', title: 'ضريبة التصرفات', text: 'ادفع 100 ألف عن كل عقار تملكه.', fx: { t: 'propTax', v: 100_000 } },
  { id: 's18', deck: 'stamp', cat: 'money', icon: '🎖️', title: 'تكريم رسمي', text: 'مكافأة تقدير من المحافظة: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 's19', deck: 'stamp', cat: 'family', icon: '🏫', title: 'مصاريف المدرسة', text: 'كتب ومصاريف قيد الولاد: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's20', deck: 'stamp', cat: 'move', icon: '🚉', title: 'اشتراك القطر', text: 'اشتراك سنوي مخفض: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's21', deck: 'stamp', cat: 'bills', icon: '🧾', title: 'تسوية ضريبية', text: 'ضريبة القيمة المضافة: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's22', deck: 'stamp', cat: 'money', icon: '💱', title: 'صرف مستحقات', text: 'مستحقاتك المتأخرة اتصرفت: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 's23', deck: 'stamp', cat: 'bills', icon: '🏘️', title: 'تصالح مخالفات', text: 'تصالح على دور مخالف: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 's24', deck: 'stamp', cat: 'bills', icon: '🧯', title: 'رسوم السلامة', text: 'اشتراك الحماية المدنية للمحل: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's25', deck: 'stamp', cat: 'bills', icon: '🛃', title: 'إفراج جمركي', text: 'رسوم الإفراج عن شحنتك: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 's26', deck: 'stamp', cat: 'money', icon: '📮', title: 'حوالة بريدية', text: 'حوالة وصلتلك من بره: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 's27', deck: 'stamp', cat: 'home', icon: '🎫', title: 'قرعة الإسكان', text: 'كسبت وحدة بالقرعة — جدية الحجز: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's28', deck: 'stamp', cat: 'money', icon: '🧾', title: 'استرداد جمارك', text: 'رجعتلك رسوم اتدفعت بالزيادة: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 's29', deck: 'stamp', cat: 'money', icon: '🔍', title: 'معاينة مدعومة', text: 'معاينة مشروع مدعومة وفّرت عليك: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 's30', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'ختم المحكمة الذهبي', text: 'ورقة رسمية نادرة من المحكمة: +750 ألف.', fx: { t: 'gain', v: 750_000 } },
  /* ==== المحكمة: توسعة (s31-s50) ==== */
  { id: 's31', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'حكم لصالحك', text: 'المحكمة حكمتلك بتعويض في قضيتك القديمة: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 's32', deck: 'stamp', cat: 'bills', icon: '⚖️', title: 'غرامة قضائية', text: 'المحكمة غرمتك بسبب مخالفة قديمة: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's33', deck: 'stamp', cat: 'money', icon: '🧑‍⚖️', title: 'براءة', text: 'المحكمة برّأتك وردّتلك الرسوم: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 's34', deck: 'stamp', cat: 'money', icon: '📜', title: 'تنفيذ حكم', text: 'المحكمة ألزمت خصومك يدفعولك: كل لاعب يديك 250 ألف.', fx: { t: 'collectAll', v: 250_000 } },
  { id: 's35', deck: 'stamp', cat: 'bills', icon: '🏛️', title: 'رسوم التقاضي', text: 'رسوم رفع دعوى في المحكمة: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's36', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'تعويض أدبي', text: 'المحكمة حكمتلك بتعويض أدبي: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 's37', deck: 'stamp', cat: 'bills', icon: '📑', title: 'صحيفة دعوى', text: 'اترفعت عليك دعوى ودفعت أتعاب الدفاع: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's38', deck: 'stamp', cat: 'money', icon: '🧾', title: 'حكم مستأنف', text: 'الاستئناف رجعلك فلوسك بعد سنين: +450 ألف.', fx: { t: 'gain', v: 450_000 } },
  { id: 's39', deck: 'stamp', cat: 'bills', icon: '⚖️', title: 'نفقة متأخرة', text: 'حكم نفقة متجمدة عليك: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's40', deck: 'stamp', cat: 'bills', icon: '🏢', title: 'حجز إداري', text: 'حجز إداري على حسابك ودفعت الغرامة: 450 ألف.', fx: { t: 'pay', v: 450_000 } },
  { id: 's41', deck: 'stamp', cat: 'money', icon: '🧑‍⚖️', title: 'صلح ودي', text: 'المحكمة قررت صلح: كل لاعب يديك 150 ألف تسوية.', fx: { t: 'collectAll', v: 150_000 } },
  { id: 's42', deck: 'stamp', cat: 'bills', icon: '📋', title: 'تعويض جماعي', text: 'حكمت المحكمة عليك بتعويض جماعي: ادفع 150 ألف لكل لاعب.', fx: { t: 'payAll', v: 150_000 } },
  { id: 's43', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'إثبات ملكية', text: 'حكم إثبات ملكية في صالحك واداك تعويض: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 's44', deck: 'stamp', cat: 'money', icon: '🏛️', title: 'أمانة قلم المحضرين', text: 'فلوس محجوزة في قلم المحضرين اتصرفتلك: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
  { id: 's45', deck: 'stamp', cat: 'money', icon: '📜', title: 'إعلام وراثة', text: 'حكم إعلام الوراثة خلص واستلمت نصيبك: +600 ألف.', fx: { t: 'gain', v: 600_000 } },
  { id: 's46', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'بطلان عقد', text: 'المحكمة أبطلت عقد ظالم ورجعلك حقك: +300 ألف.', fx: { t: 'gain', v: 300_000 } },
  { id: 's47', deck: 'stamp', cat: 'bills', icon: '🧾', title: 'فسخ عقد', text: 'حكمت المحكمة بفسخ عقدك ودفعت شرط جزائي: 300 ألف.', fx: { t: 'pay', v: 300_000 } },
  { id: 's48', deck: 'stamp', cat: 'bills', icon: '🏛️', title: 'أتعاب خبراء', text: 'المحكمة ندبت خبير على حسابك: 150 ألف.', fx: { t: 'pay', v: 150_000 } },
  { id: 's49', deck: 'stamp', cat: 'money', icon: '⚖️', title: 'حكم نهائي بات', text: 'حكم نهائي بات لصالحك: +750 ألف.', fx: { t: 'gain', v: 750_000 } },
  { id: 's50', deck: 'stamp', cat: 'money', icon: '🧑‍⚖️', title: 'شهادة حسن سير', text: 'شهادة حسن سير فتحتلك باب شغل: +150 ألف.', fx: { t: 'gain', v: 150_000 } },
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
  | { t: 'revealHand' }                  // عين الصقر: كشف أسماء كروت منافس محفوظة
  | { t: 'debtGrace'; dueRounds: number } // ختم النجاة: نصف القرض الآن والباقي بلا فوايد لعدد لفات
  | { t: 'mystery' }                     // الكارت المجهول: أثر عشوائي من 8 (4 إيجابية و4 سلبية)
  | { t: 'darkPath' }                    // الطريق المظلم: حركة الهدف القادمة معكوسة لرمية واحدة
  | { t: 'freeBuild'; levels: number }   // مشروع العاصمة: مستوى بناء مجاني على عقار مؤهل تملكه
  | { t: 'tradePact'; rounds: number }   // سوق التحالفات: إيجار مخفّض 50% بين الطرفين بموافقتهما
  | { t: 'meteor'; rentPct: number; buildPct: number; rounds: number } // نيزك الفراعنة: تخفيض جماعي مؤقت
  | { t: 'breakAlliance'; salaryMultPerMember: number } // خيانة الحلفاء: فض تحالف قائم وربع مرتب من كل عضو
  | { t: 'goldenDice' }                  // النرد الذهبي: دور إضافي فوري واحد بلا تسلسل (محتفظ به)
  /* دفعة 1 من خطة الـ 50 كارت (cards50.ts): دفاعات مسلّحة + كروت ثروة ومخاطرة */
  | { t: 'armShield' }                   // درع المرايا: يتسلّح ويلغي أول أثر عدائي عليه
  | { t: 'armCobra' }                    // انتقام الكوبرا: يتسلّح ويعكس أول أثر عدائي على المهاجم
  | { t: 'armFate' }                     // القدر المقلوب: يتسلّح ويقلب أول خصم فلوس على المهاجم
  | { t: 'armRentHalf' }                 // حرز الحماية: يتسلّح وينصّف أول إيجار يدفعه
  | { t: 'armBlack' }                    // الدرع الأسود: إلغاء + غرامة 5% من كاش المهاجم للبنك
  | { t: 'armGold' }                     // الرد الذهبي: يعكس الغرامة بقيمة مضاعفة على المهاجم
  | { t: 'goldenSacrifice' }             // التضحية الذهبية: 10% من الكاش مقابل دور إضافي وتنصيف أول إيجار
  | { t: 'doubleDraw' }                  // الكارت المزدوج: تأثيران إيجابيان عشوائيان
  | { t: 'royalGamble' }                 // القمار الملكي: نرد ≥7 ياخد 15% من كاش الأغنى وإلا يخسر 8% من كاشه
  | { t: 'devilDeal'; rounds: number }   // صفقة الشيطان: +3 مرتبات الآن وخصم 4% من الكاش كل جولة
  | { t: 'assetBonus' }                  // منجم الذهب: ربع مرتب عن كل عقار (بحد أقصى مرتبين)
  | { t: 'revenueBoost'; pct: number; rounds: number } // تاج الأرباح: إيجاراتك +% لعدد جولات
  /* دفعة 2 (cards50): حركة وتحكم وتحالفات واقتصاد */
  | { t: 'stealTurn' }                   // سرقة الدور: دور إضافي ليك والتالي يفوّت دوره
  | { t: 'reverseDirection'; rounds: number } // عكس الاتجاه: الحركة معكوسة للجميع لجولة
  | { t: 'pushBack'; tiles: number }     // الرياح العكسية: إرجاع منافس خانات
  | { t: 'teleportChoice' }              // بوابة الزمن: انتقال لخانة تختارها وتطبق قواعدها
  | { t: 'royalJail' }                   // السجن الملكي: إرسال منافس للسجن
  | { t: 'skipTurn' }                    // تجميد الزمن: منافس يفوّت دور مرة
  | { t: 'secretPassage' }               // الممر السري: لأقرب عقار غير مملوك وتطبق قواعده
  | { t: 'storm'; minTiles: number; maxTiles: number } // العاصفة الكبرى: الكل يتقدم 1-6 (بلا سحب كروت)
  | { t: 'alliance'; rounds: number }    // حلف الفراعنة: تحالف مؤقت بلا إيجار بين الطرفين
  | { t: 'rentDouble'; rounds: number; coverFirstRent: boolean } // انقلاب السوق: إيجارات مضاعفة + البنك يغطي أول إيجار عليك
  | { t: 'freeLoan'; salaryMult: number; dueRounds: number } // مدد الخير: قرض بلا فوايد يسدد خلال جولات
  | { t: 'rentCutGlobal'; pct: number; rounds: number } // انهيار العقارات: إيجارات الكل -% عدا صاحب الكارت
  | { t: 'retaliate'; pct: number }      // غضب الكوبرا: غرامة على لاعب استهدفك سابقًا
  /* دفعة 3 (cards50): الحصون واللعنات والتنين */
  | { t: 'immunityBreaker'; rounds: number } // كاسر الحصانة: يلغي حصانة/تجميد الهدف ويمنع تجديدها
  | { t: 'estateFortress'; rounds: number }  // حصن الفراعنة: عقاراتك لا تُستهدف لجولة
  | { t: 'randomTeleport' }              // بوابة العالم الآخر: نقل الهدف لخانة عشوائية (بلا تطبيق قواعدها)
  | { t: 'debtAudit'; finePct: number }  // محكمة الآلهة: ديون الهدف تستحق فورًا + غرامة
  | { t: 'curseLeader'; rounds: number } // لعنة التاج: تجميد المتصدر
  | { t: 'royalCrown'; pct: number; rounds: number } // تاج الملك: +إيراد وحماية من الكروت العادية
  | { t: 'dragonWrath'; pct: number; keepShare: number } // غضب التنين: خصم من الهدف ونصفه ليك
  | { t: 'royalDragon'; rounds: number }; // الزعيم: حدث عالمي (لا يُسحب ولا يُحفظ)

export interface LegendDef { id: string; deck: 'legend'; group: LegendGroup; title: string; text: string; icon: string; fx: LegendFx; holdable?: boolean }

/** فرصة ظهور كارت أسطوري عند نقاط السحب المؤهلة (داخل نطاق 5-8% المعتمد) */
export const LEGEND_CHANCE = 0.20; // موافقة حسام 56511453: «اه خليها 20%»
/** الحد الأقصى للكروت المحتفظ بها لدى اللاعب */
export const LEGEND_HAND_MAX = 2;

export const LEGEND_CARDS: LegendDef[] = [
  /* المجموعة الأولى: الثروة والانقلابات المالية */
  { id: 'L1', deck: 'legend', group: 'wealth', icon: '👑', title: 'انقلاب الثروة', text: 'تاخد 20% من كاش أغنى منافس ليك.', fx: { t: 'richTax', pct: 20 } },
  { id: 'L2', deck: 'legend', group: 'wealth', icon: '🏦', title: 'خزنة البنك', text: 'مكافأة استثنائية من البنك = 3 مرتبات كاملة.', fx: { t: 'bankBonus', salaryMult: 3 } },
  { id: 'L3', deck: 'legend', group: 'wealth', icon: '📉', title: 'انهيار السوق', text: 'كل اللاعبين (ومنهم إنت) يخسروا 15% من كاشهم للبنك.', fx: { t: 'marketCrash', pct: 15 } },
  { id: 'L4', deck: 'legend', group: 'wealth', icon: '🔄', title: 'الملك الجديد', text: 'تبادل الكاش كاملًا مع منافس تختاره. العقارات والديون لا تنتقل.', fx: { t: 'swapCash' } },
  { id: 'L5', deck: 'legend', group: 'wealth', icon: '☄️', title: 'ضربة الكارثة', text: 'الكل يخسر 12% من كاشه، وإنت تاخد مرتب كامل من البنك.', fx: { t: 'disasterStrike', pct: 12, salaryMult: 1 } },
  /* المجموعة الثانية: الهجوم والسيطرة */
  { id: 'L6', deck: 'legend', group: 'attack', icon: '🧊', title: 'تجميد الثروة', text: 'جمّد منافسًا جولتين كاملتين: ممنوع شراء وبناء وتداول (الإيجار وتسوية الديون شغالين).', fx: { t: 'freeze', rounds: 2 } },
  { id: 'L7', deck: 'legend', group: 'attack', icon: '🏴', title: 'مصادرة الأرباح', text: 'إيجارات عقارات منافس تروح ليك جولتين كاملتين. الملكية لا تنتقل.', fx: { t: 'seizeRents', rounds: 2 } },
  { id: 'L8', deck: 'legend', group: 'attack', icon: '📜', title: 'الورقة السوداء', text: 'طالب منافسًا بتسوية = 10% من رأس المال. المش قادر يقدر يبيع عقارًا للبنك بإرادته.', fx: { t: 'blackPaper', startPct: 10 } },
  { id: 'L9', deck: 'legend', group: 'attack', icon: '⚔️', title: 'تحدي الملوك', text: 'تحدي نرد مع منافس: الفائز ياخد من الخاسر 6% من رأس المال. التعادل = إعادة.', fx: { t: 'duel', startPct: 6 } },
  { id: 'L10', deck: 'legend', group: 'attack', icon: '⚖️', title: 'محكمة الطوارئ', text: 'أحِل منافسًا لمحكمة: غرامة = 12% من كاشه. التفاصيل تظهر قبل التنفيذ.', fx: { t: 'courtFine', pct: 12 } },
  /* المجموعة الثالثة: العقارات والاستحواذ */
  { id: 'L11', deck: 'legend', group: 'estate', icon: '🎁', title: 'ميراث مفاجئ', text: 'عقار عشوائي غير مملوك وغير مرهون هدية من البنك.', fx: { t: 'inherit' } },
  { id: 'L12', deck: 'legend', group: 'estate', icon: '🔨', title: 'مزاد إجباري', text: 'اطرح عقار منافس مؤهل في مزاد عام. المالك يحتفظ به لو مفيش بيع صحيح.', fx: { t: 'forceAuction' } },
  { id: 'L13', deck: 'legend', group: 'estate', icon: '🗝️', title: 'مفتاح الاستحواذ', text: 'قدّم عرض شراء بالسعر الأساسي لعقار منافس — وللمالك القبول أو الرفض.', fx: { t: 'buyOffer' } },
  { id: 'L14', deck: 'legend', group: 'estate', icon: '🔥', title: 'حريق العقارات', text: 'كارثة عقارية على منافس: صيانة = 3% من رأس المال عن كل مستوى تطوير عنده.', fx: { t: 'estateFire', startPctPerLevel: 3 } },
  /* المجموعة الرابعة: الحماية والنجاة (محتفظ بها) */
  { id: 'L15', deck: 'legend', group: 'shield', icon: '🛡️', title: 'الحصانة الملكية', text: 'حصانة من الإيجارات والضرائب المؤهلة جولتين كاملتين. لا تشمل ديونًا سابقة.', fx: { t: 'royalImmunity', rounds: 2 }, holdable: true },
  { id: 'L16', deck: 'legend', group: 'shield', icon: '🧾', title: 'تجميد الإيجار', text: 'محدش يحصل إيجار منك جولتين كاملتين. الإيجارات المؤجلة لا تتراكم.', fx: { t: 'rentFreeze', rounds: 2 }, holdable: true },
  { id: 'L17', deck: 'legend', group: 'shield', icon: '🚑', title: 'عودة من الإفلاس', text: 'دعم من البنك = مرتبين كاملين لتسوية التزاماتك. مرة واحدة في الماتش.', fx: { t: 'rescue', salaryMult: 2 }, holdable: true },
  /* المجموعة الخامسة: الحركة والفوضى */
  { id: 'L18', deck: 'legend', group: 'chaos', icon: '🧲', title: 'انتقال إجباري', text: 'انقل منافسًا لخانة تختارها على اللوحة، وقواعد الخانة تتطبق طبيعي.', fx: { t: 'forceMove' } },
  { id: 'L19', deck: 'legend', group: 'chaos', icon: '🎲', title: 'النرد الذهبي', text: 'دور إضافي فوري واحد. ممنوع تلعبه جوه دور إضافي.', fx: { t: 'goldenDice' }, holdable: true },
  { id: 'L20', deck: 'legend', group: 'wealth', icon: '🎩', title: 'قعدة الباشا', text: 'البنك يكرمك بمكافأة استثنائية = 5 مرتبات كاملة.', fx: { t: 'bankBonus', salaryMult: 5 } },
  /* المجموعة السادسة: كروت 2027 الجديدة — حسام فوّضنا اختيار التعريفات (تيليجرام 55757531): «اختاروا الصح» */
  { id: 'L21', deck: 'legend', group: 'attack', icon: '🦅', title: 'عين الصقر', text: 'اكشف أسماء الكروت الأسطورية اللي في جيب منافس تختاره.', fx: { t: 'revealHand' }, holdable: true },
  { id: 'L22', deck: 'legend', group: 'shield', icon: '🕊️', title: 'ختم النجاة', text: 'سدد نصف قرضك دلوقتي، والباقي يتجمّد بلا فوايد لفتين.', fx: { t: 'debtGrace', dueRounds: 2 }, holdable: true },
  { id: 'L23', deck: 'legend', group: 'chaos', icon: '🎭', title: 'الكارت المجهول', text: 'أثر مخفي عشوائي من 8 (4 في صالحك و4 ضدك) بيتكشف لحظة اللعب.', fx: { t: 'mystery' }, holdable: true },
  { id: 'L24', deck: 'legend', group: 'chaos', icon: '🌑', title: 'الطريق المظلم', text: 'حركة منافس تختاره الجاية تبقى معكوسة (لورا) لرمية واحدة.', fx: { t: 'darkPath' }, holdable: true },
  { id: 'L25', deck: 'legend', group: 'estate', icon: '🏗️', title: 'مشروع العاصمة', text: 'مستوى بناء مجاني واحد على عقار مؤهل تملكه.', fx: { t: 'freeBuild', levels: 1 }, holdable: true },
  { id: 'L26', deck: 'legend', group: 'shield', icon: '🤝', title: 'سوق التحالفات', text: 'اتفاق تجاري بموافقة الطرفين: إيجار مخفّض 50% بينكما جولتين.', fx: { t: 'tradePact', rounds: 2 }, holdable: true },
  { id: 'L27', deck: 'legend', group: 'chaos', icon: '🌠', title: 'نيزك الفراعنة', text: 'حدث جماعي جولة كاملة: الإيجارات وتكاليف البناء -25% للجميع.', fx: { t: 'meteor', rentPct: -25, buildPct: -25, rounds: 1 }, holdable: true },
  { id: 'L28', deck: 'legend', group: 'attack', icon: '🗡️', title: 'خيانة الحلفاء', text: 'انهِ تحالفًا قائمًا تختاره وخد ربع مرتب من كل عضو فيه.', fx: { t: 'breakAlliance', salaryMultPerMember: 0.25 }, holdable: true },
  /* دفعة 1: الدروع والثروة (c01-c20 من cards50) */
  { id: 'c01', deck: 'legend', group: 'shield', icon: '🛡️', title: 'درع المرايا', text: 'اتسلّح: أول كارت عدائي يتوجّه ليك يتلاشى تمامًا، والدرع يتكسر.', fx: { t: 'armShield' }, holdable: true },
  { id: 'c02', deck: 'legend', group: 'shield', icon: '🐍', title: 'انتقام الكوبرا', text: 'اتسلّح: أول كارت عدائي ضدك يرتد على مهاجمه بنفس الأثر.', fx: { t: 'armCobra' }, holdable: true },
  { id: 'c03', deck: 'legend', group: 'shield', icon: '🃏', title: 'القدر المقلوب', text: 'اتسلّح: أول كارت فلوس ضدك ينقلب — المهاجم هو اللي يدفع بدلك.', fx: { t: 'armFate' }, holdable: true },
  { id: 'c05', deck: 'legend', group: 'shield', icon: '🔮', title: 'حرز الحماية', text: 'اتسلّح: أول إيجار تدفعه بعدها يتنصّف تلقائيًا.', fx: { t: 'armRentHalf' }, holdable: true },
  { id: 'c07', deck: 'legend', group: 'shield', icon: '⬛', title: 'الدرع الأسود', text: 'اتسلّح: تلغي أول هجوم عليك والمهاجم يدفع 5% من كاشه غرامة للبنك.', fx: { t: 'armBlack' }, holdable: true },
  { id: 'c08', deck: 'legend', group: 'shield', icon: '✨', title: 'الرد الذهبي', text: 'اتسلّح: أول غرامة فلوس ضدك ترتد على المهاجم بقيمة مضاعفة.', fx: { t: 'armGold' }, holdable: true },
  { id: 'c11', deck: 'legend', group: 'chaos', icon: '⚱️', title: 'التضحية الذهبية', text: 'ادفع 10% من كاشك: دور إضافي فوري وأول إيجار تدفعه يتنصّف.', fx: { t: 'goldenSacrifice' }, holdable: true },
  { id: 'c12', deck: 'legend', group: 'wealth', icon: '🎴', title: 'الكارت المزدوج', text: 'تأثيران إيجابيان عشوائيان في نفس اللحظة (مكافأة، أرباح، حصانة أو حرز).', fx: { t: 'doubleDraw' }, holdable: true },
  { id: 'c14', deck: 'legend', group: 'chaos', icon: '🎰', title: 'القمار الملكي', text: 'ارمِ النرد: 7 أو أكتر تاخد 15% من كاش أغنى منافس، وإلا تخسر 8% من كاشك.', fx: { t: 'royalGamble' }, holdable: true },
  { id: 'c15', deck: 'legend', group: 'chaos', icon: '😈', title: 'صفقة الشيطان', text: 'خد 3 مرتبات دلوقتي، وادفع 4% من كاشك للبنك في بداية كل جولة من الـ 3 الجايين.', fx: { t: 'devilDeal', rounds: 3 }, holdable: true },
  { id: 'c17', deck: 'legend', group: 'wealth', icon: '⛏️', title: 'منجم الذهب', text: 'مكافأة فورية: ربع مرتب عن كل عقار تملكه (بحد أقصى مرتبين).', fx: { t: 'assetBonus' }, holdable: true },
  { id: 'c19', deck: 'legend', group: 'wealth', icon: '👑', title: 'تاج الأرباح', text: 'إيجارات عقاراتك +15% لمدة جولتين كاملتين.', fx: { t: 'revenueBoost', pct: 15, rounds: 2 }, holdable: true },
  { id: 'c20', deck: 'legend', group: 'attack', icon: '⚖️', title: 'ضريبة الملوك', text: 'المحكمة تغرّم منافسًا تختاره 12% من كاشه لصالح البنك.', fx: { t: 'courtFine', pct: 12 }, holdable: true },
  /* دفعة 2: الحركة والتحكم والتحالفات (c21-c41 من cards50) */
  { id: 'c21', deck: 'legend', group: 'chaos', icon: '🌀', title: 'سرقة الدور', text: 'تاخد دور اللاعب التالي بدلًا منه: تلعب دور إضافي وهو يفوّت دوره (لو مش محبوس).', fx: { t: 'stealTurn' }, holdable: true },
  { id: 'c22', deck: 'legend', group: 'chaos', icon: '🔃', title: 'عكس الاتجاه', text: 'الحركة على اللوحة تنعكس للجميع جولة كاملة.', fx: { t: 'reverseDirection', rounds: 1 }, holdable: true },
  { id: 'c23', deck: 'legend', group: 'attack', icon: '💨', title: 'الرياح العكسية', text: 'ترجّع منافسًا تختاره 3 خانات لورا (قواعد الخانة لا تتطبق).', fx: { t: 'pushBack', tiles: 3 }, holdable: true },
  { id: 'c24', deck: 'legend', group: 'chaos', icon: '⏳', title: 'بوابة الزمن', text: 'تنتقل فورًا لخانة تختارها على اللوحة، وقواعدها تتطبق طبيعي.', fx: { t: 'teleportChoice' }, holdable: true },
  { id: 'c25', deck: 'legend', group: 'attack', icon: '🚔', title: 'السجن الملكي', text: 'ترسل منافسًا تختاره للسجن وفق قواعد اللعبة.', fx: { t: 'royalJail' }, holdable: true },
  { id: 'c28', deck: 'legend', group: 'attack', icon: '⏸️', title: 'تجميد الزمن', text: 'منافس تختاره يفوّت دوره القادم مرة واحدة.', fx: { t: 'skipTurn' }, holdable: true },
  { id: 'c29', deck: 'legend', group: 'chaos', icon: '🕳️', title: 'الممر السري', text: 'تنتقل لأقرب عقار غير مملوك ومؤهل، وقواعد الخانة تتطبق طبيعي.', fx: { t: 'secretPassage' }, holdable: true },
  { id: 'c30', deck: 'legend', group: 'chaos', icon: '🌪️', title: 'العاصفة الكبرى', text: 'كل اللاعبين يتقدمون 1-6 خانات (رمية لكل لاعب) وتتطبق قواعد الخانة عدا سحب الكروت.', fx: { t: 'storm', minTiles: 1, maxTiles: 6 }, holdable: true },
  { id: 'c31', deck: 'legend', group: 'shield', icon: '🤝', title: 'حلف الفراعنة', text: 'تحالف جولتين مع منافس تختاره (بموافقته): مفيش إيجار بينكم طوال المدة.', fx: { t: 'alliance', rounds: 2 }, holdable: true },
  { id: 'c32', deck: 'legend', group: 'wealth', icon: '📈', title: 'انقلاب السوق المصري', text: 'الإيجارات تتضاعف جولة كاملة، والبنك يغطّي أول إيجار مستحق عليك.', fx: { t: 'rentDouble', rounds: 1, coverFirstRent: true }, holdable: true },
  { id: 'c33', deck: 'legend', group: 'wealth', icon: '🌙', title: 'مدد الخير', text: 'قرض بلا فوايد = مرتب كامل، يتسدد تلقائيًا بعد 3 جولات.', fx: { t: 'freeLoan', salaryMult: 1, dueRounds: 3 }, holdable: true },
  { id: 'c38', deck: 'legend', group: 'attack', icon: '🏚️', title: 'انهيار العقارات', text: 'إيرادات الإيجار -30% جولة كاملة على الجميع عدا إنت.', fx: { t: 'rentCutGlobal', pct: 30, rounds: 1 }, holdable: true },
  { id: 'c41', deck: 'legend', group: 'attack', icon: '🐍', title: 'غضب الكوبرا', text: 'عاقب لاعبًا استهدفك بكارت عدائي قبل كده: غرامة 10% من كاشه للبنك.', fx: { t: 'retaliate', pct: 10 }, holdable: true },
  /* دفعة 3: الحصون واللعنات والتنين (c04-c50 من cards50) */
  { id: 'c04', deck: 'legend', group: 'attack', icon: '🔨', title: 'كاسر الحصانة', text: 'يلغي حصانة أو تجميد إيجار منافس تختاره ويمنع تجديدها جولتين.', fx: { t: 'immunityBreaker', rounds: 2 }, holdable: true },
  { id: 'c10', deck: 'legend', group: 'shield', icon: '🏰', title: 'حصن الفراعنة', text: 'اتحصّن: عقاراتك لا تُستهدف بأي كارت (مزاد، استحواذ، مصادرة، حريق) جولة كاملة.', fx: { t: 'estateFortress', rounds: 1 }, holdable: true },
  { id: 'c42', deck: 'legend', group: 'attack', icon: '⚰️', title: 'لعنة المقبرة', text: 'لعنة على منافس تختاره: ممنوع شراء وبناء وتداول جولة كاملة.', fx: { t: 'freeze', rounds: 1 }, holdable: true },
  { id: 'c43', deck: 'legend', group: 'chaos', icon: '🌌', title: 'بوابة العالم الآخر', text: 'تنقل منافسًا تختاره لخانة عشوائية على اللوحة (قواعد الخانة لا تتطبق).', fx: { t: 'randomTeleport' }, holdable: true },
  { id: 'c44', deck: 'legend', group: 'attack', icon: '🏛️', title: 'محكمة الآلهة', text: 'كل ديون منافس تختاره المعلّقة تستحق فورًا تحت رقابة البنك + غرامة 5% من كاشه.', fx: { t: 'debtAudit', finePct: 5 }, holdable: true },
  { id: 'c47', deck: 'legend', group: 'attack', icon: '🕸️', title: 'لعنة التاج', text: 'قيد على متصدر المباراة: ممنوع شراء وبناء وتداول جولة كاملة.', fx: { t: 'curseLeader', rounds: 1 }, holdable: true },
  { id: 'c48', deck: 'legend', group: 'shield', icon: '💛', title: 'تاج الملك', text: 'إيرادات إيجاراتك +20% جولتين، والكروت الأسطورية العادية (نادر/ملحمي) لا تصيبك.', fx: { t: 'royalCrown', pct: 20, rounds: 2 }, holdable: true },
  { id: 'c49', deck: 'legend', group: 'attack', icon: '🐉', title: 'غضب التنين', text: 'تخصم 10% من رصيد منافس تختاره وتاخد نص المبلغ لنفسك. لا يظهر إلا بعد زيارة التنين الملكي.', fx: { t: 'dragonWrath', pct: 10, keepShare: 0.5 }, holdable: true },
  { id: 'c50', deck: 'legend', group: 'chaos', icon: '👑', title: 'الزعيم: التنين الملكي', text: 'حدث عالمي نادر: الإيجارات مضاعفة، والبيع والتداول متوقفان، والحصانات معطّلة — جولة كاملة.', fx: { t: 'royalDragon', rounds: 1 } },
];

/** درجات الندرة: تؤثر على الشكل والصوت فقط (مفيش تغيير في القواعد) */
export type Rarity = 'rare' | 'epic' | 'legendary' | 'dark';
export const LEGEND_RARITY: Record<string, Rarity> = {
  L2: 'rare', L11: 'rare', L15: 'rare', L16: 'rare', L19: 'rare',
  L1: 'epic', L6: 'epic', L7: 'epic', L9: 'epic', L12: 'epic', L13: 'epic', L17: 'epic',
  L4: 'legendary', L10: 'legendary', L18: 'legendary', L20: 'legendary',
  L3: 'dark', L5: 'dark', L8: 'dark', L14: 'dark',
  L21: 'rare', L22: 'rare', L26: 'epic',
  L23: 'legendary', L25: 'legendary', L27: 'legendary',
  L24: 'dark', L28: 'dark',
  c01: 'epic', c02: 'epic', c03: 'rare', c05: 'rare', c07: 'dark', c08: 'epic',
  c11: 'epic', c12: 'rare', c14: 'epic', c15: 'dark', c17: 'rare', c19: 'rare', c20: 'legendary',
  c21: 'legendary', c22: 'epic', c23: 'rare', c24: 'legendary', c25: 'epic', c28: 'legendary',
  c29: 'rare', c30: 'epic', c31: 'epic', c32: 'legendary', c33: 'rare', c38: 'dark', c41: 'legendary',
  c04: 'epic', c10: 'epic', c42: 'dark', c43: 'legendary', c44: 'dark', c47: 'legendary', c48: 'legendary', c49: 'dark',
};
export const RARITY_META: Record<Rarity, { name: string; badge: string; color: string; hue: number }> = {
  rare: { name: 'نادر', badge: '⭐', color: '#4aa8ff', hue: 200 },
  epic: { name: 'ملحمي', badge: '🌟', color: '#b46bff', hue: 275 },
  legendary: { name: 'أسطوري', badge: '👑', color: '#ffc83a', hue: 45 },
  dark: { name: 'أسطوري مظلم', badge: '🖤', color: '#ff2d55', hue: 345 },
};
export const rarityOf = (id: string): Rarity => LEGEND_RARITY[id] ?? 'legendary';

/** اللون الداخلي لكل كارت أسطوري — التصميم الأسود الفاخر ثابت، واللون بيميّز كل كارت */
export const LEGEND_COLORS: Record<string, string> = {
  L1: '#E9C25B', L2: '#4ade80', L3: '#f87171', L4: '#a78bfa', L5: '#fb923c',
  L6: '#67e8f9', L7: '#fb7185', L8: '#cbd5e1', L9: '#fbbf24', L10: '#818cf8',
  L11: '#34d399', L12: '#e8a87c', L13: '#2dd4bf', L14: '#f97316', L15: '#38bdf8',
  L16: '#a3e635', L17: '#f472b6', L18: '#e879f9', L19: '#fde047', L20: '#c084fc',
  c01: '#7dd3fc', c02: '#4ade80', c03: '#c4b5fd', c05: '#f0abfc', c07: '#64748b', c08: '#fbbf24',
  c11: '#f59e0b', c12: '#34d399', c14: '#fb7185', c15: '#ef4444', c17: '#facc15', c19: '#fde68a', c20: '#93c5fd',
  c21: '#22d3ee', c22: '#818cf8', c23: '#7dd3fc', c24: '#e879f9', c25: '#94a3b8', c28: '#38bdf8',
  c29: '#a3e635', c30: '#67e8f9', c31: '#4ade80', c32: '#fbbf24', c33: '#fda4af', c38: '#78716c', c41: '#84cc16',
  c04: '#fb923c', c10: '#d6b25e', c42: '#57534e', c43: '#c084fc', c44: '#f43f5e', c47: '#a78bfa', c48: '#fde047', c49: '#dc2626', c50: '#f5d76e',
};

/** الكروت المفعّلة حاليًا في كومة السحب (الفورية أولًا؛ المستهدفة والمحتفظ بها تتفعّل مع واجهتها) */
/* التصميم القديم للكروت الأسطورية (webp المسطّح) اتحذف — الكروت كلها بتترسم بالتصميم ثلاثي الأبعاد */

/* الكروت المتقاعدة من السحب (خطة الـ 50): الكود باقٍ للحفظ والتوافق لكنها خارج الكومة */
export const LEGEND_RETIRED: ReadonlySet<string> = new Set(['L3', 'L5', 'L6', 'L7', 'L8', 'L10', 'L14', 'L17']);
export const LEGEND_ENABLED: ReadonlySet<string> = new Set(['L1', 'L2', 'L4', 'L9', 'L11', 'L12', 'L13', 'L15', 'L16', 'L18', 'L19', 'L20', 'L21', 'L22', 'L23', 'L24', 'L25', 'L26', 'L27', 'L28', 'c01', 'c02', 'c03', 'c04', 'c05', 'c07', 'c08', 'c10', 'c11', 'c12', 'c14', 'c15', 'c17', 'c19', 'c20', 'c21', 'c22', 'c23', 'c24', 'c25', 'c28', 'c29', 'c30', 'c31', 'c32', 'c33', 'c38', 'c41', 'c42', 'c43', 'c44', 'c47', 'c48', 'c49']);
