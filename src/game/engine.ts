import { CARDS, CHARS, JAIL_FEE, LEVEL_NAMES, JAIL_MAX_TRIES, LEGEND_CARDS, LEGEND_CHANCE, LEGEND_ENABLED, LOAN_INTEREST_PCT, MAX_LEVEL, N, RENT_GROWTH_PCT, RENT_MULT, RENT_TAX_PCT, buildCost, charOf, fmt, fmtNum, rarityOf } from './data';
import type { LegendFx } from './data';
import type { LegendDef } from './data';
import type { CardDef, CharId, GroupId, Mood, Tile } from './data';
import { DEFAULT_COUNTRY_ID, countryOf } from './countries';
import type { Country } from './countries';
import { saveMatch, clearSave } from './save';
import type { MatchSave, SavedProp, SavedLedgerEntry } from './save';
import { BOT_AI } from './modes';
import type { BotLevel, GameMode, SeatConfig } from './modes';
import { sfx } from './sfx';
import { currentCardReading, stopCardReading } from './cardVoice';
import { voice } from './voice';
import { auctionCues } from './voice-plan';
import { speedFactor } from './prefs';

export interface Settings {
  humanId: CharId;
  rounds: number;
  installments: boolean;
  auctions: boolean;
  startCash: number;
  /** مهلة المحكمة بالجولات قبل الإفلاس التلقائي — الافتراضي 2 */
  courtGrace?: number;
  /** نمط النهاية: جولات محددة (أعلى صافي ثروة يكسب) أو مفتوح حتى الإفلاس — الافتراضي timed */
  endMode?: 'timed' | 'open';
  /** نمط اللعب — افتراضيًا "ضد الكمبيوتر" للحفاظ على السلوك القديم */
  mode?: GameMode;
  /** مقاعد اللاعبين (2 إلى 4). لو مش موجودة يتم استخدام الوضع القديم: أنت + 3 بوتات */
  seats?: SeatConfig[];
  /** مستوى ذكاء الكمبيوتر الافتراضي */
  botLevel?: BotLevel;
  /** كود الغرفة في نمط الأونلاين */
  roomCode?: string;
  /** الدولة المختارة (معرّف من src/game/countries.ts) — الافتراضي مصر */
  countryId?: string;
  /** استئناف مباراة محفوظة */
  resume?: MatchSave | null;
  /** الأحداث الاقتصادية بين الجولات — الافتراضي شغال */
  events?: boolean;
  /** ضريبة إيجار متغيرة (حسب الحدث) — الافتراضي شغال، والأساس RENT_TAX_PCT */
  rentTax?: boolean;
  /** القروض بضمان عقار — الافتراضي شغال (قرض واحد، فايدة LOAN_INTEREST_PCT% كل لفة) */
  loans?: boolean;
  /** التحالفات بين اللاعبين — الافتراضي مقفول */
  alliances?: boolean;
  /** تصاعد الإيجار: نسبة زيادة تراكمية كل جولة (مثلا 7 = الإيجار ×1.07 كل جولة) — الافتراضي RENT_GROWTH_PCT */
  rentGrowthPct?: number;
}
export interface Player {
  idx: number;
  id: CharId;
  name: string;
  color: string;
  human: boolean;
  money: number;
  pos: number;
  skip: number;
  /** محبوس في السجن */
  inJail?: boolean;
  /** عدد محاولات الخروج الفاشلة (رمي دبل) */
  jailTries?: number;
  /** كروت خروج من السجن في الإيد */
  jailFree?: number;
  /** مجمّد بكارت «تجميد الثروة»: جولات متبقية بلا شراء ولا بناء ولا تداول ولا مزاد (الإيجار وتسوية الديون شغالين) */
  frozen?: number;
  /** تحت «مصادرة الأرباح»: إيجارات عقاراته تروح للاعب `to` — العداد ينقص مع كل جولة جديدة */
  seizeTo?: { to: number; left: number };
  /** «الحصانة الملكية»: جولات متبقية بلا إيجارات ولا ضرائب مؤهلة */
  immune?: number;
  /** «تجميد الإيجار»: جولات متبقية محدش يحصل إيجار منه */
  rentFreeze?: number;
  /** «عودة من الإفلاس» اتلعبت قبل كده في الماتش ده (مرة واحدة) */
  rescued?: boolean;
  /** كروت أسطورية محفوظة في الجيب (تتلعب في دور صاحبها) */
  held?: string[];
  /** «النرد الذهبي»: دور إضافي فوري بعد الدور الحالي */
  extraTurn?: boolean;
  /** «الطريق المظلم»: رمية الحركة الجاية معكوسة (للخلف) */
  reverseNext?: boolean;
  /** «ختم النجاة»: لفات تجميد فايدة القرض المتبقية */
  loanGrace?: number;
  /** كروت الدفاع المسلّحة (c01-c08): أرقام الكروت المفعّلة — بتتستهلك عند أول هجوم مؤهل */
  armed?: string[];
  /** «صفقة الشيطان»: جولات متبقية من خصم 4% من الكاش */
  devilDue?: number;
  /** «تاج الأرباح»: جولات متبقية من إيجارات +15% */
  rentBoost?: number;
  /** «التضحية الذهبية»: أول إيجار يدفعه يتنصّف */
  sacrifice?: boolean;
  /** «انقلاب السوق المصري»: البنك يغطّي أول إيجار مستحق عليه */
  rentCover?: boolean;
  /** «مدد الخير»: قرض بلا فوايد يتسدد تلقائيًا عند نهاية المدة */
  freeLoan?: { amount: number; left: number };
  /** آخر لاعب استهدفه بكارت عدائي (لـ «غضب الكوبرا») */
  lastAttacker?: number;
  /** «كاسر الحصانة»: جولات متبقية ممنوع فيها تجديد الحصانة/تجميد الإيجار */
  immuneBlock?: number;
  /** «حصن الفراعنة»: جولات متبقية عقاراته لا تُستهدف بكروت (مزاد، عرض شراء، صيانة، مصادرة) */
  fortress?: number;
  /** «تاج الملك»: +pct% على إيجاراته + صد الكروت العدائية (نادر/ملحمي) */
  crown?: { pct: number; left: number } | null;
  bankrupt: boolean;
  /** تحت المحكمة: دين مستحق + مهلة بالجولات قبل الإفلاس التلقائي */
  court?: { creditor: number | null; amount: number; left: number };
  /** قرض بضمان عقار: المبلغ المستحق حاليًا (بيزيد 10% كل لفة) */
  loan?: { owed: number } | null;
  /** مستوى ذكاء الكمبيوتر (للاعبين الآليين فقط) */
  level?: BotLevel;
  /** وسم يظهر بجانب الاسم (لاعب 2 / كمبيوتر 1 …) */
  label?: string;
}
export interface PropState {
  owner: number | null;
  level: number;
  debt: { left: number; amount: number } | null;
  /** العقار مرهون للبنك → لا إيجار ولا بناء */
  mortgaged?: boolean;
}
export interface AuctionState {
  tile: number;
  trigger: number;
  start: number;
  bid: number;
  bidder: number | null;
  withdrawn: boolean[];
  timeLeft: number;
  maxTime: number;
  status: 'live' | 'sold' | 'nosale';
  message: string;
  bids: number;
}
export interface NoticeCard { icon: string; title: string; reason: string; amount?: number; sign?: '+' | '-'; who?: string }
export interface ToastItem { id: number; text: string; kind: 'info' | 'good' | 'bad' | 'warn'; card?: NoticeCard }
export interface PopItem { id: number; pid: number; tile: number; amount: number }
export type Popup = { type: 'buy'; tile: number; deadline: number } | { type: 'build'; tile: number } | { type: 'jail'; tries: number; fee: number; canPay: boolean; hasCard: boolean } | { type: 'trade'; offer: TradeOffer } | null;
export type Phase = 'idle' | 'awaitRoll' | 'rolling' | 'moving' | 'landing' | 'decision' | 'auction' | 'card' | 'over';
export type BuyChoice = 'cash' | 'install' | 'auction' | 'close' | 'timeout';
export type JailChoice = 'pay' | 'card' | 'roll';
/** أكشن لاعب عن بُعد (مزامنة الأونلاين — مضيف موثوق). المضيف يتحقق من الدور/الملكية قبل التنفيذ */
export type RemoteAction =
  | { type: 'roll' }
  | { type: 'buy' } | { type: 'install' } | { type: 'declineBuy' } | { type: 'chooseAuction' }
  | { type: 'auctionBid'; amount?: number }
  | { type: 'build' } | { type: 'declineBuild' }
  | { type: 'jailPay' } | { type: 'jailCard' } | { type: 'jailRoll' }
  | { type: 'closeCard' }
  | { type: 'tradeRespond'; accept: boolean } | { type: 'tradeCancel' }
  | { type: 'pickTarget'; target: number }
  | { type: 'pickTile'; tile: number }
  | { type: 'playHeld'; cardId: string }
  | { type: 'manage'; op: 'mortgage' | 'unmortgage' | 'sellBuilding'; tile: number }
  | { type: 'manage'; op: 'takeLoan' | 'repayLoan' | 'payoffDebt'; tile?: number; amount?: number };
/** عرض تداول: `from` بيدّي give (+giveCash) ويستلم want (+wantCash) من `to` */
export interface TradeOffer { from: number; to: number; give: number[]; want: number[]; giveCash: number; wantCash: number }
export interface TradeMsg { from: number; kind: 'offer' | 'counter' | 'accept' | 'reject'; offer: TradeOffer | null; line: string }
export interface TradeThread { partner: number; thread: TradeMsg[]; thinking: boolean; pending: TradeOffer | null; done: null | 'accepted' | 'rejected' | 'closed'; rounds: number }
export type TradeResult = 'accepted' | 'rejected' | 'pending' | 'invalid';

export interface State {
  players: Player[];
  props: Record<number, PropState>;
  round: number;
  total: number;
  turn: number;
  phase: Phase;
  dice: [number, number] | null;
  rollId: number;
  showDice: boolean;
  paused: boolean;
  popup: Popup;
  trade: TradeThread | null;
  auction: AuctionState | null;
  card: { card: CardDef | LegendDef; id: number } | null;
  /** كارت أسطوري بيستنى صاحبه يختار هدفًا: منافس (القائمة) أو خانة على اللوحة — عابر، لا يُحفظ */
  targeting: { id: number; cardId: string; who: number; kind: 'opponent' | 'tile'; victim?: number } | null;
  /** كومة الكروت الأسطورية المخلوطة (بدون إرجاع) + آخر كارت اتسحب لمنع التكرار المتتالي */
  legendBag: string[];
  legendLast: string | null;
  toasts: ToastItem[];
  log: ToastItem[];
  pops: PopItem[];
  mood: Record<number, Mood>;
  fx: { id: number; tile: number; color: string }[];
  moving: number | null;
  banner: { id: number; text: string; idx: number } | null;
  /** احتفال اكتمال مجموعة لون: يُضيء كل بلاطات المجموعة لثوانٍ */
  groupCele: { id: number; group: GroupId; idx: number } | null;
  ranking: number[];
  /** تأثيرات إيجار نشطة على مجموعات (طفرة/انهيار) */
  marks: Partial<Record<GroupId, { mult: number; left: number }>>;
  /** حدث اقتصادي بيظهر على الشاشة */
  event: { id: number; icon: string; title: string; text: string; kind: 'good' | 'bad' | 'info' } | null;
  /** دفتر المعاملات: كل عملية فلوس/ملكية (الأحدث أولًا) */
  ledger: SavedLedgerEntry[];
  /** ضريبة الإيجار الحالية بالنسبة المئوية (2-8) — بتتغير مع كل حدث اقتصادي */
  rentTaxRate: number;
  /** التحالفات النشطة: أزواج فهارس لاعبين [أصغر، أكبر] — مفيش إيجار بينهم */
  alliances: number[][];
  /** اتفاقات «سوق التحالفات»: إيجار مخفّض 50% بين الطرفين لعدد جولات */
  pacts: { a: number; b: number; left: number }[];
  /** «نيزك الفراعنة»: جولات متبقية بتخفيض 25% على الإيجارات وتكاليف البناء للجميع */
  meteor: number;
  /** «عكس الاتجاه»: جولات متبقية والحركة معكوسة للجميع */
  reverseDir: number;
  /** «انقلاب السوق المصري»: جولات متبقية والإيجارات مضاعفة */
  rentDouble: number;
  /** «انهيار العقارات»: إيجارات الملاك -pct% عدا exempt */
  rentCut: { pct: number; left: number; exempt: number } | null;
  /** تحالفات «حلف الفراعنة» المؤقتة: بلا إيجار بين الطرفين لعدد جولات */
  allyExp: { a: number; b: number; left: number }[];
  /** «الزعيم: التنين الملكي»: جولات متبقية — إيجارات مضاعفة، بيع وتداول موقوفان، حصانات معطّلة */
  dragon: { left: number } | null;
  /** زار التنين المباراة دي بالفعل (مرة واحدة في الماتش + بيفتح كارت «غضب التنين» في الكومة) */
  dragonHappened: boolean;
}

const STOP = new Error('stopped');
/** الكروت الموجّهة العدائية: بتتسجّل لـ «غضب الكوبرا» وبتتعترضها الدروع المسلّحة */
const HOSTILE_FX = new Set(['revealHand', 'darkPath', 'breakAlliance', 'courtFine', 'pushBack', 'royalJail', 'skipTurn', 'retaliate', 'stealTurn', 'freeze', 'immunityBreaker', 'randomTeleport', 'debtAudit', 'dragonWrath', 'curseLeader']);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const roundTo = (v: number, step: number) => Math.round(v / step) * step;

const TRADING_ON = true;
export class Engine {
  s: State;
  version = 0;
  /** الدولة المختارة ولوحتها الخاصة */
  readonly country: Country;
  readonly board: Tile[];
  readonly economy: Country['economy'];
  /** أصغر وحدة نقدية في عملة الدولة */
  readonly step: number;
  /** معامل تحويل المبالغ الثابتة من عملة مصر المرجعية إلى عملة الدولة */
  private readonly scale: number;
  private subs = new Set<() => void>();
  private alive = true;
  private timers = new Set<number>();
  /* ---------- مؤقتات قابلة للإيقاف المؤقت: الوقت بيعدّ بس لما اللعبة مش متوقفة ---------- */
  private tm = new Map<number, { left: number; fn: () => void }>();
  private tmSeq = 1;
  private tick: ReturnType<typeof setInterval> | null = null;
  private tickAt = 0;
  paused = false;
  private pausedAt = 0;
  private setT(fn: () => void, ms: number): number {
    const id = this.tmSeq++;
    this.tm.set(id, { left: Math.max(0, ms), fn });
    if (!this.tick) {
      this.tickAt = Date.now();
      this.tick = setInterval(() => {
        const now = Date.now(); const dt = now - this.tickAt; this.tickAt = now;
        if (this.paused) return;
        for (const [k, t] of Array.from(this.tm)) {
          if (!this.tm.has(k)) continue;
          t.left -= dt;
          if (t.left <= 0) { this.tm.delete(k); t.fn(); }
        }
        if (!this.tm.size && this.tick) { clearInterval(this.tick); this.tick = null; }
      }, 40);
    }
    return id;
  }
  private clearT(id: number | null | undefined) { if (id != null) this.tm.delete(id); }
  /** إيقاف مؤقت: كل المؤقتات (والمزاد والصوت) بتقف مكانها */
  pause() {
    if (this.paused || this.s.phase === 'over') return;
    this.paused = true; this.s.paused = true; this.pausedAt = Date.now();
    voice.pause(); sfx.pause();
    this.emit();
  }
  /** استئناف: كل حاجة تكمل من نفس النقطة */
  resume() {
    if (!this.paused) return;
    const gap = Date.now() - this.pausedAt;
    this.paused = false; this.s.paused = false;
    this.tickAt = Date.now();
    const pop = this.s.popup;
    if (pop && pop.type === 'buy') pop.deadline += gap; // عدّاد قرار الشراء ميتأثرش بالوقفة
    voice.resume(); sfx.resume();
    this.emit();
  }
  togglePause() { if (this.paused) this.resume(); else this.pause(); }
  /** إيقاف فتح الإعدادات: اللعبة تتجمد وكل الأصوات تتلاشى وتقف (مش بتكمل بعد الرجوع). بيرجع true لو فعلاً وقّف */
  quietPause(): boolean {
    if (this.paused || this.s.phase === 'over') return false;
    this.paused = true; this.s.paused = true; this.pausedAt = Date.now();
    voice.fadeStop(); sfx.fadePause();
    this.emit();
    return true;
  }
  private uid = 1;
  private res: {
    roll?: () => void;
    buy?: (c: BuyChoice) => void;
    card?: () => void;
    target?: (t: number | null) => void;
    tile?: (t: number | null) => void;
    build?: (b: boolean) => void;
    jail?: (c: JailChoice) => void;
    trade?: (accept: boolean) => void;
    result?: () => void;
  } = {};
  private moodTimers: Record<number, number> = {};
  private auctionTimer: ReturnType<typeof setInterval> | null = null;
  /** من هم داخل الحجز/الزحمة الآن — لتشغيل صوت الخروج عند الخروج الفعلي فقط (لا يُحفظ) */
  private jailed = new Set<number>();
  /** معرّفات الكروت اللي اتطبقت فعلًا — بتمنع تطبيق نفس الكارت مرتين */
  private appliedCards = new Set<number>();
  /** من زايد فعلًا في المزاد الحالي — جملة الخسارة لهؤلاء فقط (لا يُحفظ) */
  private auctionBidders = new Set<number>();
  private decisionTimer: number | null = null;
  /** آخر جولة عرض فيها كل بوت تداول — وعروض اترفضت (عشان مايكررش) */
  private tradeLast = new Map<number, number>();
  private tradeRefused = new Map<string, number>();

  constructor(public settings: Settings) {
    const resume = settings.resume ?? null;
    this.country = countryOf(resume?.countryId ?? settings.countryId ?? DEFAULT_COUNTRY_ID);
    this.board = this.country.board;
    this.economy = this.country.economy;
    this.step = this.country.economy.step;
    this.scale = this.country.economy.startingBalance / 15_000_000;

    const seats = settings.seats && settings.seats.length >= 2 ? settings.seats.slice(0, 8) : null;
    let players: Player[];
    if (seats) {
      const used = new Set<CharId>();
      players = seats.map((seat, idx) => {
        // ضمان عدم تكرار الشخصيات داخل المباراة
        let id = seat.id;
        if (used.has(id) && !seat.color) {
          const free = CHARS.map((c) => c.id).find((c) => !used.has(c));
          if (free) id = free;
        }
        used.add(id);
        const c = charOf(id);
        /* اسم مخصوص من اللاعب (تسمية الشاشة) يغلب اسم الشخصية في كل العرض */
        const custom = seat.label && !/^(أنت|لاعب \d+|كمبيوتر \d+)$/.test(seat.label);
        return {
          idx, id: c.id, name: custom ? seat.label! : c.name, color: seat.color ?? c.color, human: seat.kind === 'human',
          money: settings.startCash, pos: 0, skip: 0, bankrupt: false,
          level: seat.kind === 'bot' ? seat.level ?? settings.botLevel ?? 'medium' : undefined,
          label: seat.label,
        };
      });
    } else {
      // الوضع القديم: أنت + 3 لاعبين آليين بنفس ترتيب الشخصيات
      const hi = CHARS.findIndex((c) => c.id === settings.humanId);
      const order = [...CHARS.slice(hi), ...CHARS.slice(0, hi)];
      players = order.map((c, idx) => ({
        idx, id: c.id, name: c.name, color: c.color, human: c.id === settings.humanId,
        money: settings.startCash, pos: 0, skip: 0, bankrupt: false,
        level: c.id === settings.humanId ? undefined : settings.botLevel ?? 'medium',
      }));
    }
    const props: Record<number, PropState> = {};
    this.board.forEach((t) => { if (t.kind === 'prop') props[t.i] = { owner: null, level: 0, debt: null }; });
    this.s = {
      players, props, round: 1, total: settings.rounds, turn: 0, phase: 'idle',
      dice: null, rollId: 0, showDice: false, paused: false, popup: null, trade: null, auction: null, card: null,
      toasts: [], log: [], pops: [], mood: {}, fx: [], moving: null, banner: null, groupCele: null, ranking: [], marks: {}, event: null, ledger: [], rentTaxRate: RENT_TAX_PCT, alliances: [], pacts: [], meteor: 0, reverseDir: 0, rentDouble: 0, rentCut: null, allyExp: [], legendBag: [], legendLast: null, targeting: null, dragon: null, dragonHappened: false,
    };
    if (resume) this.restore(resume);
  }

  /** استعادة مباراة محفوظة على نفس الدولة واللوحة */
  private restore(r: MatchSave) {
    const sameSize = Array.isArray(r.players) && r.players.length >= 2 && r.players.length <= 8;
    if (sameSize) {
      this.s.players = r.players.map((p, idx) => ({
        idx, id: p.id, name: p.name, color: p.color, human: !!p.human,
        money: Number(p.money) || 0, pos: Number(p.pos) || 0,
        skip: Number(p.skip) || 0, inJail: !!p.inJail, jailTries: Number(p.jailTries) || 0, jailFree: Number(p.jailFree) || 0,
        bankrupt: !!p.bankrupt, level: p.level, label: p.label,
        court: p.court && p.court.amount > 0 && p.court.left > 0 ? { creditor: p.court.creditor ?? null, amount: p.court.amount, left: p.court.left } : undefined,
        loan: p.loan && p.loan.owed > 0 ? { owed: p.loan.owed } : null,
        frozen: Number((p as { frozen?: number }).frozen) || undefined,
        seizeTo: (p as { seizeTo?: { to: number; left: number } }).seizeTo,
        immune: Number((p as { immune?: number }).immune) || undefined,
        rentFreeze: Number((p as { rentFreeze?: number }).rentFreeze) || undefined,
        rescued: !!(p as { rescued?: boolean }).rescued,
        reverseNext: !!(p as { reverseNext?: boolean }).reverseNext || undefined,
        loanGrace: Number((p as { loanGrace?: number }).loanGrace) || undefined,
        armed: Array.isArray((p as { armed?: string[] }).armed) ? ((p as { armed?: string[] }).armed as string[]).filter((id) => typeof id === 'string') : undefined,
        devilDue: Number((p as { devilDue?: number }).devilDue) || undefined,
        rentBoost: Number((p as { rentBoost?: number }).rentBoost) || undefined,
        sacrifice: !!(p as { sacrifice?: boolean }).sacrifice || undefined,
        rentCover: !!(p as { rentCover?: boolean }).rentCover || undefined,
        freeLoan: (p as { freeLoan?: { amount: number; left: number } }).freeLoan,
        lastAttacker: typeof (p as { lastAttacker?: number }).lastAttacker === 'number' ? (p as { lastAttacker?: number }).lastAttacker : undefined,
        immuneBlock: Number((p as { immuneBlock?: number }).immuneBlock) || undefined,
        fortress: Number((p as { fortress?: number }).fortress) || undefined,
        crown: (p as { crown?: { pct: number; left: number } | null }).crown ?? null,
        held: Array.isArray((p as { held?: string[] }).held) ? ((p as { held?: string[] }).held as string[]).filter((id) => typeof id === 'string') : undefined,
      }));
    }
    this.s.players.forEach((pp) => { if (pp.skip > 0 || pp.inJail) this.jailed.add(pp.idx); });
    Object.entries(r.props || {}).forEach(([k, v]) => {
      const i = Number(k);
      if (!this.s.props[i]) return; // عقار غير موجود في هذه اللوحة → يُتجاهل بأمان
      const sp = v as SavedProp;
      const owner = sp.owner !== null && sp.owner >= 0 && sp.owner < this.s.players.length ? sp.owner : null;
      this.s.props[i] = {
        owner,
        level: Math.max(0, Math.min(MAX_LEVEL, Number(sp.level) || 0)),
        debt: sp.debt && sp.debt.left > 0 ? { left: sp.debt.left, amount: sp.debt.amount } : null,
        mortgaged: !!sp.mortgaged,
      };
    });
    this.s.round = Math.max(1, Math.min(r.round || 1, r.total || this.s.total));
    this.s.total = r.total || this.s.total;
    this.s.turn = Math.min(Math.max(0, r.turn || 0), this.s.players.length - 1);
    this.s.marks = r.marks && typeof r.marks === 'object' ? (r.marks as State['marks']) : {};
    this.s.ledger = Array.isArray(r.ledger) ? r.ledger.filter((en) => en && typeof en.amount === 'number').slice(0, 120) : [];
    if (typeof r.rentTaxRate === 'number' && r.rentTaxRate >= 2 && r.rentTaxRate <= 8) this.s.rentTaxRate = Math.round(r.rentTaxRate);
    this.s.alliances = Array.isArray(r.alliances)
      ? r.alliances.filter((p) => Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === 'number' && x >= 0 && x < this.s.players.length) && p[0] !== p[1]).map(([a, b]) => [Math.min(a, b), Math.max(a, b)])
      : [];
    const rp = (r as { pacts?: { a: number; b: number; left: number }[] }).pacts;
    this.s.pacts = Array.isArray(rp)
      ? rp.filter((q) => q && typeof q.a === 'number' && typeof q.b === 'number' && q.a !== q.b && q.left > 0 && q.a < this.s.players.length && q.b < this.s.players.length).map((q) => ({ a: q.a, b: q.b, left: Math.min(9, Math.round(q.left)) }))
      : [];
    this.s.meteor = Math.max(0, Math.min(9, Math.round(Number((r as { meteor?: number }).meteor) || 0)));
    this.s.reverseDir = Math.max(0, Math.min(9, Math.round(Number((r as { reverseDir?: number }).reverseDir) || 0)));
    this.s.rentDouble = Math.max(0, Math.min(9, Math.round(Number((r as { rentDouble?: number }).rentDouble) || 0)));
    const rc = (r as { rentCut?: { pct: number; left: number; exempt: number } | null }).rentCut;
    this.s.rentCut = rc && typeof rc.pct === 'number' && rc.left > 0 ? { pct: rc.pct, left: Math.min(9, Math.round(rc.left)), exempt: rc.exempt } : null;
    const ax = (r as { allyExp?: { a: number; b: number; left: number }[] }).allyExp;
    this.s.allyExp = Array.isArray(ax)
      ? ax.filter((q) => q && typeof q.a === 'number' && typeof q.b === 'number' && q.a !== q.b && q.left > 0 && q.a < this.s.players.length && q.b < this.s.players.length).map((q) => ({ a: Math.min(q.a, q.b), b: Math.max(q.a, q.b), left: Math.min(9, Math.round(q.left)) }))
      : [];
    const dr = (r as { dragon?: { left: number } | null }).dragon;
    this.s.dragon = dr && typeof dr.left === 'number' && dr.left > 0 ? { left: Math.min(9, Math.round(dr.left)) } : null;
    this.s.dragonHappened = !!(r as { dragonHappened?: boolean }).dragonHappened;
  }

  /** لقطة قابلة للحفظ (بدون مؤقتات أو حالة واجهة) */
  snapshot(): Omit<MatchSave, 'v' | 'savedAt'> {
    const props: Record<string, SavedProp> = {};
    Object.entries(this.s.props).forEach(([k, v]) => { props[k] = { ...v }; });
    return {
      countryId: this.country.id,
      currencyCode: this.country.currency.code,
      settings: {
        humanId: this.settings.humanId, rounds: this.settings.rounds,
        installments: this.settings.installments, auctions: this.settings.auctions,
        startCash: this.settings.startCash, mode: this.settings.mode, seats: this.settings.seats,
        botLevel: this.settings.botLevel, roomCode: this.settings.roomCode,
        courtGrace: this.settings.courtGrace, endMode: this.settings.endMode,
        events: this.settings.events, rentTax: this.settings.rentTax,
        loans: this.settings.loans, alliances: this.settings.alliances,
        rentGrowthPct: this.settings.rentGrowthPct,
      },
      players: this.s.players.map((p) => ({ ...p })),
      props,
      round: this.s.round,
      total: this.s.total,
      turn: this.s.turn,
      marks: { ...this.s.marks },
      ledger: this.s.ledger.slice(0, 60),
      rentTaxRate: this.s.rentTaxRate,
      alliances: this.s.alliances.map((p) => [...p]),
      pacts: this.s.pacts.map((q) => ({ ...q })),
      meteor: this.s.meteor,
      reverseDir: this.s.reverseDir,
      rentDouble: this.s.rentDouble,
      rentCut: this.s.rentCut ? { ...this.s.rentCut } : null,
      allyExp: this.s.allyExp.map((q) => ({ ...q })),
      dragon: this.s.dragon ? { ...this.s.dragon } : null,
      dragonHappened: this.s.dragonHappened,
    };
  }

  /** حفظ تلقائي بعد كل تغيير مهم */
  persist() {
    if (this.s.phase === 'over') { clearSave(); return; }
    saveMatch(this.snapshot());
  }

  /** لقطة الحالة الكاملة للمزامنة الأونلاين (JSON نقي بلا دوال — تُبث للضيوف) */
  syncSnapshot(): State {
    return JSON.parse(JSON.stringify(this.s)) as State;
  }

  /**
   * تنفيذ أكشن لاعب عن بُعد على محرك المضيف.
   * يتحقق أن الأكشن من صاحب الدور (لأكشنات الدور) أو من مالك العقار (للإدارة) قبل التنفيذ.
   * يرجع true لو الأكشن اتنفّذ.
   */
  applyRemote(seat: number, a: RemoteAction): boolean {
    // المضيف مقفول على مقعده، فواجهة الأكشنات (roll/chooseBuy/...) بترفض أي دور مش بتاعه.
    // بنفتح القفل على مقعد صاحب الأكشن طول التنفيذ بس، وبعدها نرجّعه.
    const prevLock = this.seatLock;
    this.seatLock = seat;
    try { return this.applyRemoteChecked(seat, a); } finally { this.seatLock = prevLock; }
  }
  private applyRemoteChecked(seat: number, a: RemoteAction): boolean {
    const p = this.s.players[seat];
    if (!p || p.bankrupt || this.s.phase === 'over') return false;
    const myTurn = this.s.turn === seat;
    const pop = this.s.popup;
    switch (a.type) {
      case 'roll':
        if (!myTurn || this.s.phase !== 'awaitRoll') return false;
        this.roll(); return true;
      case 'buy':
        if (!myTurn || pop?.type !== 'buy') return false;
        this.chooseBuy('cash'); return true;
      case 'install':
        if (!myTurn || pop?.type !== 'buy') return false;
        this.chooseBuy('install'); return true;
      case 'chooseAuction':
        if (!myTurn || pop?.type !== 'buy') return false;
        this.chooseBuy('auction'); return true;
      case 'declineBuy':
        if (!myTurn || pop?.type !== 'buy') return false;
        this.chooseBuy('close'); return true;
      case 'auctionBid': {
        const au = this.s.auction;
        if (!au || au.status !== 'live' || au.withdrawn[seat]) return false;
        if (typeof a.amount === 'number') return this.placeBid(seat, a.amount);
        const minNext = (au.bidder === null ? au.start : au.bid) + this.step;
        return this.placeBid(seat, minNext);
      }
      case 'build':
        if (!myTurn || pop?.type !== 'build') return false;
        this.chooseBuild(true); return true;
      case 'declineBuild':
        if (!myTurn || pop?.type !== 'build') return false;
        this.chooseBuild(false); return true;
      case 'jailPay':
        if (!myTurn || pop?.type !== 'jail') return false;
        this.chooseJail('pay'); return true;
      case 'jailCard':
        if (!myTurn || pop?.type !== 'jail') return false;
        this.chooseJail('card'); return true;
      case 'jailRoll':
        if (!myTurn || pop?.type !== 'jail') return false;
        this.chooseJail('roll'); return true;
      case 'tradeRespond':
        if (!pop || pop.type !== 'trade' || pop.offer.to !== seat) return false;
        this.respondTrade(a.accept, seat); return true;
      case 'tradeCancel':
        if (!pop || pop.type !== 'trade' || pop.offer.from !== seat) return false;
        this.cancelTrade(seat); return true;
      case 'closeCard':
        if (!this.s.card || !myTurn) return false;
        this.closeCard(); return true;
      case 'pickTarget': {
        const tg = this.s.targeting;
        if (!tg || tg.who !== seat) return false;
        return this.resolveTarget(seat, a.target);
      }
      case 'pickTile': {
        const tg = this.s.targeting;
        if (!tg || tg.who !== seat) return false;
        return this.resolveTileTarget(seat, a.tile);
      }
      case 'playHeld':
        if (!myTurn) return false;
        return this.playHeld(a.cardId);
      case 'manage': {
        if (a.op === 'mortgage' || a.op === 'unmortgage' || a.op === 'sellBuilding') {
          if (this.s.props[a.tile]?.owner !== seat) return false;
          if (a.op === 'mortgage') return this.mortgage(a.tile);
          if (a.op === 'unmortgage') return this.unmortgage(a.tile);
          return this.sellBuilding(a.tile);
        }
        if (a.op === 'takeLoan') return typeof a.amount === 'number' ? this.takeLoan(seat, a.amount) : false;
        if (a.op === 'repayLoan') return this.repayLoan(seat);
        return a.tile !== undefined && this.s.props[a.tile]?.owner === seat ? this.payoffDebt(a.tile) : false;
      }
      default: return false;
    }
  }

  /* ---------- plumbing ---------- */
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getVersion = () => this.version;
  emit() { this.version++; this.subs.forEach((f) => f()); }
  start() { void this.run(); }
  stop() {
    this.alive = false;
    this.timers.forEach((t) => this.clearT(t));
    this.timers.clear();
    this.tm.clear(); if (this.tick) { clearInterval(this.tick); this.tick = null; }
    if (this.paused) { this.paused = false; sfx.resume(); }
    if (this.auctionTimer) clearInterval(this.auctionTimer);
    voice.stop();
    this.clearT(this.decisionTimer);
    Object.values(this.moodTimers).forEach((t) => this.clearT(t));
  }
  private wait(ms: number) {
    return new Promise<void>((res, rej) => {
      if (!this.alive) return rej(STOP);
      const scaled = Math.max(0, ms / speedFactor());
      const t = this.setT(() => { this.timers.delete(t); if (this.alive) res(); else rej(STOP); }, scaled);
      this.timers.add(t);
    });
  }
  private later(fn: () => void, ms: number) {
    const t = this.setT(() => { this.timers.delete(t); if (this.alive) fn(); }, Math.max(0, ms / speedFactor()));
    this.timers.add(t);
  }
  /**
   * اللاعب البشري صاحب الدور الحالي (للّعب المحلي بأكثر من لاعب).
   * لو الدور على بوت، بيرجع أول لاعب بشري — وبكده كل واجهات اللعبة تفضل شغالة.
   */
  /** قفل مقعد (أونلاين): «أنا» = مقعدي بس، والأكشنات المحلية لدوري بس */
  private seatLock?: number;
  private deviceSeat?: number;
  lockSeat(seat: number) { this.seatLock = seat; this.deviceSeat = seat; }
  get human() {
    if (this.seatLock !== undefined) return this.s.players[this.seatLock] ?? this.s.players[0];
    const cur = this.s.players[this.s.turn];
    if (cur && cur.human) return cur;
    return this.s.players.find((p) => p.human) ?? this.s.players[0];
  }
  private myLockedTurn(): boolean { return this.seatLock === undefined || this.s.turn === this.seatLock; }
  /** الدور الحالي بتاع اللاعب الموجود على الجهاز ده (مش بوت ولا لاعب تاني) */
  get isLocalTurn(): boolean {
    const cur = this.s.players[this.s.turn];
    if (!cur || !cur.human) return false;
    return this.deviceSeat === undefined || this.deviceSeat === cur.idx;
  }
  get humans() { return this.s.players.filter((p) => p.human); }
  get mode(): GameMode { return this.settings.mode ?? 'bots'; }
  /** نمط النهاية مفتوح: المباراة شغالة حتى الإفلاس */
  get endless() { return this.settings.endMode === 'open'; }
  private totalRounds() { return this.endless ? Number.MAX_SAFE_INTEGER : this.s.total; }
  /** مهلة المحكمة من الإعدادات (1..5 جولات، الافتراضي 2) */
  courtGraceRounds() { return Math.max(1, Math.min(5, Math.round(this.settings.courtGrace ?? 2))); }
  /** مستوى ذكاء البوت المالك للدور/المقعد */
  private botAI(idx: number) { return BOT_AI[this.P(idx).level ?? this.settings.botLevel ?? 'medium']; }
  private P(i: number) { return this.s.players[i]; }
  /** يحوّل مبلغًا ثابتًا (بعملة مصر المرجعية) إلى عملة الدولة الحالية */
  private money(v: number) { return Math.max(this.step, roundTo(v * this.scale, this.step)); }

  private deferredToasts: [string, ToastItem['kind'], NoticeCard | undefined][] = [];
  /* الإشعارات متتأجل طول ما النرد بينزل أو كارت مكشوف — مفيش توست يتداخل مع العرض */
  private flushDeferredToasts() { const dq = this.deferredToasts; this.deferredToasts = []; dq.forEach(([t, k, c]) => this.toast(t, k, c)); }
  toast(text: string, kind: ToastItem['kind'] = 'info', card?: NoticeCard) {
    if (this.s.showDice || this.s.card) { this.deferredToasts.push([text, kind, card]); return; }
    const id = this.uid++;
    const item: ToastItem = { id, text, kind, card };
    this.s.toasts = [...this.s.toasts.slice(-2), item];
    this.s.log = [item, ...this.s.log].slice(0, 40);
    this.later(() => { this.s.toasts = this.s.toasts.filter((t) => t.id !== id); this.emit(); }, card ? 4200 : 3400);
    this.emit();
  }
  mood(idx: number, m: Mood, ms = 2600) {
    this.s.mood[idx] = m;
    this.clearT(this.moodTimers[idx]);
    if (ms > 0) this.moodTimers[idx] = this.setT(() => { if (this.alive && this.s.phase !== 'over') { this.s.mood[idx] = 'idle'; this.emit(); } }, ms);
    this.emit();
  }
  private pop(pid: number, amount: number) {
    const id = this.uid++;
    this.s.pops = [...this.s.pops, { id, pid, tile: this.P(pid).pos, amount }];
    /* صوت المكسب/الخصم لكل حركة فلوس اتشال — الصوت بقى للحاجات المهمة بس */
    this.later(() => { this.s.pops = this.s.pops.filter((p) => p.id !== id); this.emit(); }, 2100);
    this.emit();
  }
  private burst(tile: number, color: string) {
    const id = this.uid++;
    this.s.fx = [...this.s.fx, { id, tile, color }];
    this.later(() => { this.s.fx = this.s.fx.filter((f) => f.id !== id); this.emit(); }, 1200);
    this.emit();
  }
  /** لو البلاطة دي كمّلت مجموعة لون كاملة للاعب: احتفال مبهِر — شرارة على كل بلاطة + نبض ذهبي + فانفار + تسجيل */
  private checkGroupCele(idx: number, tileIdx: number) {
    const t = this.board[tileIdx];
    if (!t.group || !this.ownsGroup(idx, t)) return;
    const p = this.P(idx);
    this.s.groupCele = { id: this.uid++, group: t.group, idx };
    this.later(() => { this.s.groupCele = null; this.emit(); }, 4200);
    for (const gt of this.groupTiles(t.group)) this.burst(gt.i, p.color);
    this.mood(idx, 'cheer', 4200);
    sfx.win();
    const gname = this.groupName(t.group);
    this.toast(`${p.name} كمّل مجموعة «${gname}» كلها ⚡👑`, 'good', { icon: '👑', title: 'مجموعة كاملة!', reason: `كل عقارات «${gname}» بقت ملك ${p.name} — الإيجار الأساسي فيها ×2`, who: p.name });
    this.emit();
  }

  /* ---------- economy helpers ---------- */
  ownedTiles(idx: number) { return Object.keys(this.s.props).map(Number).filter((k) => this.s.props[k].owner === idx); }
  assets(idx: number) {
    return this.ownedTiles(idx).reduce((sum, k) => {
      const t = this.board[k]; const st = this.s.props[k];
      return sum + t.price + st.level * buildCost(t) - (st.debt ? st.debt.left * st.debt.amount : 0);
    }, 0);
  }
  /** صافي الثروة أقل من نسبة من المتصدر (بين اللاعبين غير المفلسين) */
  private netRatio(idx: number) { const live = this.s.players.filter((o) => !o.bankrupt); const top = Math.max(...live.map((o) => this.net(o.idx))); return top > 0 ? this.net(idx) / top : 1; }
  isTrailing(idx: number) { return this.s.round >= 4 && this.netRatio(idx) < 0.7; }
  isWeakest(idx: number) { const live = this.s.players.filter((o) => !o.bankrupt); if (live.length < 3 || this.s.round < 4) return false; const low = live.reduce((a, b) => (this.net(a.idx) <= this.net(b.idx) ? a : b)); return low.idx === idx && this.netRatio(idx) < 0.6; }
  net(idx: number) { return this.P(idx).money + this.assets(idx) - (this.P(idx).loan?.owed ?? 0); }
  /** عقارات نفس المجموعة على لوحة الدولة الحالية */
  groupTiles(g: NonNullable<Tile['group']>) { return this.board.filter((t) => t.kind === 'prop' && t.group === g); }
  ownsGroup(idx: number, t: Tile) { return !!t.group && this.groupTiles(t.group).every((g) => this.s.props[g.i]?.owner === idx); }
  /** شروط البناء: مجموعة كاملة، بدون رهن في المجموعة، بناء متساوي، وأقل من أعلى مستوى */
  canBuild(idx: number, tile: number): boolean {
    const t = this.board[tile]; const st = this.s.props[tile];
    if (!st || t.kind !== 'prop' || !t.group || st.owner !== idx || st.mortgaged || st.level >= MAX_LEVEL) return false;
    const grp = this.groupTiles(t.group);
    if (!grp.every((g) => this.s.props[g.i]?.owner === idx && !this.s.props[g.i]?.mortgaged)) return false;
    return st.level <= Math.min(...grp.map((g) => this.s.props[g.i].level));
  }
  /** بيع مبنى للبنك: بيرجع 50% من تكلفته، والبيع متساوي (من الأعلى مستوى في المجموعة) */
  canSellBuilding(idx: number, tile: number): boolean {
    const t = this.board[tile]; const st = this.s.props[tile];
    if (!st || st.owner !== idx || st.level <= 0 || !t.group) return false;
    return st.level >= Math.max(...this.groupTiles(t.group).map((g) => this.s.props[g.i].level));
  }
  /** قيمة رهن العقار: 50% من سعره */
  mortgageValue(tile: number) { return roundTo(this.board[tile].price * 0.5, this.step); }
  /** تكلفة فك الرهن: 55% من السعر */
  unmortgageCost(tile: number) { return roundTo(this.board[tile].price * 0.55, this.step); }

  /* ---------- القروض بضمان عقار ---------- */
  /** حد القرض: 50% من قيمة رهن العقارات غير المرهونة واللي مفيش عليها أقساط */
  loanLimit(idx: number): number {
    if (this.settings.loans === false) return 0;
    const base = this.ownedTiles(idx)
      .filter((k) => { const st = this.s.props[k]; return !st.mortgaged && !st.debt; })
      .reduce((sum, k) => sum + this.mortgageValue(k), 0);
    return roundTo(base * 0.5, this.step);
  }
  /** سحب قرض من البنك: ممنوع وفي قرض نشط، وبحد أقصى loanLimit */
  takeLoan(idx: number, amount: number): boolean {
    const p = this.P(idx);
    amount = Math.round(amount);
    if (this.settings.loans === false || p.bankrupt || p.loan?.owed) return false;
    const limit = this.loanLimit(idx);
    if (!Number.isFinite(amount) || amount < this.step || amount > limit) return false;
    amount = roundTo(amount, this.step);
    p.loan = { owed: amount };
    this.gain(idx, amount);
    this.book('قرض', null, idx, amount, `قرض بضمان عقار (فايدة ${LOAN_INTEREST_PCT}% كل لفة)`);
    this.toast(`${p.name} اقترض ${fmt(amount)} من البنك بضمان عقاراته 🤝 (فايدة ${LOAN_INTEREST_PCT}% كل لفة)`, 'warn', { icon: '🤝', title: 'قرض بضمان عقار', reason: `المستحق بيزيد ${LOAN_INTEREST_PCT}% كل لفة لحد السداد`, amount, sign: '+', who: p.name });
    voice.play(p.id, 'loan');
    this.persist();
    this.emit();
    return true;
  }
  /** سداد القرض كامل (أصل + فوايد) */
  repayLoan(idx: number): boolean {
    const p = this.P(idx);
    if (!p.loan?.owed || p.money < p.loan.owed) return false;
    const owed = p.loan.owed;
    p.money -= owed;
    this.pop(idx, -owed);
    p.loan = null;
    this.book('سداد قرض', idx, null, owed, 'سداد كامل');
    this.toast(`${p.name} سدد قرضه للبنك كامل: ${fmt(owed)} ✅`, 'good', { icon: '✅', title: 'سداد قرض', reason: 'مفيش فايدة هتتحسب تاني', amount: owed, sign: '-', who: p.name });
    this.persist();
    this.emit();
    return true;
  }
  /** قيمة بيع مبنى للبنك: 50% من تكلفة بنائه */
  buildingSaleValue(tile: number) { return roundTo(buildCost(this.board[tile]) * 0.5, this.step); }

  /* ---------- التحالفات ---------- */
  areAllied(a: number, b: number): boolean {
    return this.settings.alliances === true && this.s.alliances.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }
  alliesOf(idx: number): number[] {
    if (this.settings.alliances !== true) return [];
    return this.s.alliances.flatMap(([a, b]) => (a === idx ? [b] : b === idx ? [a] : []));
  }
  /** عرض تحالف: البوت يقرر فورًا (بيقبل الأقوى أو ندّه، و40% غير كده) · لاعب بشري على نفس الجهاز بيوافق بدوسه */
  proposeAlliance(from: number, to: number): 'formed' | 'rejected' | 'invalid' {
    if (this.settings.alliances !== true || from === to) return 'invalid';
    const a = this.P(from); const b = this.P(to);
    if (a.bankrupt || b.bankrupt || this.areAllied(from, to)) return 'invalid';
    const accept = b.human ? true : this.net(from) >= this.net(to) || Math.random() < 0.4;
    if (!accept) {
      this.toast(`${b.name} رفض عرض التحالف مع ${a.name} 🛡️❌`, 'warn');
      this.emit();
      return 'rejected';
    }
    this.s.alliances.push([Math.min(from, to), Math.max(from, to)]);
    this.toast(`تحالف جديد: ${a.name} و${b.name} بقوا حلفاء — مفيش إيجار بينهم 🛡️`, 'good', { icon: '🛡️', title: 'تحالف جديد', reason: `${a.name} + ${b.name}: مفيش إيجار بينهم لحد ما التحالف يتفض`, who: a.name });
    this.persist();
    this.emit();
    return 'formed';
  }
  breakAlliance(idx: number, other: number): boolean {
    const i = this.s.alliances.findIndex(([a, b]) => (a === idx && b === other) || (a === other && b === idx));
    if (i < 0) return false;
    this.s.alliances.splice(i, 1);
    this.toast(`${this.P(idx).name} فضّ تحالفه مع ${this.P(other).name} 🛡️💔`, 'warn', { icon: '💔', title: 'فض تحالف', reason: `الإيجار رجع يتدفع بين ${this.P(idx).name} و${this.P(other).name}`, who: this.P(idx).name });
    this.persist();
    this.emit();
    return true;
  }
  sellBuilding(tile: number): boolean {
    if (this.s.dragon) { this.toast('التنين الملكي في المدينة 🐉 — البيع متوقف لنهاية الجولة', 'warn'); return false; }
    const st = this.s.props[tile];
    if (!st || st.owner === null || !this.canSellBuilding(st.owner, tile)) return false;
    const t = this.board[tile];
    const v = this.buildingSaleValue(tile);
    const ownerIdx = st.owner;
    st.level--;
    this.gain(ownerIdx, v);
    this.book('بيع مبنى', null, ownerIdx, v, t.name);
    this.toast(`${this.P(ownerIdx).name} باع مبنى في ${t.name} للبنك بـ ${fmt(v)} 🏚️`, 'warn', { icon: '🏚️', title: 'بيع مبنى للبنك', reason: `مبنى في ${t.name}`, amount: v, sign: '+', who: this.P(st.owner).name });
    voice.play(this.P(ownerIdx).id, 'sell-to-bank');
    this.persist(); this.emit();
    return true;
  }
  /** مضاعف تصاعد الإيجار الحالي: (1 + نسبة)^(الجولة-1) */
  rentGrowth() { const p = this.settings.rentGrowthPct ?? RENT_GROWTH_PCT; return p > 0 ? Math.pow(1 + p / 100, Math.max(0, this.s.round - 1)) : 1; }
  rentOf(tile: number) {
    const t = this.board[tile]; const st = this.s.props[tile];
    if (st.mortgaged) return 0;
    let r = t.rent * RENT_MULT[st.level];
    if (st.level === 0 && st.owner !== null && this.ownsGroup(st.owner, t)) r *= 2;
    const mk = t.group ? this.s.marks[t.group] : undefined;
    if (mk && mk.left > 0) r *= mk.mult;
    r *= this.rentGrowth();
    return roundTo(r, this.step);
  }
  /** الإيجار عند مستوى معيّن (للعرض في البطاقات) */
  rentAt(tile: number, level = 0) {
    const t = this.board[tile];
    if (this.s.props[tile]?.mortgaged) return 0;
    return roundTo(t.rent * RENT_MULT[Math.max(0, Math.min(MAX_LEVEL, level))], this.step);
  }
  /** اسم المجموعة اللونية في الدولة الحالية */
  groupName(gid: NonNullable<Tile['group']>) { return this.country.groupNames[gid]; }
  installmentPlan(t: Tile) {
    const down = roundTo(t.price * 0.3, this.step);
    const amount = roundTo(((t.price - down) * 1.1) / 4, this.step);
    return { down, amount, count: 4 };
  }
  ranking() {
    return this.s.players.map((p) => p.idx).sort((a, b) => {
      const pa = this.P(a); const pb = this.P(b);
      if (pa.bankrupt !== pb.bankrupt) return pa.bankrupt ? 1 : -1;
      return this.net(b) - this.net(a);
    });
  }

  /** قيد في دفتر المعاملات (الأحدث أولًا، بحد أقصى 120 قيد) */
  private book(kind: string, from: number | null, to: number | null, amount: number, note: string) {
    this.s.ledger = [{ id: this.uid++, round: this.s.round, kind, from, to, amount: Math.max(0, Math.round(amount) || 0), note }, ...this.s.ledger].slice(0, 120);
  }

  private gain(idx: number, amount: number) {
    amount = Math.round(amount);
    if (!Number.isFinite(amount) || amount <= 0) return; // منع غش: مبلغ مش صحيح ميتنفذش
    this.P(idx).money += amount; this.pop(idx, amount);
  }
  /** خصم من لاعب: `creditor` هو صاحب الدين (لاعب) أو null لو الدين للبنك */
  private charge(idx: number, amount: number, creditor: number | null = null) {
    amount = Math.round(amount);
    if (!Number.isFinite(amount) || amount <= 0) return; // منع غش
    this.P(idx).money -= amount; this.pop(idx, -amount); this.ensureSolvent(idx, creditor);
  }
  private transfer(from: number, to: number, amount: number) {
    amount = Math.round(amount);
    if (!Number.isFinite(amount) || amount <= 0 || from === to) return; // منع غش
    this.P(from).money -= amount; this.P(to).money += amount;
    this.pop(from, -amount); this.pop(to, amount);
    this.ensureSolvent(from, to);
  }
  /** أصول اللاعب اللي يقدر يرهنها أو يبيعها بنفسه دلوقتي (نفس شروط أزرار الرهن والبيع) */
  private selfLiquidAssets(idx: number) {
    let mortgage = 0; let count = 0; let buildings = 0;
    for (const k of this.ownedTiles(idx)) {
      const st = this.s.props[k]; const t = this.board[k];
      if (st.level > 0) { if (this.canSellBuilding(idx, k)) buildings += this.buildingSaleValue(k); continue; }
      if (st.mortgaged || st.debt) continue;
      if (t.group && this.groupTiles(t.group).some((g) => (this.s.props[g.i]?.level ?? 0) > 0)) continue;
      mortgage += this.mortgageValue(k); count++;
    }
    return { mortgage, count, buildings };
  }
  /** تصفية أصول لحد ما الكاش يوصل للهدف: بيع مباني للبنك (50% من التكلفة) ثم رهن عقارات (50% من السعر) */
  private liquidate(idx: number, target = 0): number {
    const p = this.P(idx);
    let raised = 0;
    let guard = 0;
    while (p.money < target && guard++ < 300) {
      /* 1) بيع مباني للبنك بـ 50% من تكلفتها (من الأعلى مستوى) */
      const built = this.ownedTiles(idx).filter((k) => this.s.props[k].level > 0)
        .sort((a, b) => this.s.props[b].level - this.s.props[a].level || this.board[a].price - this.board[b].price);
      if (built.length) {
        const k = built[0]; const st = this.s.props[k]; const t = this.board[k];
        const val = this.buildingSaleValue(k);
        p.money += val; st.level--; raised += val;
        this.book('بيع مبنى إجباري', null, idx, val, t.name);
        this.toast(`${p.name} باع مبنى في ${t.name} للبنك بـ ${fmt(val)} عشان يسدد ديونه`, 'warn', { icon: '🏚️', title: 'بيع مبنى لسداد دين', reason: `مبنى في ${t.name}`, amount: val, sign: '+', who: p.name });
        continue;
      }
      /* 2) رهن عقار للبنك بـ 50% من سعره (الأرخص الأول) — الملكية بتفضل للاعب */
      const owned = this.ownedTiles(idx).filter((k) => !this.s.props[k].mortgaged)
        .sort((a, b) => this.board[a].price - this.board[b].price);
      if (!owned.length) break;
      const k = owned[0]; const st = this.s.props[k]; const t = this.board[k];
      const val = this.mortgageValue(k);
      p.money += val; st.mortgaged = true; raised += val;
      this.book('رهن إجباري', null, idx, val, t.name);
      this.toast(`${p.name} رهن ${t.name} للبنك بـ ${fmt(val)} عشان يسدد ديونه`, 'warn', { icon: '🏦', title: 'رهن لسداد دين', reason: `${t.name} اترهن للبنك · الإيجار عليه وقف`, amount: val, sign: '+', who: p.name });
    }
    return raised;
  }
  /** تصفية آلية عند العجز + المحكمة لو لسه مش قادر */
  private ensureSolvent(idx: number, creditor: number | null = null) {
    const p = this.P(idx);
    if (p.money >= 0) return;
    /* اللاعب البشري بياخد القرار بنفسه: لو عنده حاجة يرهنها أو يبيعها، بنسجّل الدين وبنمهله.
       التصفية الآلية بتحصل بس لو المهلة خلصت (courtCheck). */
    if (p.human) {
      const own = this.selfLiquidAssets(idx);
      if (own.mortgage + own.buildings > 0) { this.enterCourt(idx, creditor); return; }
    }
    this.liquidate(idx, 0);
    if (p.money < 0) this.enterCourt(idx, creditor);
  }
  /** المحكمة: إشعار بالدين والمهلة + اللي يقدر يرهنه أو يبيعه قبل الإفلاس */
  private enterCourt(idx: number, creditor: number | null) {
    const p = this.P(idx);
    const debt = -p.money;
    p.money = 0;
    if (p.court) {
      /* تحت المحكمة أصلًا: الدين الجديد بيتضاف على القديم والمهلة زي ما هي */
      p.court.amount += debt;
      p.court.creditor = creditor ?? p.court.creditor;
    } else {
      p.court = { creditor, amount: debt, left: this.courtGraceRounds() };
    }
    const grace = p.court.left;
    const who = creditor !== null ? `لـ ${this.P(creditor).name}` : 'للبنك';
    const own = this.selfLiquidAssets(idx);
    const tips: string[] = [];
    if (own.mortgage > 0) tips.push(`ارهن ${own.count === 1 ? 'عقارك' : `${own.count} عقارات`} وتجيب ${fmt(own.mortgage)}`);
    if (own.buildings > 0) tips.push(`بيع مبنى وتجيب ${fmt(own.buildings)}`);
    const graceText = grace === 1 ? 'جولة واحدة' : `${grace} جولات`;
    const reason = tips.length
      ? `محتاج ${fmt(p.court.amount)} ${who} خلال ${graceText}: ${tips.join(' · ')} — سدّد قبل نهاية المهلة، ولو ما سددتش البنك هيبيع ويرهن بالنيابة عنك وبعدين إفلاس`
      : `محتاج ${fmt(p.court.amount)} ${who} خلال ${graceText} — مفيش عقار تتبيع أو تترهن، فسدّد من الكاش أو اتفق مع الدائن`;
    this.toast(`⚖️ ${p.name} تحت المحكمة: عليه ${fmt(p.court.amount)} ${who} ومعاه ${graceText} يسدد وإلا هيفلس`, 'bad', { icon: '⚖️', title: 'محكمة', reason, amount: p.court.amount, sign: '-', who: p.name });
    voice.play(p.id, 'court');
    this.mood(idx, 'sad');
    this.persist(); this.emit();
  }
  /** مراجعة المحكمة في بداية دور اللاعب: سداد وإلا عدّ تنازلي وإلا إفلاس تلقائي */
  private courtCheck(idx: number): boolean {
    const p = this.P(idx);
    const c = p.court;
    if (!c) return true;
    if (p.money >= c.amount) {
      p.money -= c.amount;
      this.pop(idx, -c.amount);
      if (c.creditor !== null && !this.P(c.creditor).bankrupt) { this.P(c.creditor).money += c.amount; this.pop(c.creditor, c.amount); }
      this.book('سداد دين محكمة', idx, c.creditor, c.amount, '');
      this.toast(`⚖️ ${p.name} سدد دين المحكمة ${fmt(c.amount)} واتبرئ ✅`, 'good', { icon: '✅', title: 'سداد دين المحكمة', reason: `دين ${fmt(c.amount)}`, amount: c.amount, sign: '-', who: p.name });
      p.court = undefined;
      this.persist(); this.emit();
      return true;
    }
    c.left--;
    if (c.left <= 0) {
      /* آخر فرصة: البنك بيبيع ويرهن اللي يقدر عليه قبل الإفلاس */
      const raised = this.liquidate(idx, c.amount);
      if (p.money >= c.amount) {
        p.money -= c.amount;
        this.pop(idx, -c.amount);
        if (c.creditor !== null && !this.P(c.creditor).bankrupt) { this.P(c.creditor).money += c.amount; this.pop(c.creditor, c.amount); }
        this.book('سداد دين محكمة', idx, c.creditor, c.amount, 'بعد تصفية أصوله');
        this.toast(`⚖️ ${p.name} نجا من الإفلاس: البنك باع ورهن أصوله وجاب ${fmt(raised)} وسدد ${fmt(c.amount)} ✅`, 'good', { icon: '✅', title: 'نجاة من الإفلاس', reason: `تصفية الأصول غطّت الدين ${fmt(c.amount)}`, amount: c.amount, sign: '-', who: p.name });
        p.court = undefined;
        this.persist(); this.emit();
        return true;
      }
      const creditor = c.creditor;
      p.court = undefined;
      this.toast(`⚖️ انتهت مهلة ${p.name}: دين ${fmt(c.amount)} ما اتسددش`, 'bad', { icon: '⚖️', title: 'انتهت المهلة', reason: creditor !== null ? `الدين ${fmt(c.amount)} بيروح لـ ${this.P(creditor).name} وملكياته تنتقل ليه` : `الدين ${fmt(c.amount)} للبنك وعقاراته هتتباع في مزاد البنك`, who: p.name });
      this.goBankrupt(idx, creditor);
      return false;
    }
    /* تذكير كل دور: الدين، فاضل كام، واللي يقدر يرهنه أو يبيعه */
    const own = this.selfLiquidAssets(idx);
    const canRaise = own.mortgage + own.buildings;
    const hint = canRaise > 0 ? `تقدر تجيب ${fmt(canRaise)} برهن أو بيع أصولك` : 'مفيش أصول تتبيع — سدّد من الكاش';
    this.toast(`⚖️ ${p.name} لسه تحت المحكمة: فاضل ${c.left === 1 ? 'جولة واحدة' : `${c.left} جولات`} يسدد ${fmt(c.amount)}`, 'warn', { icon: '⚖️', title: 'تذكير محكمة', reason: `الدين ${fmt(c.amount)} · معاك ${fmt(p.money)} · ${hint}`, amount: c.amount, sign: '-', who: p.name });
    this.persist(); this.emit();
    return true;
  }
  /** عقارات معلّقة للبيع في مزاد البنك بعد إفلاس لصالح البنك */
  private bankAuctionQ: number[] = [];
  private goBankrupt(idx: number, creditor: number | null = null) {
    const p = this.P(idx);
    this.s.alliances = this.s.alliances.filter(([a, b]) => a !== idx && b !== idx);
    this.jailed.delete(idx);
    p.bankrupt = true; p.money = 0; p.inJail = false; p.jailFree = 0; p.court = undefined;
    const tiles = this.ownedTiles(idx);
    if (creditor !== null && creditor !== idx && !this.P(creditor).bankrupt) {
      /* إفلاس لصالح لاعب: كل العقارات تنتقل للدائن زي ما هي (المرهون يفضل مرهون، والبنك يلغي أقساطها) */
      tiles.forEach((k) => { const st = this.s.props[k]; st.owner = creditor; st.debt = null; this.checkGroupCele(creditor, k); });
      if (tiles.length) this.toast(`عقارات ${p.name} (${tiles.length}) انتقلت ل${this.P(creditor).name} صاحب الدين 📑`, 'warn', { icon: '📑', title: 'نقل ملكية للدائن', reason: `${tiles.length} عقار من إفلاس ${p.name}`, who: this.P(creditor).name });
    } else {
      /* إفلاس لصالح البنك: العقارات تتباع في مزاد البنك (البنك بيفك رهنها قبل البيع) */
      tiles.forEach((k) => { const st = this.s.props[k]; st.owner = null; st.level = 0; st.debt = null; st.mortgaged = false; });
      if (tiles.length) {
        this.bankAuctionQ.push(...tiles);
        this.toast(`عقارات ${p.name} (${tiles.length}) هتتباع في مزاد البنك 🔨`, 'info', { icon: '🔨', title: 'مزاد البنك', reason: `${tiles.length} عقار من إفلاس ${p.name}` });
      }
    }
    this.book('إفلاس', idx, creditor !== null && creditor !== idx ? creditor : null, 0, creditor !== null && creditor !== idx ? `عقاراته ل${this.P(creditor).name}` : 'عقاراته للبنك');
    voice.play(p.id, 'bankruptcy');
    this.mood(idx, 'lose', 0);
    sfx.bankrupt();
    this.toast(`${p.name} أفلس وخرج من اللعبة! 💔`, 'bad', { icon: '💔', title: 'إفلاس', reason: 'خرج من اللعبة', who: p.name });
  }
  /** مزادات البنك المعلّقة بعد الإفلاس — عقار عقار بين الأدوار */
  private async drainBankAuctions() {
    while (this.alive && this.bankAuctionQ.length && this.s.phase !== 'over') {
      const k = this.bankAuctionQ[0];
      if (this.s.props[k]?.owner !== null) { this.bankAuctionQ.shift(); continue; }
      const alive = this.s.players.filter((pl) => !pl.bankrupt);
      if (!alive.length) break;
      await this.runAuction(k, alive[0].idx);
      this.bankAuctionQ.shift();
      if (this.aliveCount() <= 1) break;
    }
  }
  private aliveCount() { return this.s.players.filter((p) => !p.bankrupt).length; }

  /** عدادات الحالات المؤقتة (تجميد الثروة / مصادرة الأرباح) تنقص مع بداية كل جولة جديدة */
  private tickStatuses() {
    for (const p of this.s.players) {
      if (p.frozen && p.frozen > 0) p.frozen--;
      if (p.seizeTo && p.seizeTo.left > 0) {
        p.seizeTo.left--;
        if (p.seizeTo.left <= 0) {
          this.toast(`انتهت مصادرة أرباح ${p.name} — إيجاراته رجعت ليه 🏴`, 'info');
          p.seizeTo = undefined;
        }
      }
      if (p.immune && p.immune > 0) {
        p.immune--;
        if (p.immune <= 0) { this.toast(`انتهت الحصانة الملكية عن ${p.name} 🛡️`, 'info'); p.immune = undefined; }
      }
      if (p.rentFreeze && p.rentFreeze > 0) {
        p.rentFreeze--;
        if (p.rentFreeze <= 0) { this.toast(`انتهى تجميد الإيجار عن ${p.name} 🧾`, 'info'); p.rentFreeze = undefined; }
      }
      /* صفقة الشيطان: خصم 4% من الكاش في بداية كل جولة من مدة الصفقة */
      if (!p.bankrupt && p.devilDue && p.devilDue > 0) {
        p.devilDue--;
        const loss = roundTo(Math.max(0, p.money) * 0.04, this.step);
        if (loss > 0) {
          p.money -= loss; this.pop(p.idx, -loss);
          this.book('كارت أسطوري', p.idx, null, loss, 'صفقة الشيطان: قسط 4% من الكاش');
          this.toast(`صفقة الشيطان 😈: ${p.name} دفع للبنك ${fmt(loss)} (4% من كاشه)`, 'bad', { icon: '😈', title: 'صفقة الشيطان', reason: `قسط جولة — متبقّي ${p.devilDue}`, amount: loss, sign: '-', who: p.name });
        }
        if (p.devilDue <= 0) { p.devilDue = undefined; this.toast(`انتهت أقساط صفقة الشيطان عن ${p.name} 😈`, 'info'); }
      }
      /* كاسر الحصانة / حصن الفراعنة / تاج الملك: عدادات مدة */
      if (p.immuneBlock && p.immuneBlock > 0) {
        p.immuneBlock--;
        if (p.immuneBlock <= 0) { this.toast(`انتهى حظر الحصانة عن ${p.name} 🔨`, 'info'); p.immuneBlock = undefined; }
      }
      if (p.fortress && p.fortress > 0) {
        p.fortress--;
        if (p.fortress <= 0) { this.toast(`انتهى حصن الفراعنة عن عقارات ${p.name} 🏰`, 'info'); p.fortress = undefined; }
      }
      if (p.crown && p.crown.left > 0) {
        p.crown.left--;
        if (p.crown.left <= 0) { this.toast(`انتهى تاج الملك عن ${p.name} — إيجاراته رجعت طبيعي 💛`, 'info'); p.crown = null; }
      }
      /* تاج الأرباح: مدة الـ +15% على الإيجارات */
      if (p.rentBoost && p.rentBoost > 0) {
        p.rentBoost--;
        if (p.rentBoost <= 0) { this.toast(`انتهى تاج الأرباح عن ${p.name} — إيجاراته رجعت طبيعي 👑`, 'info'); p.rentBoost = undefined; }
      }
      /* مدد الخير: القرض بلا فوايد يتسدد تلقائيًا آخر المدة — والعجز يتحول لقرض عادي */
      if (!p.bankrupt && p.freeLoan && p.freeLoan.left > 0) {
        p.freeLoan.left--;
        if (p.freeLoan.left <= 0) {
          const due = p.freeLoan.amount;
          p.freeLoan = undefined;
          const pay = Math.min(due, Math.max(0, p.money));
          if (pay > 0) { p.money -= pay; this.pop(p.idx, -pay); }
          const rest = due - pay;
          if (rest > 0) p.loan = { owed: (p.loan?.owed ?? 0) + rest };
          this.book('سداد مدد الخير', p.idx, null, pay, rest > 0 ? `سداد جزئي — الباقي ${fmt(rest)} قرض عادي` : 'سداد كامل');
          this.toast(rest > 0
            ? `مدد الخير 🌙: ${p.name} سدد ${fmt(pay)} والباقي ${fmt(rest)} اتحوّل لقرض عادي`
            : `مدد الخير 🌙: ${p.name} سدد القرض كاملًا ${fmt(pay)}`, rest > 0 ? 'warn' : 'info', { icon: '🌙', title: 'مدد الخير', reason: 'استحقاق القرض بلا الفوايد', amount: pay, sign: '-', who: p.name });
        }
      }
    }
    /* نيزك الفراعنة: جولة واحدة وينتهي */
    if (this.s.meteor > 0) {
      this.s.meteor--;
      if (this.s.meteor <= 0) this.toast('انتهى أثر نيزك الفراعنة — الإيجارات والبناء رجعوا طبيعي 🌠', 'info');
    }
    /* اتفاقات سوق التحالفات: تنتهي بعد مدتها */
    for (const q of this.s.pacts) q.left--;
    this.s.pacts.filter((q) => q.left <= 0).forEach((q) =>
      this.toast(`انتهى اتفاق سوق التحالفات بين ${this.P(q.a).name} و${this.P(q.b).name} — الإيجار بينهم رجع كامل 🤝`, 'info'));
    this.s.pacts = this.s.pacts.filter((q) => q.left > 0);
    /* عكس الاتجاه / انقلاب السوق / انهيار العقارات / حلف الفراعنة: عدّادات الجولات */
    if (this.s.reverseDir > 0) {
      this.s.reverseDir--;
      if (this.s.reverseDir <= 0) this.toast('عكس الاتجاه انتهى — الحركة رجعت طبيعي 🔃', 'info');
    }
    if (this.s.rentDouble > 0) {
      this.s.rentDouble--;
      if (this.s.rentDouble <= 0) this.toast('انتهى انقلاب السوق المصري — الإيجارات رجعت طبيعي 📈', 'info');
    }
    if (this.s.rentCut) {
      this.s.rentCut.left--;
      if (this.s.rentCut.left <= 0) { this.toast('انتهى انهيار العقارات — الإيجارات رجعت طبيعي 🏚️', 'info'); this.s.rentCut = null; }
    }
    for (const q of this.s.allyExp) q.left--;
    this.s.allyExp.filter((q) => q.left <= 0).forEach((q) =>
      this.toast(`انتهى حلف الفراعنة بين ${this.P(q.a).name} و${this.P(q.b).name} — الإيجار بينهم رجع 🤝`, 'info'));
    this.s.allyExp = this.s.allyExp.filter((q) => q.left > 0);
    /* الزعيم: التنين الملكي — حدث عالمي نادر مرة واحدة في الماتش (سحب مستقل بداية الجولة) */
    if (this.s.dragon) {
      this.s.dragon.left--;
      if (this.s.dragon.left <= 0) { this.s.dragon = null; this.toast('التنين الملكي غادر المدينة 🐉 — الإيجارات والبيع والتداول والحصانات رجعت طبيعي', 'info'); }
    } else if (!this.s.dragonHappened && this.s.round > 10 && this.aliveCount() >= 3 && Math.random() < 0.005) {
      this.s.dragonHappened = true;
      this.s.dragon = { left: 1 };
      this.toast('👑🐉 الزعيم: التنين الملكي نزل المدينة! جولة كاملة: الإيجارات مضاعفة، والبيع والتداول متوقفان، والحصانات معطّلة', 'warn', { icon: '🐉', title: 'الزعيم: التنين الملكي', reason: 'حدث عالمي نادر — جولة كاملة بقواعد التنين، وكارت «غضب التنين» دخل الكومة' });
    }
  }

  /** هل في حلف فراعنة مؤقت نشط بين اللاعبين؟ (بلا إيجار بينهم) */
  allyExpBetween(a: number, b: number): boolean {
    return this.s.allyExp.some((q) => q.left > 0 && ((q.a === a && q.b === b) || (q.a === b && q.b === a)));
  }

  /** هل في اتفاق «سوق التحالفات» نشط بين اللاعبين؟ (إيجار مخفّض 50%) */
  pactBetween(a: number, b: number): boolean {
    return this.s.pacts.some((q) => q.left > 0 && ((q.a === a && q.b === b) || (q.a === b && q.b === a)));
  }

  /* ---------- استهداف الكروت الأسطورية ---------- */
  /** المنافسون الأحياء المؤهلون كهدف */
  legendTargets(idx: number): number[] {
    return this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).map((o) => o.idx);
  }
  /** أهداف كارت معيّن: خيانة الحلفاء بتستهدف بس اللي في تحالف قائم */
  private legendTargetsFor(idx: number, card: LegendDef): number[] {
    const all = this.legendTargets(idx);
    if (card.fx.t === 'breakAlliance') return all.filter((o) => this.s.alliances.some(([a, b]) => a === o || b === o) || this.s.allyExp.some((q) => q.a === o || q.b === o));
    if (card.fx.t === 'retaliate') return all.filter((o) => this.P(idx).lastAttacker === o);
    /* حصن الفراعنة: عقارات صاحبه لا تُستهدف بكروت العقارات */
    if (card.fx.t === 'forceAuction' || card.fx.t === 'buyOffer' || card.fx.t === 'estateFire' || card.fx.t === 'seizeRents') return all.filter((o) => !((this.P(o).fortress ?? 0) > 0));
    return all;
  }
  private rentPotential(idx: number) { return this.ownedTiles(idx).reduce((sum, k) => sum + this.rentOf(k), 0); }
  private devLevels(idx: number) { return this.ownedTiles(idx).reduce((sum, k) => sum + this.s.props[k].level, 0); }
  /** اختيار البوت للهدف: أفضل هدف للكارت، أو null لو الكارت مش في صالحه/مفيش هدف مؤهل */
  private botLegendTarget(idx: number, card: LegendDef): number | null {
    const cands = this.legendTargets(idx);
    if (!cands.length) return null;
    const p = this.P(idx);
    switch (card.fx.t) {
      case 'swapCash': {
        const poorer = cands.filter((c) => this.P(c).money < p.money).sort((a, b) => this.P(a).money - this.P(b).money);
        return poorer[0] ?? null;
      }
      case 'seizeRents': {
        const owners = cands.filter((c) => this.ownedTiles(c).length > 0).sort((a, b) => this.rentPotential(b) - this.rentPotential(a));
        return owners[0] ?? null;
      }
      case 'estateFire': {
        const built = cands.filter((c) => this.devLevels(c) > 0).sort((a, b) => this.devLevels(b) - this.devLevels(a));
        return built[0] ?? null;
      }
      case 'courtFine':
        return [...cands].sort((a, b) => this.P(b).money - this.P(a).money)[0] ?? null;
      case 'forceAuction':
      case 'buyOffer': {
        const owners = cands.filter((c) => this.ownedTiles(c).some((k) => this.tradable(k)));
        if (!owners.length) return null;
        return owners.sort((a, b) => this.net(b) - this.net(a))[0] ?? null;
      }
      case 'breakAlliance':
        return cands.filter((o) => this.s.alliances.some(([a, b]) => a === o || b === o) || this.s.allyExp.some((q) => q.a === o || q.b === o))[0] ?? null;
      case 'retaliate':
        return cands.filter((o) => p.lastAttacker === o)[0] ?? null;
      case 'tradePact':
        return [...cands].sort((a, b) => this.rentPotential(b) - this.rentPotential(a))[0] ?? null;
      case 'freeze':
      default:
        return [...cands].sort((a, b) => this.net(b) - this.net(a))[0] ?? null;
    }
  }
  /** اختيار الهدف: البوت يحسم بسرعة، واللاعب يضغط على كارت المنافس في القائمة (مهلة 30 ثانية ثم اختيار تلقائي) */
  private async pickLegendTarget(idx: number, card: LegendDef): Promise<number | null> {
    if (!this.legendTargetsFor(idx, card).length) return null;
    const p = this.P(idx);
    if (!p.human) {
      await this.wait(1400);
      return this.botLegendTarget(idx, card);
    }
    this.s.targeting = { id: ++this.uid, cardId: card.id, who: idx, kind: 'opponent' };
    this.emit();
    const picked = await new Promise<number | null>((res) => {
      this.res.target = res;
      this.setT(() => { if (this.res.target) { this.res.target = undefined; res(this.botLegendTarget(idx, card)); } }, 30_000);
    });
    this.s.targeting = null;
    this.res.target = undefined;
    this.emit();
    return picked;
  }
  private resolveTarget(who: number, target: number): boolean {
    const tg = this.s.targeting;
    if (!tg || tg.who !== who || !this.res.target) return false;
    const tgCard = LEGEND_CARDS.find((c) => c.id === tg.cardId);
    if (tgCard && !this.legendTargetsFor(who, tgCard).includes(target)) return false;
    const res = this.res.target;
    this.res.target = undefined;
    res(target);
    return true;
  }
  /** واجهة اللاعب المحلي: ضغطة على منافس مؤهل أثناء وضع الاستهداف */
  pickTarget(target: number): boolean {
    const tg = this.s.targeting;
    if (!tg) return false;
    if (!this.P(tg.who).human) return false;
    return this.resolveTarget(tg.who, target);
  }
  /** هل الخانة مؤهلة كهدف للكارت المنتظر؟ (للإضاءة في الواجهة) */
  legendTileEligible(i: number): boolean {
    const tg = this.s.targeting;
    if (!tg || tg.kind !== 'tile') return false;
    const card = LEGEND_CARDS.find((c) => c.id === tg.cardId);
    if (!card) return false;
    if (card.fx.t === 'forceMove') return tg.victim === undefined || i !== this.P(tg.victim).pos;
    if (card.fx.t === 'forceAuction' || card.fx.t === 'buyOffer') return tg.victim !== undefined && this.s.props[i]?.owner === tg.victim && this.tradable(i);
    if (card.fx.t === 'freeBuild') return this.s.props[i]?.owner === tg.who && this.canBuild(tg.who, i);
    if (card.fx.t === 'teleportChoice') return i !== this.P(tg.who).pos;
    return false;
  }
  /** اختيار خانة هدف (بعد اختيار المنافس لو محتاج) — البوت يحسم، واللاعب يضغط على اللوحة */
  private async pickLegendTile(idx: number, card: LegendDef, victim?: number): Promise<number | null> {
    const botPick = (): number | null => {
      if (card.fx.t === 'forceMove') return this.board.find((t) => t.kind === 'jail')?.i ?? null;
      if (card.fx.t === 'forceAuction' && victim !== undefined)
        return this.ownedTiles(victim).filter((k) => this.tradable(k)).sort((a, b) => this.board[b].price - this.board[a].price)[0] ?? null;
      if (card.fx.t === 'buyOffer' && victim !== undefined)
        return this.ownedTiles(victim).filter((k) => this.tradable(k) && this.board[k].price <= p.money).sort((a, b) => this.board[b].price - this.board[a].price)[0] ?? null;
      if (card.fx.t === 'teleportChoice') {
        const free = this.board.filter((t) => t.kind === 'prop' && this.s.props[t.i]?.owner === null && !this.s.props[t.i]?.mortgaged);
        if (free.length) return free.sort((a, b) => b.price - a.price)[0].i;
        const others = this.board.filter((t) => t.i !== p.pos);
        return others[Math.floor(Math.random() * others.length)]?.i ?? null;
      }
      if (card.fx.t === 'freeBuild')
        return this.ownedTiles(idx).filter((k) => this.canBuild(idx, k)).sort((a, b) => this.board[b].price - this.board[a].price)[0] ?? null;
      return null;
    };
    const p = this.P(idx);
    if (!p.human) {
      await this.wait(1400);
      return botPick();
    }
    this.s.targeting = { id: ++this.uid, cardId: card.id, who: idx, kind: 'tile', victim };
    this.emit();
    const picked = await new Promise<number | null>((res) => {
      this.res.tile = res;
      this.setT(() => { if (this.res.tile) { this.res.tile = undefined; res(botPick()); } }, 30_000);
    });
    this.s.targeting = null;
    this.res.tile = undefined;
    this.emit();
    return picked;
  }
  private resolveTileTarget(who: number, tile: number): boolean {
    const tg = this.s.targeting;
    if (!tg || tg.who !== who || tg.kind !== 'tile' || !this.res.tile) return false;
    if (!this.legendTileEligible(tile)) return false;
    const res = this.res.tile;
    this.res.tile = undefined;
    res(tile);
    return true;
  }
  /** واجهة اللاعب المحلي: ضغطة على خانة أثناء وضع استهداف الخانات */
  pickTile(tile: number): boolean {
    const tg = this.s.targeting;
    if (!tg || tg.kind !== 'tile') return false;
    if (!this.P(tg.who).human) return false;
    return this.resolveTileTarget(tg.who, tile);
  }
  private legendCancel(idx: number, card: LegendDef, why: string) {
    this.toast(`${card.title}: ${why} — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: `تعذر التنفيذ: ${why}`, who: this.P(idx).name });
  }

  /* ---------- main loop ---------- */
  private async run() {
    try {
      await this.wait(900);
      outer: for (let r = this.s.round; r <= this.totalRounds(); r++) {
        this.s.round = r;
        this.tickStatuses();
        this.emit();
        for (const p of this.s.players) {
          if (this.aliveCount() <= 1) break outer;
          if (p.bankrupt) continue;
          await this.playTurn(p.idx);
          await this.drainBankAuctions();
        }
        if (this.aliveCount() > 1 && r < this.totalRounds() && this.settings.events !== false) await this.roundEvent();
        await this.drainBankAuctions();
      }
      this.finish();
    } catch (e) {
      if (e !== STOP) console.error(e);
    }
  }

  /* ---------- التداول بين اللاعبين ---------- */
  /** عقار قابل للتداول: له مالك، بدون مباني في عقار أو مجموعته */
  tradable(k: number): boolean {
    const st = this.s.props[k]; const t = this.board[k];
    if (!st || st.owner === null || t.kind !== 'prop') return false;
    if (this.P(st.owner).bankrupt) return false;
    if (st.debt || st.mortgaged) return false; // عقار عليه أقساط أو مرهون مش قابل للتداول — لازم يتصفّى الأول
    return !t.group || this.groupTiles(t.group).every((g) => (this.s.props[g.i]?.level ?? 0) === 0);
  }
  /** سبب إن العقار مش قابل للتداول (للعرض للاعب) */
  lockReason(k: number): string {
    const st = this.s.props[k]; const t = this.board[k];
    if (!st || st.owner === null) return 'مش مملوك';
    if (st.mortgaged) return 'مرهون';
    if (st.debt) return 'عليه أقساط';
    if (t.group && this.groupTiles(t.group).some((g) => (this.s.props[g.i]?.level ?? 0) > 0)) return 'فيه مباني في المجموعة';
    return 'مقفول';
  }
  private validTrade(o: TradeOffer): boolean {
    const a = this.P(o.from); const b = this.P(o.to);
    if (!a || !b || o.from === o.to || a.bankrupt || b.bankrupt) return false;
    if (!o.give.length && !o.want.length && !o.giveCash && !o.wantCash) return false;
    if (o.giveCash < 0 || o.wantCash < 0 || (o.giveCash > 0 && o.wantCash > 0)) return false;
    if (a.money < o.giveCash || b.money < o.wantCash) return false;
    if (new Set(o.give).size !== o.give.length || new Set(o.want).size !== o.want.length) return false;
    return o.give.every((k) => this.tradable(k) && this.s.props[k].owner === o.from)
      && o.want.every((k) => this.tradable(k) && this.s.props[k].owner === o.to);
  }
  /** القيمة الصافية للصفقة من وجهة نظر اللاعب idx (موجب = في صالحه) */
  tradeNet(idx: number, o: TradeOffer): number {
    const mine = idx === o.from;
    const recv = mine ? o.want : o.give; const gave = mine ? o.give : o.want;
    const recvCash = mine ? o.wantCash : o.giveCash; const gaveCash = mine ? o.giveCash : o.wantCash;
    const other = mine ? o.to : o.from;
    const val = (k: number) => this.board[k].price * (this.s.props[k].mortgaged ? 0.45 : 0.9);
    let net = recv.reduce((a, k) => a + val(k), 0) - gave.reduce((a, k) => a + val(k), 0) + recvCash - gaveCash;
    const groups = new Set([...recv, ...gave].map((k) => this.board[k].group!));
    for (const g of groups) {
      const tiles = this.groupTiles(g);
      const gp = tiles.reduce((a, t) => a + t.price, 0);
      const cnt = (who: number) => tiles.filter((t) => this.s.props[t.i]?.owner === who).length;
      const r = recv.filter((k) => this.board[k].group === g).length;
      const gv = gave.filter((k) => this.board[k].group === g).length;
      const before = cnt(idx); const after = before + r - gv;
      if (after === tiles.length && before < tiles.length) net += gp * 0.6;
      if (before === tiles.length && after < tiles.length) net -= gp * 0.6;
      const ob = cnt(other); const oa = ob - r + gv;
      if (oa === tiles.length && ob < tiles.length) net -= gp * 0.45;
    }
    return net;
  }
  /** هل البوت idx يقبل العرض؟ */
  private botAccepts(idx: number, o: TradeOffer): boolean {
    const mine = idx === o.from;
    const gaveCash = mine ? o.giveCash : o.wantCash;
    const p = this.P(idx);
    if (p.money - gaveCash < this.botAI(idx).buildReserve * 0.3) return false;
    const margin = ({ easy: -0.03, medium: 0.05, hard: 0.12 } as const)[p.level ?? this.settings.botLevel ?? 'medium'];
    const gross = [...o.give, ...o.want].reduce((a, k) => a + this.board[k].price * 0.9, 0) + o.giveCash + o.wantCash;
    return this.tradeNet(idx, o) >= margin * gross;
  }
  private executeTrade(o: TradeOffer) {
    const a = this.P(o.from); const b = this.P(o.to);
    /* منع غش: الصفقة ذرّية — نراجع كل الشروط قبل أي تغيير، ولو شرط واحد اتكسر تتلغي كاملة */
    const owns = (who: number, ks: number[]) => ks.every((k) => this.s.props[k]?.owner === who);
    if (a.bankrupt || b.bankrupt || !owns(o.from, o.give) || !owns(o.to, o.want)
      || a.money < o.giveCash || b.money < o.wantCash) {
      this.toast('الصفقة اتلغت: الشروط اتغيرت قبل التنفيذ', 'warn');
      return;
    }
    o.give.forEach((k) => { this.s.props[k].owner = o.to; });
    o.want.forEach((k) => { this.s.props[k].owner = o.from; });
    o.give.forEach((k) => this.checkGroupCele(o.to, k));
    o.want.forEach((k) => this.checkGroupCele(o.from, k));
    if (o.giveCash) { a.money -= o.giveCash; b.money += o.giveCash; this.pop(o.from, -o.giveCash); this.pop(o.to, o.giveCash); this.book('صفقة', o.from, o.to, o.giveCash, 'نقدي في مقايضة'); }
    if (o.wantCash) { b.money -= o.wantCash; a.money += o.wantCash; this.pop(o.to, -o.wantCash); this.pop(o.from, o.wantCash); this.book('صفقة', o.to, o.from, o.wantCash, 'نقدي في مقايضة'); }
    if (o.give.length || o.want.length) this.book('صفقة عقارات', o.from, o.to, 0, [...o.give, ...o.want].map((k) => this.board[k].name).join(' ↔ '));
    const names = (ks: number[]) => ks.map((k) => this.board[k].name).join(' + ');
    const part = (ks: number[], c: number) => [names(ks), c ? fmt(c) : ''].filter(Boolean).join(' + ') || 'لا شيء';
    this.toast(`🤝 صفقة: ${a.name} ادّى ${part(o.give, o.giveCash)} وخد ${part(o.want, o.wantCash)} من ${b.name}`, 'good');
    sfx.buy();
    this.mood(o.from, 'cheer'); this.mood(o.to, 'cheer');
    this.persist(); this.emit();
  }
  /** اقتراح صفقة. لو الطرف التاني بوت بيرد فورًا، لو بشري بتظهر له نافذة قبول/رفض */
  proposeTrade(o: TradeOffer): TradeResult {
    if (this.s.dragon) { this.toast('التنين الملكي في المدينة 🐉 — التداول متوقف لنهاية الجولة', 'warn'); return 'invalid'; }
    if (!this.validTrade(o)) return 'invalid';
    if ((this.P(o.from).frozen ?? 0) > 0 || (this.P(o.to).frozen ?? 0) > 0) return 'invalid'; // تجميد الثروة: ممنوع تداول
    const to = this.P(o.to);
    if (!to.human) {
      if (this.botAccepts(o.to, o)) { this.executeTrade(o); return 'accepted'; }
      this.toast(`${to.name} رفض العرض ❌`, 'warn');
      this.mood(o.to, 'idle');
      return 'rejected';
    }
    if (this.s.popup) return 'invalid';
    this.s.popup = { type: 'trade', offer: o };
    this.emit();
    return 'pending';
  }

  /* ---------- تفاوض: عروض متتالية في نفس النافذة ---------- */
  dealSide(ks: number[], cash: number) {
    return [ks.map((k) => this.board[k].name).join(' + '), cash ? `${fmtNum(cash)} جنيه` : ''].filter(Boolean).join(' + ') || 'لا شيء';
  }
  /** «هتدّي ... ⇄ هتاخد ...» من وجهة نظر لاعب idx */
  dealText(o: TradeOffer, idx: number) {
    const mine = idx === o.from;
    return mine ? { give: this.dealSide(o.give, o.giveCash), get: this.dealSide(o.want, o.wantCash) }
      : { give: this.dealSide(o.want, o.wantCash), get: this.dealSide(o.give, o.giveCash) };
  }
  private tradeLine(bot: number, kind: 'accept' | 'reject' | 'counter' | 'offer' | 'enough'): string {
    const L: Record<string, Record<string, string[]>> = {
      youssef: { accept: ['اتفقنا يا باشا، صفقة محترمة 🤝', 'تمام، استثمار حلو!'], reject: ['لأ يا صاحبي، مش مناسب ليّا.', 'السعر ده مش بيعجبني.'], counter: ['بص، هعمل معاك حاجة تانية:', 'لأ، بس هديك فرصة:'], offer: ['عندي صفقة تستاهل تسمعها:'], enough: ['كفاية مفاوضات، قراري النهائي لأ.'] },
      layla: { accept: ['موافقة، عرض معقول 😊', 'تمام، اتفقنا.'], reject: ['معلش، مش هينفع.', 'أنا شايفة إن ده مش في صالحي.'], counter: ['لا، بس ممكن نتفق على كده:', 'هقترح عليك ده:'], offer: ['عندي اقتراح ليك:'], enough: ['خلّينا نقف هنا، آسفة.'] },
      karim: { accept: ['ماشي! على بركة الله 🔥', 'دي صفقة تنفع، تمام!'], reject: ['لأ طبعًا! دي بتهزر؟', 'مفيش فيها ولا نصيب.'], counter: ['لأ، بس هجازف وأديك ده:', 'تزود شوية وأنا معاك:'], offer: ['يلا نعمل صفقة جامدة:'], enough: ['خلصنا، مفيش تاني!'] },
      mona: { accept: ['حاسبتها وطلعت تمام ✅', 'موافقة، الحساب مظبوط.'], reject: ['الحساب مش مظبوط، لأ.', 'مش هقبل بخسارة.'], counter: ['الحساب بيقول كده:', 'لأ، بس لو عدّلنا الرقم ده:'], offer: ['حاسبتها وده العرض:'], enough: ['كفاية، الحساب خلص: لأ.'] },
    };
    const set = L[this.P(bot).id] ?? L.youssef;
    const a = set[kind]; return a[Math.floor(Math.random() * a.length)];
  }
  private tradeOpenThread(partner: number) {
    if (!this.s.trade || this.s.trade.partner !== partner) this.s.trade = { partner, thread: [], thinking: false, pending: null, done: null, rounds: 0 };
    return this.s.trade;
  }
  /** البوت بيطلب زيادة كاش لحد ما يوافق */
  private botCounter(bot: number, o: TradeOffer): TradeOffer | null {
    const net = o.giveCash - o.wantCash;
    const gross = [...o.give, ...o.want].reduce((a, k) => a + this.board[k].price, 0) + o.giveCash + o.wantCash;
    const unit = Math.max(this.step, roundTo(Math.max(gross, this.step * 10) * 0.05, this.step));
    for (let d = 1; d <= 30; d++) {
      const nn = net + d * unit;
      const c: TradeOffer = { ...o, from: o.to, to: o.from, give: o.want, want: o.give, giveCash: Math.max(0, -nn), wantCash: Math.max(0, nn) };
      if (this.validTrade(c) && this.botAccepts(bot, c)) return c;
    }
    return null;
  }
  /** عرض من البشري (أو تعديل مضاد منه) لبوت: «بيفكر...» ثم قبول/رفض/عرض مضاد */
  humanOffer(o: TradeOffer): TradeResult {
    if (!this.validTrade(o)) return 'invalid';
    const bot = o.to;
    if (this.P(bot).human) return this.proposeTrade(o);
    const t = this.tradeOpenThread(bot);
    if (t.thinking) return 'pending';
    t.thread.push({ from: o.from, kind: t.thread.length ? 'counter' : 'offer', offer: o, line: '' });
    t.rounds++; t.pending = null; t.thinking = true; this.emit();
    this.later(() => {
      const tt = this.s.trade; if (!tt || tt.partner !== bot) return;
      tt.thinking = false;
      if (!this.validTrade(o)) { tt.thread.push({ from: bot, kind: 'reject', offer: null, line: 'الصفقة دي مبقتش ممكنة.' }); tt.done = 'rejected'; }
      else if (this.botAccepts(bot, o)) {
        tt.thread.push({ from: bot, kind: 'accept', offer: null, line: this.tradeLine(bot, 'accept') });
        this.executeTrade(o); tt.done = 'accepted';
      } else {
        const c = tt.rounds < 4 ? this.botCounter(bot, o) : null;
        if (c) { tt.thread.push({ from: bot, kind: 'counter', offer: c, line: this.tradeLine(bot, 'counter') }); tt.pending = c; }
        else { tt.thread.push({ from: bot, kind: 'reject', offer: null, line: this.tradeLine(bot, tt.rounds >= 4 ? 'enough' : 'reject') }); tt.done = 'rejected'; this.mood(bot, 'idle'); }
      }
      this.emit(); this.tradeSettle();
    }, 1200);
    this.emit();
    return 'pending';
  }
  /** رد البشري على عرض/مضاد معلّق في النافذة */
  tradeReply(accept: boolean) {
    const t = this.s.trade; if (!t || !t.pending || t.done) return;
    const o = t.pending; t.pending = null;
    if (accept) {
      if (this.validTrade(o)) { this.executeTrade(o); t.thread.push({ from: this.human.idx, kind: 'accept', offer: null, line: 'موافق ✅' }); t.done = 'accepted'; }
      else { this.toast('الصفقة اتلغت: حاجة اتغيّرت (ملكية أو رصيد)', 'warn'); t.done = 'rejected'; }
    } else { t.thread.push({ from: this.human.idx, kind: 'reject', offer: null, line: 'لأ، مش موافق ❌' }); t.done = 'rejected'; }
    this.emit(); this.tradeSettle();
  }
  /** بوت بيعرض على البشري في نافذة التفاوض */
  private openBotOffer(o: TradeOffer) {
    const t = this.tradeOpenThread(o.from);
    t.thread = [{ from: o.from, kind: 'offer', offer: o, line: this.tradeLine(o.from, 'offer') }];
    t.pending = o; t.rounds = 0; t.done = null; t.thinking = false;
    this.emit();
  }
  tradeClose() {
    const t = this.s.trade; if (!t) return;
    const ok = t.done === 'accepted';
    this.s.trade = null; this.emit();
    const r = this.res.trade; this.res.trade = undefined;
    if (r) r(ok);
  }
  private tradeSettle() { /* النافذة بتفضل مفتوحة لحد ما اللاعب يقفلها */ }
  /** هل الصفقة المعروضة دلوقتي ليا أنا (المستلم)؟ أونلاين: مقعدي بس. محلي: أي بشري. */
  get tradeForMe(): boolean {
    const pop = this.s.popup; if (!pop || pop.type !== 'trade') return false;
    return this.mode === 'online' ? pop.offer.to === this.human.idx : true;
  }
  /** المُرسِل بيسحب عرضه (قبل الرد) */
  cancelTrade(by?: number) {
    const pop = this.s.popup;
    if (!pop || pop.type !== 'trade') return;
    if (this.mode === 'online' && (by ?? this.human.idx) !== pop.offer.from) return;
    this.s.popup = null;
    this.toast(`${this.P(pop.offer.from).name} سحب العرض`, 'info');
    this.emit();
    const r = this.res.trade; this.res.trade = undefined;
    if (r) r(false);
  }
  respondTrade(accept: boolean, by?: number) {
    const pop = this.s.popup;
    if (!pop || pop.type !== 'trade') return;
    const o = pop.offer;
    /* أمان: الرد من المستلم بس، ومن غير ما حد يقبل عرض نفسه */
    const responder = by ?? this.human.idx;
    if (o.from === o.to) return;
    if (this.mode === 'online' && (responder !== o.to || responder === o.from)) return;
    this.s.popup = null;
    if (accept && this.validTrade(o)) this.executeTrade(o);
    else if (accept) this.toast('الصفقة اتلغت: حاجة اتغيّرت (ملكية أو رصيد)', 'warn');
    else this.toast(`${this.P(o.to).name} رفض العرض ❌`, 'warn');
    this.emit();
    const r = this.res.trade; this.res.trade = undefined;
    if (r) r(accept);
  }
  /** البوت بيدوّر على عقار ناقص يكمّل به مجموعة ويعرض عليه سعر أعلى شوية */
  /** قرض وتحالف للبوتات (لما الميزة شغالة في الإعدادات): البوت بيقترض لما الكاش يقل، بيسدد لما يغنى، وبيعرض تحالف أحيانًا */
  private botFinance(idx: number) {
    const p = this.P(idx); if (p.bankrupt || p.human) return;
    const ai = this.botAI(idx);
    if (this.settings.loans !== false) {
      if (p.loan?.owed) {
        if (p.money > p.loan.owed + ai.buildReserve) this.repayLoan(idx);
      } else if (p.money < ai.buildReserve * 0.5 && this.ownedTiles(idx).length >= 2 && Math.random() < 0.6) {
        const lim = this.loanLimit(idx);
        const amt = roundTo(Math.min(lim, ai.buildReserve * 1.5), this.step);
        if (amt >= this.step) this.takeLoan(idx, amt);
      }
    }
    if (this.settings.alliances === true && this.s.round >= 3 && this.alliesOf(idx).length < 1 && Math.random() < 0.2) {
      const others = this.s.players.filter((o) => !o.bankrupt && o.idx !== idx && !this.areAllied(idx, o.idx));
      if (others.length) { const t = others.reduce((a, b) => (this.net(a.idx) >= this.net(b.idx) ? a : b)); this.proposeAlliance(idx, t.idx); }
    }
  }
  private async botTradeRound(idx: number) {
    const p = this.P(idx);
    if (p.bankrupt) return;
    if (this.s.round - (this.tradeLast.get(idx) ?? -9) < 3) return;
    const ai = this.botAI(idx);
    if (Math.random() > Math.min(0.9, ai.buildChance)) return;
    const groups = Array.from(new Set(this.board.filter((t) => t.kind === 'prop' && t.group).map((t) => t.group!)));
    let best: TradeOffer | null = null;
    for (const g of groups) {
      const tiles = this.groupTiles(g);
      const mine = tiles.filter((t) => this.s.props[t.i]?.owner === idx);
      const missing = tiles.filter((t) => this.s.props[t.i]?.owner !== idx);
      if (missing.length !== 1 || mine.length < 1) continue;
      const k = missing[0].i; const st = this.s.props[k];
      if (st.owner === null || !this.tradable(k)) continue;
      const cash = roundTo(this.board[k].price * 1.35, this.step);
      let offer: TradeOffer = { from: idx, to: st.owner, give: [], want: [k], giveCash: cash, wantCash: 0 };
      if (p.money - cash < ai.buildReserve * 0.3) {
        /* مفيش كاش كفاية: يجرب عقار زيادة (مش في مجموعة قريبة من الاكتمال) + كاش أقل */
        const spare = this.ownedTiles(idx).filter((x) => this.tradable(x) && !tiles.some((t) => t.i === x)
          && this.groupTiles(this.board[x].group!).filter((t) => this.s.props[t.i]?.owner === idx).length === 1)
          .sort((a, b) => this.board[b].price - this.board[a].price)[0];
        if (spare === undefined) continue;
        const rest = Math.max(0, roundTo(this.board[k].price * 1.35 - this.board[spare].price, this.step));
        offer = { from: idx, to: st.owner, give: [spare], want: [k], giveCash: rest, wantCash: 0 };
        if (p.money - rest < ai.buildReserve * 0.3) continue;
      }
      const key = `${idx}>${offer.to}:${k}`;
      if (this.s.round - (this.tradeRefused.get(key) ?? -9) < 6) continue;
      if (!best || this.board[k].price > this.board[best.want[0]].price) best = offer;
    }
    if (!best || !this.validTrade(best)) return;
    this.tradeLast.set(idx, this.s.round);
    const to = this.P(best.to);
    const key = `${idx}>${best.to}:${best.want[0]}`;
    const tname = this.board[best.want[0]].name;
    if (!to.human) {
      if (this.botAccepts(best.to, best)) { this.executeTrade(best); await this.wait(1200); }
      else this.tradeRefused.set(key, this.s.round);
      return;
    }
    this.toast(`${p.name} بيعرض عليك صفقة على ${tname} 🤝`, 'info');
    this.openBotOffer(best);
    this.s.phase = 'decision';
    this.emit();
    const yes = await new Promise<boolean>((res) => { this.res.trade = res; });
    if (!yes) this.tradeRefused.set(key, this.s.round);
    this.s.phase = 'idle';
    await this.wait(600);
  }

  /* ---------- أحداث اقتصادية بعد كل دورة (50%) ---------- */
  private showEvent(icon: string, title: string, text: string, kind: 'good' | 'bad' | 'info') {
    const id = this.uid++;
    this.s.event = { id, icon, title, text, kind };
    this.toast(`${icon} ${title}: ${text}`, kind === 'info' ? 'info' : kind, { icon, title, reason: text });
    this.later(() => { if (this.s.event?.id === id) { this.s.event = null; this.emit(); } }, 4200);
    this.emit();
  }
  private async roundEvent() {
    /* خلّص مدة التأثيرات النشطة */
    for (const g of Object.keys(this.s.marks) as GroupId[]) {
      const m = this.s.marks[g]!;
      m.left--;
      if (m.left <= 0) delete this.s.marks[g];
    }
    if (Math.random() >= 0.5) { this.emit(); return; }
    const alive = this.s.players.filter((p) => !p.bankrupt);
    const groups = Array.from(new Set(this.board.filter((t) => t.kind === 'prop' && t.group).map((t) => t.group!)));
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const kind = pick(['boom', 'crash', 'project', 'tax'] as const);
    const gname = (g: GroupId) => this.groupName(g);
    if (kind === 'boom' || kind === 'crash') {
      const g = pick(groups);
      const boom = kind === 'boom';
      this.s.marks[g] = { mult: boom ? 1.4 : 0.7, left: 3 };
      this.s.rentTaxRate = boom ? RENT_TAX_PCT * 2 : Math.max(1, Math.round(RENT_TAX_PCT / 2));
      this.showEvent(boom ? '📈' : '📉', boom ? 'طفرة عقارية' : 'انهيار في السوق',
        `«${gname(g)}»: الإيجارات ${boom ? '×1.4' : '×0.7'} لمدة 3 جولات · ضريبة الإيجار بقت ${this.s.rentTaxRate}%`, boom ? 'good' : 'bad');
    } else if (kind === 'project') {
      const g = pick(groups);
      const bonus = this.money(250_000);
      let n = 0;
      for (const k of this.board.filter((t) => t.kind === 'prop' && t.group === g).map((t) => t.i)) {
        const o = this.s.props[k]?.owner;
        if (o !== null && o !== undefined && !this.P(o).bankrupt) { this.gain(o, bonus); n++; }
      }
      this.s.rentTaxRate = RENT_TAX_PCT;
      this.showEvent('🏗️', 'مشروع قومي', `منطقة «${gname(g)}»: كل مالك عقار فيها +${fmt(bonus)}${n ? '' : ' (ما فيش ملاك)'} · ضريبة الإيجار بقت 3%`, 'good');
    } else {
      const per = this.money(50_000);
      for (const p of alive) {
        const n = this.ownedTiles(p.idx).length;
        if (n) this.charge(p.idx, n * per);
      }
      this.s.rentTaxRate = RENT_TAX_PCT + 1;
      this.showEvent('🧾', 'حملة ضرائب', `${fmt(per)} على كل عقار بيملكه اللاعب · ضريبة الإيجار بقت 7%`, 'bad');
    }
    this.persist();
    await this.wait(1600);
  }

  private finish() {
    this.s.phase = 'over';
    this.s.popup = null;
    this.s.ranking = this.ranking();
    const champion = this.P(this.s.ranking[0]);
    if (champion) voice.play(champion.id, 'victory');
    clearSave();
    this.s.ranking.forEach((idx, rank) => this.mood(idx, rank === 0 ? 'win' : rank === this.s.ranking.length - 1 ? 'lose' : 'sad', 0));
    sfx.win();
    this.emit();
  }


  /* تحذير قبل المحكمة: كاش اللاعب البشري قليل → يقولّه يرهن إيه أو يقترض (مرة كل 3 جولات) */
  private lastLowCashRound = -9;
  private lowCashWarning(p: Player) {
    if (!p.human || p.bankrupt || p.court) return;
    if (p.money >= this.settings.startCash * 0.25 || this.s.round - this.lastLowCashRound < 3) return;
    this.lastLowCashRound = this.s.round;
    const cand = this.ownedTiles(p.idx).filter((k) => {
      const st = this.s.props[k]; const t = this.board[k];
      if (!st || st.mortgaged || st.level > 0 || st.debt) return false;
      return !(t.group && this.groupTiles(t.group).some((g) => (this.s.props[g.i]?.level ?? 0) > 0));
    }).sort((a, b) => this.board[a].price - this.board[b].price);
    const loan = this.loanLimit(p.idx);
    const tip = cand.length
      ? `ارهن «${this.board[cand[0]].name}» وخد ${fmt(this.mortgageValue(cand[0]))} (اضغط على العقار على اللوحة واختار رهن)`
      : loan > 0
        ? `مفيش عقار ترهنه دلوقتي — تقدر تقترض لحد ${fmt(loan)} بضمان عقاراتك`
        : 'مفيش أصول تتصرف: بيع مبنى أو اتفق على صفقة تداول';
    this.toast(`⚠️ كاشك قليل (${fmt(p.money)}) — قربت من المحكمة`, 'warn', { icon: '⚠️', title: 'تحذير كاش قليل', reason: tip });
  }
  /* تذكير واحد مختصر لكل حاجة في البنك (قرض · رهن · أقساط · ضريبة) — كل جولتين */
  private lastBankReminderRound = -9;
  private bankReminder(p: Player) {
    if (!p.human || p.bankrupt || p.court) return;
    if (this.s.round - this.lastBankReminderRound < 2) return;
    const parts: string[] = [];
    if (p.loan?.owed) parts.push(`قرضك ${fmt(p.loan.owed)} (فايدة ${LOAN_INTEREST_PCT}% كل لفة) — «سدّد» بيسدده كامل`);
    const mortgaged = this.ownedTiles(p.idx).filter((k) => this.s.props[k].mortgaged);
    if (mortgaged.length) {
      const cost = mortgaged.reduce((sum, k) => sum + this.unmortgageCost(k), 0);
      parts.push(`${mortgaged.length} عقار مرهون (الإيجار عليهم واقف) — فك الرهن بـ ${fmt(cost)}`);
    }
    const debts = this.ownedTiles(p.idx).filter((k) => this.s.props[k].debt);
    if (debts.length) {
      const per = debts.reduce((sum, k) => sum + (this.s.props[k].debt?.amount ?? 0), 0);
      const left = Math.min(...debts.map((k) => this.s.props[k].debt?.left ?? 0));
      parts.push(`أقساط ${fmt(per)} كل لفة (أقرب عقار فاضل ${left} قسط)`);
    }
    if (this.settings.rentTax !== false) parts.push(`ضريبة الإيجار ${this.s.rentTaxRate}% من كل إيجار`);
    if (!parts.length) return;
    this.lastBankReminderRound = this.s.round;
    this.toast(`🏦 تذكير البنك: ${parts[0]}`, 'info', { icon: '🏦', title: 'تذكير البنك', reason: parts.join(' · ') });
  }
  private async playTurn(idx: number) {
    const p = this.P(idx);
    this.s.turn = idx;
    this.persist();
    this.s.banner = { id: this.uid++, text: `دور ${p.name}`, idx };
    this.s.phase = 'idle';
    this.emit();
    /* خرج من الحجز فعليًا (انتهت مدة التفويت) → صوت الخروج الآن فقط */
    if (p.skip === 0 && !p.inJail && this.jailed.delete(idx)) voice.play(p.id, 'jail-out');
    /* المحكمة الآلية: سداد أو عدّ تنازلي أو إفلاس — من غير أي تدخل */
    if (!this.courtCheck(idx)) return;
    voice.play(p.id, 'turn-start');
    this.later(() => { this.s.banner = null; this.emit(); }, 1500);
    this.lowCashWarning(p);
    this.bankReminder(p);
    await this.wait(700);
    if (p.skip > 0) {
      p.skip--;
      voice.play(p.id, 'bad-luck'); // لسه عالق — مش صوت خروج
      this.toast(`${p.name} عالق في زحمة الدائري ويفوّت دوره ⏳`, 'warn');
      this.mood(idx, 'sad');
      await this.wait(1500);
      return;
    }
    /* البوت يلعب كروته المحفوظة في أول دوره (الإنقاذ أولوية لو كاشه قليل) */
    if (!p.human && !p.bankrupt && (p.held ?? []).length) {
      const ids = [...p.held!].sort((a, b) => (a === 'L17' ? -1 : 0) - (b === 'L17' ? -1 : 0));
      for (const id of ids) {
        if (id === 'L17' && p.money > this.economy.salary * 0.5) continue; // الإنقاذ لوقت الحاجة
        this.playHeldCore(idx, id);
        await this.wait(900);
      }
    }
    if (!p.human && !p.bankrupt && !(p.frozen && p.frozen > 0)) { this.botFinance(idx); if (TRADING_ON && !this.s.dragon) await this.botTradeRound(idx); this.botBuildRound(idx); }
    if (p.inJail && !p.bankrupt) {
      const out = await this.jailTurn(idx);
      if (out !== 'free') {
        this.s.phase = 'idle';
        this.emit();
        await this.wait(500);
        return;
      }
    }
    let again = true;
    let doubles = 0;
    this.inExtraTurn = false;
    for (;;) {
      while (again && !p.bankrupt) {
        again = false;
        this.s.phase = 'awaitRoll';
        this.emit();
        if (p.human) await new Promise<void>((res) => { this.res.roll = res; });
        else await this.wait(900);
        this.res.roll = undefined;
        const [a, b] = await this.rollDice();
        if (a === b) {
          doubles++;
          if (doubles < 3) voice.play(p.id, 'doubles');
          if (doubles >= 3) {
            this.toast('3 مرات دبل ورا بعض! رايح السجن 🚔', 'bad');
            this.s.moving = idx;
            this.goJail(idx);
            this.emit();
            await this.wait(1200);
            this.s.moving = null;
            this.inExtraTurn = false;
            return;
          }
          this.toast(`دبل ${a}! ${p.name} يلعب تاني 🎲`, 'good');
          again = true;
        }
        await this.moveBy(idx, this.diceSteps(idx, a + b));
        await this.resolveTile(idx, 0);
        if (p.skip > 0 || p.inJail) again = false;
      }
      /* النرد الذهبي: دور إضافي فوري واحد بعد نهاية الدور (ممنوع يتسلسل) */
      if (p.extraTurn && !p.bankrupt && !p.inJail && p.skip <= 0) {
        p.extraTurn = false;
        this.inExtraTurn = true;
        again = true;
        doubles = 0;
        this.toast(`النرد الذهبي! دور إضافي فوري لـ ${p.name} 🎲✨`, 'good', { icon: '🎲', title: 'النرد الذهبي', reason: 'دور إضافي فوري واحد', who: p.name });
        this.emit();
        await this.wait(1300);
        continue;
      }
      break;
    }
    this.inExtraTurn = false;
    this.s.phase = 'idle';
    this.emit();
    await this.wait(500);
  }

  /* ---------- السجن ---------- */
  /** البوت بيبني في مجموعاته الكاملة (بناء متساوي) قبل رمي النرد، بنفس قواعد اللاعب */
  private botBuildRound(idx: number) {
    const p = this.P(idx);
    if (p.frozen && p.frozen > 0) return;
    const ai = this.botAI(idx);
    for (let guard = 0; guard < 6; guard++) {
      const cands = this.ownedTiles(idx).filter((k) => this.canBuild(idx, k))
        .sort((a, b) => this.s.props[a].level - this.s.props[b].level || this.board[a].price - this.board[b].price);
      if (!cands.length) return;
      const k = cands[0];
      if (p.money - buildCost(this.board[k]) < ai.buildReserve || Math.random() >= ai.buildChance) return;
      if (!this.doBuild(idx, k)) return;
    }
  }
  private goJail(idx: number) {
    const p = this.P(idx);
    voice.play(p.id, 'jail-in');
    p.pos = this.board.findIndex((t) => t.kind === 'jail'); p.inJail = true; p.jailTries = 0; p.skip = 0;
    this.jailed.add(idx);
    this.mood(idx, 'sad');
    this.persist();
    this.emit();
  }
  private releaseJail(idx: number, how: string) {
    const p = this.P(idx);
    p.inJail = false; p.jailTries = 0;
    this.jailed.delete(idx);
    voice.play(p.id, 'jail-out');
    this.toast(`${p.name} خرج من السجن (${how}) 🔓`, 'good');
    this.persist();
    this.emit();
  }
  /** دور اللاعب المحبوس: ادفع / كارت خروج / ارمي دبل. بيرجع 'free' لو يكمل دوره عادي */
  private async jailTurn(idx: number): Promise<'free' | 'moved' | 'stay'> {
    const p = this.P(idx);
    const fee = this.money(JAIL_FEE);
    const tries = p.jailTries ?? 0;
    const hasCard = (p.jailFree ?? 0) > 0;
    let choice: JailChoice;
    this.s.phase = 'decision';
    if (p.human) {
      this.s.popup = { type: 'jail', tries, fee, canPay: p.money >= fee, hasCard };
      this.emit();
      choice = await new Promise<JailChoice>((res) => { this.res.jail = res; });
    } else {
      this.toast(`${p.name} محبوس في السجن ⛓️`, 'warn');
      this.emit();
      await this.wait(1100);
      choice = hasCard ? 'card' : p.money >= fee * 4 ? 'pay' : 'roll';
    }
    if (choice === 'card' && hasCard) {
      p.jailFree = (p.jailFree ?? 1) - 1;
      this.releaseJail(idx, 'كارت خروج');
      await this.wait(900);
      return 'free';
    }
    if (choice === 'pay' && p.money >= fee) {
      this.charge(idx, fee);
      this.toast(`${p.name} دفع ${fmt(fee)} وخرج من السجن`, 'warn', { icon: '🔓', title: 'كفالة السجن', reason: 'دفع الكفالة وخرج', amount: fee, sign: '-', who: p.name });
      if (p.bankrupt) return 'stay';
      this.releaseJail(idx, 'دفع الكفالة');
      await this.wait(900);
      return 'free';
    }
    const [a, b] = await this.rollDice();
    if (a === b) {
      this.releaseJail(idx, `دبل ${a}`);
      await this.moveBy(idx, this.diceSteps(idx, a + b));
      await this.resolveTile(idx, 0);
      return 'moved';
    }
    p.jailTries = tries + 1;
    if (p.jailTries >= JAIL_MAX_TRIES) {
      this.toast(`${p.name} فشل ${JAIL_MAX_TRIES} مرات: بيدفع ${fmt(fee)} مضطر ويخرج`, 'bad', { icon: '⛓️', title: 'كفالة إجبارية', reason: `فشل ${JAIL_MAX_TRIES} محاولات في الخروج`, amount: fee, sign: '-', who: p.name });
      this.charge(idx, fee);
      if (p.bankrupt) return 'stay';
      this.releaseJail(idx, 'دفع مضطر');
      await this.moveBy(idx, this.diceSteps(idx, a + b));
      await this.resolveTile(idx, 0);
      return 'moved';
    }
    this.toast(`${p.name} ما جابش دبل (محاولة ${p.jailTries} من ${JAIL_MAX_TRIES}) ⛓️`, 'warn');
    this.mood(idx, 'sad');
    await this.wait(1300);
    return 'stay';
  }
  chooseJail(c: JailChoice) {
    if (!this.myLockedTurn()) return;
    const pop = this.s.popup;
    if (!pop || pop.type !== 'jail' || !this.res.jail) return;
    const p = this.human;
    if (c === 'pay' && p.money < pop.fee) { this.toast('رصيدك مش كفاية للكفالة', 'warn'); return; }
    if (c === 'card' && !(p.jailFree && p.jailFree > 0)) return;
    this.s.popup = null;
    const r = this.res.jail; this.res.jail = undefined;
    this.emit();
    r(c);
  }
  /** هل اللاعب البشري يقدر يبني/يرهن/يبيع الآن (قبل رمي النرد أو وهو في قرار السجن) */
  get canManage(): boolean {
    const cur = this.P(this.s.turn);
    if (!cur.human) return false;
    return this.s.phase === 'awaitRoll' || (this.s.phase === 'decision' && this.s.popup?.type === 'jail');
  }

  private async rollDice(): Promise<[number, number]> {
    if (this.isLocalTurn) voice.play(this.P(this.s.turn).id, 'dice-roll');
    const a = 1 + Math.floor(Math.random() * 6);
    const b = 1 + Math.floor(Math.random() * 6);
    this.s.dice = [a, b];
    this.s.rollId++;
    this.s.showDice = true;
    this.s.phase = 'rolling';
    sfx.dice();
    this.emit();
    await this.wait(2500);
    this.s.showDice = false;
    this.flushDeferredToasts();
    if (a === b) this.mood(this.s.turn, 'wow', 1800);
    this.emit();
    return [a, b];
  }

  private async moveBy(idx: number, steps: number) {
    const p = this.P(idx);
    const dir = steps >= 0 ? 1 : -1;
    this.s.phase = 'moving';
    this.s.moving = idx;
    for (let k = 0; k < Math.abs(steps); k++) {
      p.pos = (p.pos + dir + N) % N;
      if (dir > 0 && p.pos === 0) this.passStart(idx);
      /* صوت الخطوة: ماريمبا ناعمة بتطلع درجة مع كل خانة */
      sfx.step(k);
      this.emit();
      await this.wait(260);
    }
    this.s.moving = null;
    this.emit();
    await this.wait(250);
  }

  /** رمية النرد بعد «عكس الاتجاه» العالمي ثم «الطريق المظلم» الفردي */
  private diceSteps(idx: number, steps: number): number {
    return this.consumeReverse(idx, this.s.reverseDir > 0 ? -steps : steps);
  }

  /** «الطريق المظلم»: لو متفعّل على اللاعب، رميته الجاية تمشيه لورا */
  private consumeReverse(idx: number, steps: number): number {
    const p = this.P(idx);
    if (!p.reverseNext) return steps;
    p.reverseNext = undefined;
    this.toast(`الطريق المظلم! ${p.name} بيتحرك ${steps} خانات لورا 🌑`, 'warn', { icon: '🌑', title: 'الطريق المظلم', reason: 'حركة معكوسة لرمية واحدة — وقواعد الخانة اللي هيقف عليها تتطبق طبيعي', who: p.name });
    this.mood(idx, 'sad');
    return -steps;
  }

  private passStart(idx: number) {
    const p = this.P(idx);
    if (p.loan?.owed) {
      if (p.loanGrace && p.loanGrace > 0) {
        p.loanGrace--;
        if (p.human) this.toast(`ختم النجاة: فايدة القرض متجمّدة (فاضل ${p.loanGrace} لفة) 🕊️`, 'info');
      } else {
        const next = roundTo(p.loan.owed * (1 + LOAN_INTEREST_PCT / 100), this.step);
        if (next > p.loan.owed) p.loan.owed = next;
      }
      /* السداد التلقائي: لما الكاش يكفي القرض ويسيب نص مرتب احتياطي */
      const owed = p.loan?.owed ?? 0;
      const buffer = roundTo(this.economy.salary * 0.5, this.step);
      if (owed > 0 && p.money >= owed + buffer) this.repayLoan(idx);
      else if (owed > 0 && p.human) this.toast(`🤝 قرضك بقى ${fmt(owed)} (فايدة ${LOAN_INTEREST_PCT}% كل لفة)`, 'info', { icon: '🤝', title: 'تذكير القرض', reason: `المستحق ${fmt(owed)} · بيتسدد تلقائي لما كاشك يكفي، أو اضغط «سدّد»`, amount: owed, sign: '-', who: p.name });
    }
    /* تعويض المتأخر: اللي صافي ثروته أقل من 70% من المتصدر بياخد راتب +25% */
    const salary = this.isTrailing(idx) ? roundTo(this.economy.salary * 1.25, this.step) : this.economy.salary;
    this.gain(idx, salary);
    this.book('راتب', null, idx, salary, this.isTrailing(idx) ? 'عدّى البداية (تعويض المتأخر +25%)' : 'عدّى البداية');
    if (p.human) this.toast(`${p.name} عدّى البداية واستلم ${fmt(salary)} 🏁`, 'good', { icon: '🏁', title: 'الراتب', reason: 'عدّى على خانة البداية', amount: this.economy.salary, sign: '+', who: p.name });
    this.ownedTiles(idx).forEach((k) => {
      const st = this.s.props[k]; const t = this.board[k];
      if (!st.debt) return;
      if (p.money >= st.debt.amount) {
        p.money -= st.debt.amount;
        this.pop(idx, -st.debt.amount);
        st.debt.left--;
        this.book('قسط', idx, null, st.debt.amount, t.name);
        if (st.debt.left <= 0) { st.debt = null; this.toast(`${p.name} سدد آخر قسط على ${t.name} ✅`, 'good'); }
        else if (p.human) this.toast(`قسط ${t.name}: ${fmt(st.debt.amount)} (باقي ${st.debt.left})`, 'warn');
      } else {
        this.toast(`${p.name} ما قدرش يسدد قسط ${t.name} والبنك سحب العقار!`, 'bad');
        this.s.props[k] = { owner: null, level: 0, debt: null };
        this.book('سحب عقار', idx, null, 0, t.name);
      }
    });
  }

  /* ---------- tile resolution ---------- */
  private async resolveTile(idx: number, depth: number): Promise<void> {
    const p = this.P(idx);
    const t = this.board[p.pos];
    this.s.phase = 'landing';
    this.emit();
    /* تعليق صوتي على المكان الذي توقف عليه اللاعب فعليًا (لا أثناء المرور) */
    if (t.kind === 'prop') voice.playPlace(this.country.id, t.i, t.i);
    switch (t.kind) {
      case 'prop': await this.landProp(idx, t); break;
      case 'start':
        this.gain(idx, this.money(300_000));
        this.mood(idx, 'cheer');
        this.toast(`${p.name} وقف على البداية: بونص ${fmt(this.money(300_000))} 🎁`, 'good', { icon: '🎁', title: 'بونص البداية', reason: 'وقف على خانة البداية', amount: this.money(300_000), sign: '+', who: p.name });
        await this.wait(1100);
        break;
      case 'club':
        this.gain(idx, this.money(300_000));
        this.mood(idx, 'cheer');
        this.toast(`${p.name} زار البنك واستلم ${fmt(this.money(300_000))} 🏦`, 'good', { icon: '🏦', title: 'البنك', reason: 'وقف على البنك واستلم مكافأة', amount: this.money(300_000), sign: '+', who: p.name });
        await this.wait(1200);
        break;
      case 'chance':
      case 'stamp':
      case 'mixed':
        /* العاصفة الكبرى: قواعد الخانة تتطبق عدا سحب الكروت */
        if (!this.suppressDraw) await this.drawCard(idx, t.kind === 'mixed' ? (Math.random() < 0.5 ? 'chance' : 'stamp') : t.kind, depth);
        break;
      case 'disaster': {
        if ((p.immune ?? 0) > 0) {
          this.toast(`${p.name} نجا من كارثة الدائري بالحصانة الملكية 🛡️`, 'good', { icon: '🛡️', title: 'حصانة ملكية', reason: 'لا ضرائب ولا كوارث عليه الجولة دي', who: p.name });
          await this.wait(1100);
          break;
        }
        const amt = Math.max(this.money(500_000), roundTo(Math.max(0, p.money) * 0.06, this.step));
        voice.play(p.id, 'bad-luck');
        this.toast(`كارثة على الدائري! ${p.name} يدفع ${fmt(amt)} 🔧`, 'bad', { icon: '🔧', title: 'كارثة الدائري', reason: 'إصلاحات طارئة (6% من الكاش)', amount: amt, sign: '-', who: p.name });
        this.mood(idx, 'wow', 1200);
        await this.wait(500);
        this.mood(idx, 'sad');
        this.charge(idx, amt);
        await this.wait(1300);
        break;
      }
      case 'jail':
        p.skip = 1; this.jailed.add(idx); this.mood(idx, 'sad');
        voice.play(p.id, 'jail-in');
        this.toast(`${p.name} وقف على السجن واتحبس جولة (هيفوّت دوره الجاي) 🚔`, 'bad', { icon: '🚔', title: 'السجن', reason: 'وقف على البلاطة: محبوس جولة، هيفوّت دوره الجاي', who: p.name });
        this.persist();
        await this.wait(1200);
        break;
      case 'monorail': {
        const steps = 3 + Math.floor(Math.random() * 6);
        this.toast(`${p.name} ركب المترو وهيتقدم ${steps} خانات 🚇`, 'good');
        this.mood(idx, 'wow', 1600);
        await this.wait(1100);
        await this.moveBy(idx, steps);
        if (depth < 2) await this.resolveTile(idx, depth + 1);
        break;
      }
    }
  }

  /** قرار الشراء حسب مستوى ذكاء الكمبيوتر (سهل / متوسط / صعب) */
  private botBuyChoice(p: Player, t: Tile): BuyChoice {
    const ai = this.botAI(p.idx);
    const { down } = this.installmentPlan(t);
    // لو العقار ده هيكمّل مجموعة كاملة، البوت بيبقى متحمّس أكتر
    let nearGroup = false;
    if (t.group) {
      const grp = this.groupTiles(t.group);
      nearGroup = grp.length > 1 && grp.every((g) => g.i === t.i || this.s.props[g.i]?.owner === p.idx);
    }
    const boost = nearGroup ? ai.groupBoost : 0;

    if (p.money >= t.price + ai.cashBuffer && Math.random() < Math.min(1, ai.buyChance + boost)) return 'cash';
    if (this.settings.installments && p.money >= down + ai.cashBuffer * 0.6 && Math.random() < Math.min(1, ai.installChance + boost)) return 'install';
    if (p.money >= t.price + this.money(300_000) && Math.random() < ai.buyChance * 0.55) return 'cash';
    // البوت الصعب بيفضّل المزاد بدل ما يسيب العقار
    if (this.settings.auctions && ai.auctionFactor >= 1 && p.money > t.price * 0.6 && Math.random() < 0.4) return 'auction';
    return this.settings.auctions ? 'auction' : 'close';
  }

  private async landProp(idx: number, t: Tile) {
    const p = this.P(idx);
    const st = this.s.props[t.i];
    if (st.owner === null) {
      let choice: BuyChoice;
      if (p.frozen && p.frozen > 0) {
        /* تجميد الثروة: ممنوع شراء — العقار يفضل غير مملوك */
        this.toast(`${p.name} مجمّد 🧊 — ممنوع يشتري ${t.name} الجولة دي`, 'warn', { icon: '🧊', title: 'تجميد الثروة', reason: 'ممنوع شراء وبناء وتداول لحد نهاية الجولة', who: p.name });
        this.mood(idx, 'sad');
        await this.wait(1300);
        return;
      }
      if (p.human) {
        this.s.popup = { type: 'buy', tile: t.i, deadline: Date.now() + 45_000 };
        this.s.phase = 'decision';
        this.mood(idx, 'wow', 1500);
        sfx.card();
        this.emit();
        choice = await new Promise<BuyChoice>((res) => {
          this.res.buy = res;
          this.decisionTimer = this.setT(() => this.chooseBuy('timeout'), 45_000);
        });
      } else {
        await this.wait(900);
        choice = this.botBuyChoice(p, t);
      }
      if (choice === 'cash' || choice === 'install') {
        this.purchase(idx, t, choice === 'install');
        await this.wait(1200);
      } else if (choice === 'auction' || choice === 'timeout') {
        voice.play(p.id, 'refuse');
        if (this.settings.auctions) {
          this.toast(`${p.name} سابها للمزاد: ${t.name}`, 'info');
          await this.runAuction(t.i, idx);
        }
      } else if (choice === 'close') {
        voice.play(p.id, 'refuse');
      }
    } else if (st.owner === idx) {
      await this.offerBuild(idx, t);
    } else {
      const owner = this.P(st.owner);
      if (this.areAllied(idx, owner.idx) || this.allyExpBetween(idx, owner.idx)) {
        if (p.human || owner.human) this.toast(`تحالفك مع ${owner.name} وفّر عليك إيجار ${t.name} 🛡️`, 'good', { icon: '🛡️', title: 'تحالف', reason: `مفيش إيجار بينك وبين ${owner.name} على ${t.name} (اتوفّر ${fmt(this.rentOf(t.i))})`, who: p.name });
        this.persist();
        await this.wait(1400);
        return;
      }
      /* الحصانة الملكية / تجميد الإيجار: لا إيجار على اللاعب ده — معطّلتان أثناء زيارة التنين الملكي */
      if (((p.immune ?? 0) > 0 || (p.rentFreeze ?? 0) > 0) && !this.s.dragon) {
        const why = (p.immune ?? 0) > 0 ? 'الحصانة الملكية 🛡️' : 'تجميد الإيجار 🧾';
        this.toast(`${p.name} نجا من إيجار ${t.name} (${why})`, 'good', { icon: (p.immune ?? 0) > 0 ? '🛡️' : '🧾', title: 'نجاة من الإيجار', reason: `${why}: لا إيجار على ${t.name} (اتوفّر ${fmt(this.rentOf(t.i))})`, who: p.name });
        this.mood(idx, 'cheer');
        await this.wait(1200);
        return;
      }
      /* تخفيف الإيجار عن الأضعف: لو أضعف لاعب وصافي ثروته أقل من 60% من المتصدر، إيجاره -25% */
      const baseRent = this.rentOf(t.i);
      const relief = this.isWeakest(idx);
      let rent = relief ? roundTo(baseRent * 0.75, this.step) : baseRent;
      /* سوق التحالفات: الإيجار بين طرفي الاتفاق متنصّف */
      if (this.pactBetween(idx, owner.idx)) {
        rent = roundTo(rent * 0.5, this.step);
        if (p.human || owner.human) this.toast(`اتفاق سوق التحالفات: إيجار ${t.name} اتنصّف بين ${p.name} و${owner.name} 🤝`, 'good', { icon: '🤝', title: 'سوق التحالفات', reason: `إيجار مخفّض 50% بالاتفاق (اتوفّر ${fmt(rent)})`, who: p.name });
      }
      /* نيزك الفراعنة: الإيجارات -25% للجميع */
      if (this.s.meteor > 0) rent = roundTo(rent * 0.75, this.step);
      /* انقلاب السوق المصري: الإيجارات مضاعفة للجميع */
      if (this.s.rentDouble > 0) rent = roundTo(rent * 2, this.step);
      /* التنين الملكي: الإيجارات مضاعفة طوال الزيارة */
      if (this.s.dragon) rent = roundTo(rent * 2, this.step);
      /* انهيار العقارات: إيراد المالك -pct% (عدا صاحب الكارت) */
      if (this.s.rentCut && owner.idx !== this.s.rentCut.exempt) rent = roundTo(rent * (1 - this.s.rentCut.pct / 100), this.step);
      /* تاج الأرباح: إيجارات المالك +15% أثناء المدة */
      if ((owner.rentBoost ?? 0) > 0) rent = roundTo(rent * 1.15, this.step);
      /* تاج الملك: إيجارات المالك +pct% أثناء المدة */
      if (owner.crown && owner.crown.left > 0) rent = roundTo(rent * (1 + owner.crown.pct / 100), this.step);
      /* حرز الحماية المسلّح: أول إيجار يدفعه اللاعب يتنصّف */
      if ((p.armed ?? []).includes('c05')) {
        rent = roundTo(rent * 0.5, this.step);
        p.armed = p.armed!.filter((x) => x !== 'c05'); if (!p.armed.length) p.armed = undefined;
        this.toast(`حرز الحماية 🔮: إيجار ${p.name} على ${t.name} اتنصّف (اتوفّر ${fmt(rent)})`, 'good', { icon: '🔮', title: 'حرز الحماية', reason: 'الحرز المسلّح نصّف الإيجار واتكسر', amount: rent, sign: '-', who: p.name });
      }
      /* التضحية الذهبية: أول إيجار بعد التضحية يتنصّف */
      if (p.sacrifice) {
        rent = roundTo(rent * 0.5, this.step);
        p.sacrifice = undefined;
        this.toast(`التضحية الذهبية ⚱️: أول إيجار على ${p.name} اتنصّف (اتوفّر ${fmt(rent)})`, 'good', { icon: '⚱️', title: 'التضحية الذهبية', reason: 'مكافأة التضحية: تنصيف أول إيجار', amount: rent, sign: '-', who: p.name });
      }
      /* انقلاب السوق المصري: البنك يغطّي أول إيجار مستحق على صاحب الكارت */
      if (p.rentCover) {
        p.rentCover = undefined;
        this.toast(`انقلاب السوق المصري 📈: البنك غطّى إيجار ${t.name} عن ${p.name} (اتوفّر ${fmt(rent)})`, 'good', { icon: '📈', title: 'انقلاب السوق المصري', reason: 'أول إيجار مستحق عليك يدفعه البنك', amount: rent, sign: '+', who: p.name });
        this.mood(idx, 'cheer');
        this.persist();
        await this.wait(1300);
        return;
      }
      /* مصادرة الأرباح: لو المالك تحت مصادرة، الإيجار (والضريبة عليه) يروحوا لصاحب الكارت بدله */
      const seized = owner.seizeTo && owner.seizeTo.left > 0 && !this.P(owner.seizeTo.to).bankrupt;
      const receiver = seized ? this.P(owner.seizeTo!.to) : owner;
      voice.playAny(p.id, p.money < rent ? ['insufficient', 'owned-other', 'pay-rent'] : ['owned-other', 'pay-rent']);
      voice.play(receiver.id, 'collect-rent');
      let tax = 0;
      if (this.settings.rentTax !== false && rent > 0) tax = Math.max(this.step, roundTo(rent * this.s.rentTaxRate / 100, this.step));
      this.toast(`${p.name} دفع إيجار ${fmt(rent)} لـ ${receiver.name} على ${t.name}${seized ? ' (مصادرة أرباح 🏴)' : ''}`, 'bad', { icon: seized ? '🏴' : '🏠', title: seized ? 'مصادرة أرباح' : 'إيجار', reason: `لـ ${receiver.name} على ${t.name}${seized ? ` بدل ${owner.name} (مصادرة)` : ''}${tax ? ` · البنك خصم ضريبة ${fmt(tax)} (${this.s.rentTaxRate}%)` : ''}`, amount: rent, sign: '-', who: p.name });
      this.mood(idx, 'sad');
      this.mood(receiver.idx, 'cheer');
      if (seized) this.mood(owner.idx, 'sad');
      this.transfer(idx, receiver.idx, rent);
      this.book(seized ? 'إيجار مصادَر' : 'إيجار', idx, receiver.idx, rent, seized ? `${t.name} (مصادرة من ${owner.name})` : t.name);
      if (tax) { this.charge(receiver.idx, tax); this.book('ضريبة إيجار', receiver.idx, null, tax, `${t.name} (${this.s.rentTaxRate}%)`); }
      this.persist();
      await this.wait(1600);
    }
  }

  private purchase(idx: number, t: Tile, inst: boolean) {
    const p = this.P(idx);
    const st = this.s.props[t.i];
    /* منع غش: الشراء ذرّي — رصيد مش كافي يعني لا خصم ولا ملكية ولا قيد */
    const due = inst ? this.installmentPlan(t).down : t.price;
    if (p.money < due) { this.toast(`${p.name} رصيده مش كفاية لشراء ${t.name}`, 'warn'); return; }
    voice.play(p.id, 'buy');
    if (!inst) {
      p.money -= t.price;
      this.pop(idx, -t.price);
      this.book('شراء', idx, null, t.price, t.name);
    } else {
      const plan = this.installmentPlan(t);
      p.money -= plan.down;
      this.pop(idx, -plan.down);
      st.debt = { left: plan.count, amount: plan.amount };
      this.book('شراء بالتقسيط', idx, null, plan.down, `${t.name} (مقدّم)`);
    }
    st.owner = idx; st.level = 0;
    this.persist();
    this.burst(t.i, p.color);
    this.checkGroupCele(idx, t.i);
    this.mood(idx, 'cheer');
    sfx.buy();
    this.toast(`${p.name} اشترى ${t.name} ${inst ? 'بالتقسيط' : 'كاش'} 🎉`, 'good', { icon: '🎉', title: 'شراء عقار', reason: `${t.name} ${inst ? '(بالتقسيط)' : '(كاش)'}`, amount: inst ? this.installmentPlan(t).down : t.price, sign: '-', who: p.name });
  }

  private async offerBuild(idx: number, t: Tile) {
    const p = this.P(idx);
    if (!this.canBuild(idx, t.i)) { await this.wait(500); return; }
    const cost = buildCost(t);
    if (p.human) {
      if (p.money < cost) { this.toast(`وصلت لعقارك ${t.name} (رصيدك مش كفاية للبناء)`, 'info'); await this.wait(900); return; }
      this.s.popup = { type: 'build', tile: t.i };
      this.s.phase = 'decision';
      this.emit();
      const yes = await new Promise<boolean>((res) => { this.res.build = res; });
      if (yes) this.doBuild(idx, t.i);
    } else {
      const ai = this.botAI(idx);
      await this.wait(700);
      if (p.money - cost >= ai.buildReserve && Math.random() < ai.buildChance) this.doBuild(idx, t.i);
    }
    await this.wait(700);
  }

  private doBuild(idx: number, tile: number): boolean {
    const p = this.P(idx); const t = this.board[tile]; const st = this.s.props[tile];
    const cost = this.s.meteor > 0 ? roundTo(buildCost(t) * 0.75, this.step) : buildCost(t);
    if (p.frozen && p.frozen > 0) return false; // تجميد الثروة: ممنوع بناء
    if (!st || !this.canBuild(idx, tile) || p.money < cost) return false;
    p.money -= cost;
    st.level++;
    this.book('بناء', idx, null, cost, `${LEVEL_NAMES[st.level]} في ${t.name}`);
    this.persist();
    this.pop(idx, -cost);
    this.burst(tile, p.color);
    this.mood(idx, 'cheer');
    sfx.buy();
    voice.play(p.id, 'build');
    this.toast(`${p.name} بنى ${LEVEL_NAMES[st.level]} في ${t.name} 🏗️${this.s.meteor > 0 ? ' (خصم النيزك -25% 🌠)' : ''}`, 'good', { icon: '🏗️', title: 'بناء', reason: `${LEVEL_NAMES[st.level]} في ${t.name}${this.s.meteor > 0 ? ' · خصم نيزك الفراعنة 25%' : ''}`, amount: cost, sign: '-', who: p.name });
    return true;
  }

  /* ---------- cards ---------- */
  private async drawCard(idx: number, deck: 'chance' | 'stamp', depth: number) {
    const p = this.P(idx);
    /* نقطة سحب مؤهلة: فرصة الكارت الأسطوري هي LEGEND_CHANCE من data.ts (حالياً 20%)، من المجموعة المنفصلة */
    const legendary = LEGEND_ENABLED.size > 0 && Math.random() < LEGEND_CHANCE;
    const legendId = legendary ? this.drawLegendId(idx) : null;
    const card: CardDef | LegendDef = legendId
      ? LEGEND_CARDS.find((c) => c.id === legendId)!
      : this.drawNormalCard(deck);
    this.s.card = { card, id: this.uid++ };
    this.s.phase = 'card';
    if (legendId) sfx.legend();
    else if (deck === 'stamp') { sfx.reveal((card as CardDef).cat); sfx.courtWarn(); }
    else sfx.reveal((card as CardDef).cat);
    voice.play(p.id, 'card-draw');
    this.emit();
    if (p.human) await new Promise<void>((res) => { this.res.card = res; });
    else {
      /* الأسطوري: الديالوج بيأخر القراءة 1.75ث عشان مؤثر الاشتعال ياخد لحظته — البوت يستنى نفس اللحظة قبل ما يدور على القراءة */
      if (legendId) await new Promise<void>((r) => setTimeout(r, 1800));
      /* البوت برضه يستنى القراءة الصوتية للكارت تخلص (بحد أقصى 12 ثانية) عشان الكل يسمعها */
      const reading = currentCardReading();
      if (reading) await Promise.race([reading, this.wait(legendId ? 22000 : 12000)]);
      await this.wait(600);
    }
    /* منع غش: نفس الكارت (بنفس id) ميتطبقش مرتين */
    const cardId = this.s.card!.id;
    this.s.card = null;
    stopCardReading();
    this.emit();
    this.flushDeferredToasts(); // الإشعارات المؤجلة تظهر بعد ما الكشف يقفل
    if (this.appliedCards.has(cardId)) return;
    this.appliedCards.add(cardId);
    if (card.deck === 'legend') {
      const lc = card as LegendDef;
      if (lc.holdable) {
        /* كارت محفوظ: يدخل الجيب ويتلعب وقت ما صاحبه يحب في دوره */
        p.held = [...(p.held ?? []), lc.id];
        this.persist();
        this.mood(idx, 'cheer');
        this.toast(`${lc.title} اتحفظ في جيب ${p.name} 🃏 — يلعبه في أي دور من أدواره`, 'good', { icon: lc.icon, title: lc.title, reason: 'كارت محفوظ: العبه من زرار «كروتي» في دورك', who: p.name });
        await this.wait(1300);
      } else await this.applyLegend(idx, lc, depth);
    }
    else await this.applyCard(idx, card as CardDef, depth);
  }

  /** لعب كارت أسطوري محفوظ: في دورك فقط وقبل/بعد الرمية (طور الدور)، والنرد الذهبي ممنوع جوه دور إضافي */
  playHeld(cardId: string): boolean {
    const idx = this.s.turn;
    const p = this.P(idx);
    if (!p || !p.human || p.bankrupt) return false;
    if (this.s.phase !== 'awaitRoll' && this.s.phase !== 'idle') return false;
    return this.playHeldCore(idx, cardId);
  }
  private playHeldCore(idx: number, cardId: string): boolean {
    const p = this.P(idx);
    if (!(p.held ?? []).includes(cardId)) return false;
    const card = LEGEND_CARDS.find((c) => c.id === cardId);
    if (!card || !card.holdable) return false;
    if (card.fx.t === 'rescue' && p.rescued) { this.toast('عودة من الإفلاس اتلعبت قبل كده في الماتش ده 🚑', 'warn'); return false; }
    if (card.fx.t === 'goldenDice' && this.inExtraTurn) { this.toast('النرد الذهبي ممنوع جوه دور إضافي 🎲', 'warn'); return false; }
    if (card.fx.t === 'goldenSacrifice' && this.inExtraTurn) { this.toast('التضحية الذهبية ممنوعة جوه دور إضافي ⚱️', 'warn'); return false; }
    if (card.fx.t === 'goldenSacrifice' && p.money <= 0) { this.toast('التضحية الذهبية محتاجة كاش تدفع منه 10% ⚱️', 'warn'); return false; }
    /* شروط الكروت الجديدة قبل ما تتشال من الجيب */
    if ((card.fx.t === 'revealHand' || card.fx.t === 'darkPath' || card.fx.t === 'tradePact' || card.fx.t === 'courtFine' || card.fx.t === 'pushBack' || card.fx.t === 'royalJail' || card.fx.t === 'skipTurn' || card.fx.t === 'alliance' || card.fx.t === 'freeze' || card.fx.t === 'immunityBreaker' || card.fx.t === 'randomTeleport' || card.fx.t === 'debtAudit' || card.fx.t === 'dragonWrath' || card.fx.t === 'curseLeader') && !this.legendTargets(idx).length) { this.toast('مفيش منافس مؤهل دلوقتي', 'warn'); return false; }
    if ((card.fx.t === 'royalImmunity' || card.fx.t === 'rentFreeze') && (p.immuneBlock ?? 0) > 0) { this.toast('حصانتك مكسورة بكاسر الحصانة — ممنوع تجديدها دلوقتي 🔨', 'warn'); return false; }
    if (card.fx.t === 'retaliate' && !this.legendTargetsFor(idx, card).length) { this.toast('غضب الكوبرا بيشتغل على لاعب استهدفك بكارت عدائي قبل كده 🐍', 'warn'); return false; }
    if (card.fx.t === 'secretPassage' && !this.board.some((t) => t.kind === 'prop' && this.s.props[t.i]?.owner === null && !this.s.props[t.i]?.mortgaged)) { this.toast('الممر السري: مفيش عقار غير مملوك مؤهل دلوقتي 🕳️', 'warn'); return false; }
    if (card.fx.t === 'stealTurn') {
      const n = this.s.players.length;
      let next = -1;
      for (let k = 1; k < n; k++) { const c = (idx + k) % n; if (!this.P(c).bankrupt) { next = c; break; } }
      if (next < 0 || this.P(next).inJail || this.P(next).skip > 0) { this.toast('سرقة الدور: اللاعب التالي مش متاح (محبوس أو موقوف) 🌀', 'warn'); return false; }
    }
    if (card.fx.t === 'breakAlliance' && !this.s.alliances.length) { this.toast('مفيش تحالف قائم يتكسر 🗡️', 'warn'); return false; }
    if (card.fx.t === 'debtGrace' && !(p.loan?.owed && p.money >= p.loan.owed / 2)) { this.toast('ختم النجاة بيشتغل لو عليك قرض وكاشك يغطّي نصّه 🕊️', 'warn'); return false; }
    if (card.fx.t === 'freeBuild' && !this.ownedTiles(idx).some((k) => this.canBuild(idx, k))) { this.toast('مفيش عقار عندك مؤهل للبناء دلوقتي 🏗️', 'warn'); return false; }
    const at = p.held!.indexOf(cardId);
    p.held = p.held!.filter((_, i) => i !== at); // يشيل نسخة واحدة بس — ممكن نفس الكارت يتسحب مرتين
    this.persist();
    /* كروت بتحتاج اختيار هدف (منافس أو خانة): مسار غير متزامن بعد ما الكارت يتشال */
    if (card.fx.t === 'revealHand' || card.fx.t === 'darkPath' || card.fx.t === 'tradePact' || card.fx.t === 'breakAlliance' || card.fx.t === 'freeBuild' || card.fx.t === 'courtFine'
      || card.fx.t === 'pushBack' || card.fx.t === 'royalJail' || card.fx.t === 'skipTurn' || card.fx.t === 'retaliate' || card.fx.t === 'alliance'
      || card.fx.t === 'teleportChoice' || card.fx.t === 'secretPassage' || card.fx.t === 'storm'
      || card.fx.t === 'freeze' || card.fx.t === 'immunityBreaker' || card.fx.t === 'randomTeleport' || card.fx.t === 'debtAudit' || card.fx.t === 'dragonWrath' || card.fx.t === 'curseLeader') {
      void this.playHeldTargeted(idx, card);
      return true;
    }
    switch (card.fx.t) {
      case 'royalImmunity':
        p.immune = card.fx.rounds;
        this.toast(`${p.name} فعّل الحصانة الملكية: لا إيجارات ولا ضرائب مؤهلة عليه جولتين كاملتين 🛡️`, 'good', { icon: card.icon, title: card.title, reason: 'حصانة جولتين كاملتين (لا تشمل ديونًا سابقة)', who: p.name });
        break;
      case 'estateFortress':
        p.fortress = card.fx.rounds;
        this.toast(`حصن الفراعنة 🏰: عقارات ${p.name} محصّنة من أي استهداف (مزاد، عرض شراء، صيانة، مصادرة) جولة كاملة`, 'good', { icon: card.icon, title: card.title, reason: 'تحصين عقارات جولة كاملة', who: p.name });
        break;
      case 'royalCrown':
        p.crown = { pct: card.fx.pct, left: card.fx.rounds };
        this.toast(`تاج الملك 💛: إيجارات ${p.name} +${card.fx.pct}% جولتين، والكروت العدائية (نادر/ملحمي) بتتصد عنه`, 'good', { icon: card.icon, title: card.title, reason: `+${card.fx.pct}% إيراد + صد الكروت العادية`, who: p.name });
        break;
      case 'rentFreeze':
        p.rentFreeze = card.fx.rounds;
        this.toast(`${p.name} جمّد إيجاراته: محدش هيحصل إيجار منه جولتين كاملتين 🧾`, 'good', { icon: card.icon, title: card.title, reason: 'تجميد إيجار جولتين كاملتين (الإيجارات المؤجلة لا تتراكم)', who: p.name });
        break;
      case 'rescue': {
        const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step);
        p.rescued = true;
        this.gain(idx, v);
        this.book('كارت أسطوري', null, idx, v, `${card.title} (دعم = مرتبين كاملين)`);
        this.toast(`عودة من الإفلاس! البنك دعم ${p.name} بـ ${fmt(v)} 🚑`, 'good', { icon: card.icon, title: card.title, reason: 'دعم = مرتبين كاملين لتسوية الالتزامات (مرة واحدة في الماتش)', amount: v, sign: '+', who: p.name });
        break;
      }
      case 'goldenDice':
        p.extraTurn = true;
        this.toast(`${p.name} جهّز النرد الذهبي: دور إضافي فوري بعد دوره ده 🎲`, 'good', { icon: card.icon, title: card.title, reason: 'دور إضافي واحد (ممنوع تلعبه جوه دور إضافي)', who: p.name });
        break;
      case 'debtGrace': {
        const owed = p.loan!.owed;
        const half = roundTo(owed / 2, this.step);
        p.money -= half;
        p.loan = { owed: owed - half };
        p.loanGrace = card.fx.dueRounds;
        this.book('سداد قرض', idx, null, half, `${card.title}: نصف القرض والباقي بلا فوايد ${card.fx.dueRounds} لفة`);
        this.pop(idx, -half);
        this.toast(`ختم النجاة 🕊️: ${p.name} سدد ${fmt(half)} (نص قرضه) والباقي ${fmt(p.loan.owed)} بلا فوايد ${card.fx.dueRounds} لفة`, 'good', { icon: card.icon, title: card.title, reason: 'نصف القرض اتسدد والباقي اتجمّد بلا فوايد', amount: half, sign: '-', who: p.name });
        break;
      }
      case 'mystery':
        this.applyMystery(idx, card);
        break;
      case 'meteor':
        this.s.meteor = card.fx.rounds;
        this.toast(`نيزك الفراعنة 🌠: جولة كاملة الإيجارات وتكاليف البناء -25% على الجميع`, 'warn', { icon: card.icon, title: card.title, reason: 'تخفيض جماعي مؤقت — ينتهي مع بداية الجولة الجاية', who: p.name });
        break;
      /* دفعة 1: الدروع المسلّحة — بتفضل فعّالة لحد ما أول هجوم مؤهل يستهلكها */
      case 'armShield': case 'armCobra': case 'armFate': case 'armRentHalf': case 'armBlack': case 'armGold': {
        p.armed = [...(p.armed ?? []).filter((x) => x !== card.id), card.id];
        const armMsg: Record<string, string> = {
          c01: 'أول كارت عدائي عليه هيختفي تمامًا 🛡️',
          c02: 'أول هجوم عليه هيرتد على مهاجمه 🐍',
          c03: 'أول خصم فلوس عليه هيتدفع من كاش المهاجم 🃏',
          c05: 'أول إيجار يدفعه هيتنصّف 🔮',
          c07: 'أول هجوم عليه يتلغى + غرامة 5% على المهاجم ⬛',
          c08: 'أول غرامة عليه ترتد مضاعفة ✨',
        };
        this.toast(`${p.name} اتسلّح بـ «${card.title}»: ${armMsg[card.id] ?? card.text}`, 'good', { icon: card.icon, title: card.title, reason: 'تسليح دفاعي — يتفعّل تلقائيًا عند أول هجوم مؤهل', who: p.name });
        break;
      }
      case 'goldenSacrifice': {
        const pay = roundTo(Math.max(0, p.money) * 0.10, this.step);
        if (pay > 0) { p.money -= pay; this.pop(idx, -pay); this.book('كارت أسطوري', idx, null, pay, `${card.title}: 10% من الكاش`); }
        p.extraTurn = true;
        p.sacrifice = true;
        this.toast(`التضحية الذهبية ⚱️: ${p.name} دفع ${fmt(pay)} — دور إضافي فوري وأول إيجار عليه متنصّف`, 'warn', { icon: card.icon, title: card.title, reason: '10% من الكاش مقابل دور إضافي وتنصيف أول إيجار', amount: pay, sign: '-', who: p.name });
        break;
      }
      case 'doubleDraw': {
        const pool = ['salary', 'boost', 'immune', 'charm'].sort(() => Math.random() - 0.5).slice(0, 2);
        const parts: string[] = [];
        for (const f of pool) {
          if (f === 'salary') { const v = roundTo(this.economy.salary, this.step); this.gain(idx, v); this.book('كارت أسطوري', null, idx, v, `${card.title}: مكافأة مرتب`); parts.push(`مكافأة مرتب كامل +${fmt(v)} ✨`); }
          else if (f === 'boost') { p.rentBoost = 2; parts.push('تاج الأرباح: إيجاراتك +15% جولتين 👑'); }
          else if (f === 'immune') { if ((p.immuneBlock ?? 0) > 0) parts.push('حصانة مسدودة بكاسر الحصانة 🔨'); else { p.immune = 1; parts.push('حصانة جولة كاملة 🛡️'); } }
          else { p.armed = [...(p.armed ?? []).filter((x) => x !== 'c05'), 'c05']; parts.push('حرز حماية مسلّح 🔮'); }
        }
        this.toast(`الكارت المزدوج 🎴 لـ ${p.name}: ${parts.join(' + ')}`, 'good', { icon: card.icon, title: card.title, reason: parts.join(' + '), who: p.name });
        break;
      }
      case 'royalGamble': {
        const roll = 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
        if (roll >= 7) {
          const rich = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => b.money - a.money)[0];
          if (!rich) { this.toast(`${card.title} 🎰: الرمية ${roll} — بس مفيش منافس مؤهل`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name }); break; }
          const v = roundTo(Math.max(0, rich.money) * 0.15, this.step);
          if (v > 0) { this.transfer(rich.idx, idx, v); this.book('كارت أسطوري', rich.idx, idx, v, `${card.title}: رمية ${roll} — 15% من كاش الأغنى`); this.mood(rich.idx, 'sad'); }
          this.toast(`القمار الملكي 🎰: ${p.name} رمى ${roll} وكسب! ${rich.name} دفع ليه ${fmt(v)} (15% من كاشه)`, 'good', { icon: card.icon, title: card.title, reason: `رمية ${roll} ≥ 7: 15% من كاش أغنى منافس`, amount: v, sign: '+', who: p.name });
        } else {
          const loss = roundTo(Math.max(0, p.money) * 0.08, this.step);
          if (loss > 0) { p.money -= loss; this.pop(idx, -loss); this.book('كارت أسطوري', idx, null, loss, `${card.title}: رمية ${roll} — خسارة 8%`); }
          this.toast(`القمار الملكي 🎰: ${p.name} رمى ${roll} وخسر ${fmt(loss)} (8% من كاشه)`, 'bad', { icon: card.icon, title: card.title, reason: `رمية ${roll} < 7: خسارة 8% من الكاش`, amount: loss, sign: '-', who: p.name });
        }
        break;
      }
      case 'devilDeal': {
        const v = roundTo(this.economy.salary * 3, this.step);
        this.gain(idx, v);
        p.devilDue = card.fx.rounds;
        this.book('كارت أسطوري', null, idx, v, `${card.title}: 3 مرتبات مقدمًا`);
        this.toast(`صفقة الشيطان 😈: ${p.name} خد ${fmt(v)} (3 مرتبات) — وهيدفع 4% من كاشه كل جولة ${card.fx.rounds} جولات`, 'warn', { icon: card.icon, title: card.title, reason: `3 مرتبات الآن مقابل 4% من الكاش كل جولة (${card.fx.rounds} جولات)`, amount: v, sign: '+', who: p.name });
        break;
      }
      case 'assetBonus': {
        const n = this.ownedTiles(idx).length;
        const v = Math.min(roundTo(this.economy.salary * 0.25 * n, this.step), roundTo(this.economy.salary * 2, this.step));
        if (v <= 0) { this.toast(`${card.title}: ${p.name} ميملكش عقارات — الكارت بلا أثر`, 'info', { icon: card.icon, title: card.title, reason: 'المكافأة بتحتاج عقارًا واحدًا على الأقل', who: p.name }); break; }
        this.gain(idx, v);
        this.book('كارت أسطوري', null, idx, v, `${card.title}: ربع مرتب × ${n} عقار`);
        this.toast(`منجم الذهب ⛏️: ${p.name} كسب ${fmt(v)} (ربع مرتب عن كل عقار من ${n})`, 'good', { icon: card.icon, title: card.title, reason: `ربع مرتب × ${n} عقار (بحد أقصى مرتبين)`, amount: v, sign: '+', who: p.name });
        break;
      }
      case 'revenueBoost':
        p.rentBoost = card.fx.rounds;
        this.toast(`تاج الأرباح 👑: إيجارات ${p.name} +${card.fx.pct}% لمدة ${card.fx.rounds === 2 ? 'جولتين' : `${card.fx.rounds} جولات`}`, 'good', { icon: card.icon, title: card.title, reason: 'إيجارات عقاراتك أعلى أثناء المدة', who: p.name });
        break;
      /* دفعة 2: الحركة والتحكم والتحالفات */
      case 'stealTurn': {
        const n = this.s.players.length;
        let next = -1;
        for (let k = 1; k < n; k++) { const c = (idx + k) % n; if (!this.P(c).bankrupt) { next = c; break; } }
        const nv = this.P(next);
        if (this.guardAttack(idx, next, card)) break;
        nv.lastAttacker = idx;
        nv.skip = 1; this.jailed.add(next);
        p.extraTurn = true;
        this.mood(next, 'sad');
        this.toast(`سرقة الدور 🌀: ${p.name} هيلعب دور إضافي و${nv.name} هيفوّت دوره`, 'good', { icon: card.icon, title: card.title, reason: 'دور إضافي ليك والتالي يفوّت دوره', who: p.name });
        break;
      }
      case 'reverseDirection':
        this.s.reverseDir = card.fx.rounds;
        this.toast(`عكس الاتجاه 🔃: الحركة على اللوحة بقت معكوسة للجميع ${card.fx.rounds === 1 ? 'جولة كاملة' : `${card.fx.rounds} جولات`}`, 'warn', { icon: card.icon, title: card.title, reason: 'كل الرميات الجاية تمشي بالعكس', who: p.name });
        break;
      case 'rentDouble':
        this.s.rentDouble = card.fx.rounds;
        if (card.fx.coverFirstRent) p.rentCover = true;
        this.toast(`انقلاب السوق المصري 📈: الإيجارات مضاعفة ${card.fx.rounds === 1 ? 'جولة كاملة' : `${card.fx.rounds} جولات`} والبنك هيغطّي أول إيجار عليك`, 'warn', { icon: card.icon, title: card.title, reason: 'إيجارات مضاعفة للجميع + أول إيجار عليك على البنك', who: p.name });
        break;
      case 'freeLoan': {
        const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step);
        this.gain(idx, v);
        p.freeLoan = { amount: v, left: card.fx.dueRounds };
        this.book('كارت أسطوري', null, idx, v, `${card.title}: قرض بلا فوايد`);
        this.toast(`مدد الخير 🌙: ${p.name} خد قرض بلا فوايد ${fmt(v)} — يتسدد تلقائيًا بعد ${card.fx.dueRounds} جولات`, 'good', { icon: card.icon, title: card.title, reason: `مرتب كامل بلا فوايد — السداد بعد ${card.fx.dueRounds} جولات`, amount: v, sign: '+', who: p.name });
        break;
      }
      case 'rentCutGlobal':
        this.s.rentCut = { pct: card.fx.pct, left: card.fx.rounds, exempt: idx };
        this.toast(`انهيار العقارات 🏚️: إيرادات الإيجار -${card.fx.pct}% على الجميع عدا ${p.name} ${card.fx.rounds === 1 ? 'جولة كاملة' : `${card.fx.rounds} جولات`}`, 'warn', { icon: card.icon, title: card.title, reason: 'تخفيض جماعي — صاحب الكارت مستثنى', who: p.name });
        break;
    }
    this.mood(idx, 'cheer');
    sfx.legend();
    voice.playAny(p.id, ['reward', 'good-luck']);
    this.emit();
    return true;
  }
  /** علم داخلي: هل الدور الحالي دور إضافي من النرد الذهبي؟ */
  private inExtraTurn = false;
  /** «العاصفة الكبرى»: تثبيط سحب الكروت أثناء حركاتها */
  private suppressDraw = false;

  /**
   * الدروع المسلّحة (c01-c08): تعترض كارتًا عدائيًا موجّهًا قبل تنفيذه.
   * ترجع true لو الأثر اتمنع أو اتعكس (الموقع لا ينفّذ الأثر الأصلي).
   * آثار الاعتراض نفسها لا تتعرّض للاعتراض — بلا سلاسل لا نهائية.
   * amountHint: قيمة الخصم المحسوبة (للرد المضاعفة/المقلوبة) لو متاحة.
   */
  private guardAttack(attacker: number, victim: number, card: LegendDef, amountHint?: number): boolean {
    if (attacker === victim) return false;
    const v = this.P(victim);
    const armed = v.armed ?? [];
    if (!armed.length) return false;
    const a = this.P(attacker);
    const MONEY_FX = new Set(['courtFine', 'richTax', 'duel', 'seizeRents', 'estateFire', 'blackPaper', 'disasterStrike', 'marketCrash', 'retaliate', 'debtAudit', 'dragonWrath']);
    const money = MONEY_FX.has(card.fx.t);
    const consume = (id: string) => { v.armed = (v.armed ?? []).filter((x) => x !== id); if (!v.armed!.length) v.armed = undefined; };
    const fineOf = (mult: number) => roundTo(Math.max(0, a.money) * mult, this.step);
    /* الرد الذهبي (هجمات فلوس فقط): غرامة مضاعفة على المهاجم */
    if (money && armed.includes('c08')) {
      consume('c08');
      const base = amountHint ?? fineOf(card.fx.t === 'courtFine' && card.fx.pct ? card.fx.pct / 100 : 0.08);
      const back = roundTo(base * 2, this.step);
      if (back > 0) { this.charge(attacker, back); this.book('رد ذهبي', attacker, null, back, `${card.title} اتردّت مضاعفة`); }
      this.mood(attacker, 'sad'); this.mood(victim, 'cheer');
      this.toast(`الرد الذهبي ✨: «${card.title}» ارتدت على ${a.name} بغرامة مضاعفة ${fmt(back)}!`, 'good', { icon: '✨', title: 'الرد الذهبي', reason: `هجوم ${a.name} ارتد عليه بضعف القيمة`, amount: back, sign: '-', who: a.name });
      return true;
    }
    /* القدر المقلوب (هجمات فلوس فقط): المهاجم يدفع بدل الهدف */
    if (money && armed.includes('c03')) {
      consume('c03');
      const back = amountHint ?? fineOf(0.08);
      if (back > 0) { this.charge(attacker, back); this.book('القدر المقلوب', attacker, null, back, `${card.title} اتقلبت على المهاجم`); }
      this.mood(attacker, 'sad'); this.mood(victim, 'cheer');
      this.toast(`القدر المقلوب 🃏: ${a.name} هو اللي دفع ${fmt(back)} بدل ${v.name}!`, 'good', { icon: '🃏', title: 'القدر المقلوب', reason: 'الخصم اتقلب على المهاجم', amount: back, sign: '-', who: a.name });
      return true;
    }
    /* انتقام الكوبرا: عكس الأثر على المهاجم */
    if (armed.includes('c02')) {
      consume('c02');
      let reflected = '';
      if (money) {
        const back = amountHint ?? fineOf(0.08);
        if (back > 0) { this.charge(attacker, back); this.book('انتقام الكوبرا', attacker, null, back, `${card.title} ارتدت`); }
        reflected = `ودفع ${fmt(back)} من كاشه`;
      } else if (card.fx.t === 'darkPath') { a.reverseNext = true; reflected = 'ورميته الجاية بقت معكوسة 🌑'; }
      else if (card.fx.t === 'freeze' || card.fx.t === 'curseLeader') { a.frozen = card.fx.rounds; reflected = 'واتجمّد هو بدلك 🧊'; }
      else if (card.fx.t === 'revealHand') { const names = (a.held ?? []).map((id) => LEGEND_CARDS.find((c) => c.id === id)?.title ?? id); reflected = names.length ? `وانكشفت كروته: ${names.join(' · ')} 🦅` : 'وانكشف إن جيبه فاضي 🦅'; }
      else if (card.fx.t === 'breakAlliance') {
        const had = this.s.alliances.some(([x, y]) => x === attacker || y === attacker) || this.s.allyExp.some((q) => q.a === attacker || q.b === attacker);
        this.s.alliances = this.s.alliances.filter(([x, y]) => !(x === attacker || y === attacker));
        this.s.allyExp = this.s.allyExp.filter((q) => !(q.a === attacker || q.b === attacker));
        reflected = had ? 'وتحالفاته هي اللي اتفضّت ببلاش 🗡️' : 'والأثر اتلغى';
      }
      else if (card.fx.t === 'pushBack') { void this.moveBy(attacker, -card.fx.tiles); reflected = 'وهو اللي راجع لورا 💨'; }
      else if (card.fx.t === 'royalJail') { this.goJail(attacker); reflected = 'وهو اللي دخل السجن 🚔'; }
      else if (card.fx.t === 'skipTurn' || card.fx.t === 'stealTurn') { a.skip = 1; this.jailed.add(attacker); reflected = 'وهو اللي هيفوّت دوره ⏸️'; }
      else if (card.fx.t === 'randomTeleport') { a.pos = Math.floor(Math.random() * N); reflected = `وهو اللي اتنقل لـ «${this.board[a.pos].name}» 🌌`; }
      else if (card.fx.t === 'immunityBreaker') { a.immune = undefined; a.rentFreeze = undefined; a.immuneBlock = card.fx.rounds; reflected = 'وحصانته هي اللي اتكسرت 🔨'; }
      else reflected = 'والأثر اتلغى';
      this.mood(attacker, 'sad'); this.mood(victim, 'cheer');
      this.toast(`انتقام الكوبرا 🐍: «${card.title}» ارتدت على ${a.name} ${reflected}!`, 'good', { icon: '🐍', title: 'انتقام الكوبرا', reason: `هجوم ${a.name} ارتد عليه`, who: v.name });
      return true;
    }
    /* الدرع الأسود: إلغاء + غرامة 5% من كاش المهاجم للبنك */
    if (armed.includes('c07')) {
      consume('c07');
      const fine = fineOf(0.05);
      if (fine > 0) { this.charge(attacker, fine); this.book('الدرع الأسود', attacker, null, fine, `غرامة هجوم ملغي (${card.title})`); }
      this.mood(attacker, 'sad'); this.mood(victim, 'cheer');
      this.toast(`الدرع الأسود ⬛: «${card.title}» اتلغت، و${a.name} اتغرّم ${fmt(fine)} (5% من كاشه)`, 'good', { icon: '⬛', title: 'الدرع الأسود', reason: 'إلغاء الهجوم + غرامة 5% على المهاجم', amount: fine, sign: '-', who: a.name });
      return true;
    }
    /* درع المرايا: إلغاء تام */
    if (armed.includes('c01')) {
      consume('c01');
      this.mood(victim, 'cheer');
      this.toast(`درع المرايا 🛡️: «${card.title}» من ${a.name} تلاشت تمامًا والدرع اتكسر`, 'good', { icon: '🛡️', title: 'درع المرايا', reason: 'الهجوم اتلغى قبل تنفيذه', who: v.name });
      return true;
    }
    return false;
  }

  /** لعب كارت محفوظ بيحتاج اختيار هدف: يشيل الكارت ويكمّل باختيار المنافس/الخانة ثم التنفيذ */
  private async playHeldTargeted(idx: number, card: LegendDef) {
    const p = this.P(idx);
    this.mood(idx, 'cheer');
    sfx.legend();
    this.emit();
    if (card.fx.t === 'freeBuild') {
      const tile = await this.pickLegendTile(idx, card, idx);
      if (tile !== null) this.applyFreeBuild(idx, card, tile);
      else this.toast(`${card.title}: مفيش عقار مؤهل — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name });
      this.emit();
      return;
    }
    if (card.fx.t === 'teleportChoice') {
      const tile = await this.pickLegendTile(idx, card, idx);
      if (tile !== null) {
        p.pos = tile;
        this.emit();
        this.toast(`بوابة الزمن ⏳: ${p.name} انتقل إلى ${this.board[tile].name}`, 'good', { icon: card.icon, title: card.title, reason: 'انتقال فوري — قواعد الخانة تتطبق طبيعي', who: p.name });
        await this.wait(900);
        await this.resolveTile(idx, 0);
      } else this.toast(`${card.title}: مفيش خانة مؤهلة — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name });
      this.emit();
      return;
    }
    if (card.fx.t === 'secretPassage') {
      let dist = 0;
      for (let k = 1; k < N; k++) {
        const ti = (p.pos + k) % N;
        if (this.board[ti].kind === 'prop' && this.s.props[ti]?.owner === null && !this.s.props[ti]?.mortgaged) { dist = k; break; }
      }
      if (dist > 0) {
        this.toast(`الممر السري 🕳️: ${p.name} هيتحرك ${dist} خانات لأقرب عقار فاضي`, 'good', { icon: card.icon, title: card.title, reason: 'انتقال لأقرب عقار غير مملوك مؤهل', who: p.name });
        await this.moveBy(idx, dist);
        await this.resolveTile(idx, 0);
      } else this.toast(`${card.title}: مفيش عقار فاضي — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name });
      this.emit();
      return;
    }
    if (card.fx.t === 'storm') {
      this.toast(`العاصفة الكبرى 🌪️: كل اللاعبين هيترموا قدّام ${card.fx.minTiles}-${card.fx.maxTiles} خانات (بلا سحب كروت)!`, 'warn', { icon: card.icon, title: card.title, reason: 'رمية موحدة لكل لاعب — قواعد الخانة تتطبق عدا السحب', who: p.name });
      await this.wait(1300);
      this.suppressDraw = true;
      try {
        for (const o of this.s.players) {
          if (o.bankrupt || o.inJail) continue;
          const steps = card.fx.minTiles + Math.floor(Math.random() * (card.fx.maxTiles - card.fx.minTiles + 1));
          this.toast(`العاصفة رمت ${o.name} قدّام ${steps} خانات 🌪️`, 'info');
          await this.moveBy(o.idx, steps);
          await this.resolveTile(o.idx, 0);
        }
      } finally { this.suppressDraw = false; }
      this.emit();
      return;
    }
    /* لعنة التاج: هدفها تلقائي — متصدر صافي الثروة بين المنافسين */
    if (card.fx.t === 'curseLeader') {
      const lead = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => this.net(b.idx) - this.net(a.idx))[0];
      if (!lead) { this.toast(`${card.title}: مفيش منافس مؤهل — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name }); this.emit(); return; }
      lead.lastAttacker = idx;
      if (this.guardAttack(idx, lead.idx, card)) { this.persist(); this.emit(); return; }
      lead.frozen = card.fx.rounds;
      this.mood(lead.idx, 'sad');
      this.toast(`لعنة التاج 🕸️: ${lead.name} متصدر المباراة اتقيّد — ممنوع شراء وبناء وتداول جولة كاملة`, 'good', { icon: card.icon, title: card.title, reason: `قيد على المتصدر ${lead.name}`, who: p.name });
      this.persist();
      this.emit();
      return;
    }
    const victim = await this.pickLegendTarget(idx, card);
    if (victim === null || !this.legendTargetsFor(idx, card).includes(victim)) {
      this.toast(`${card.title}: مفيش هدف مؤهل — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name });
      this.emit();
      return;
    }
    const v = this.P(victim);
    /* تاج الملك: يصد الكروت العدائية من ندرة نادر/ملحمي */
    if (v.crown && v.crown.left > 0 && HOSTILE_FX.has(card.fx.t) && (rarityOf(card.id) === 'rare' || rarityOf(card.id) === 'epic')) {
      this.mood(victim, 'cheer');
      this.toast(`تاج الملك 💛: «${card.title}» اتصدّت عن ${v.name}`, 'good', { icon: '💛', title: 'تاج الملك', reason: 'التاج يصد الكروت العدائية النادرة والملحمية', who: v.name });
      this.persist();
      this.emit();
      return;
    }
    /* الكروت العدائية بتسجّل مهاجمها (لـ «غضب الكوبرا») والدروع المسلّحة بتعترضها قبل التنفيذ */
    if (HOSTILE_FX.has(card.fx.t)) {
      v.lastAttacker = idx;
      if (this.guardAttack(idx, victim, card)) { this.persist(); this.emit(); return; }
    }
    switch (card.fx.t) {
      case 'revealHand': {
        const names = (v.held ?? []).map((id) => LEGEND_CARDS.find((c) => c.id === id)?.title ?? id);
        this.toast(names.length
          ? `عين الصقر 🦅: جيب ${v.name} فيه: ${names.join(' · ')}`
          : `عين الصقر 🦅: جيب ${v.name} فاضي — مفيش كروت محفوظة`, 'good', { icon: card.icon, title: card.title, reason: 'كشف أسماء كروت المنافس المحفوظة (لك إنت بس)', who: p.name });
        break;
      }
      case 'darkPath':
        v.reverseNext = true;
        this.mood(victim, 'sad');
        this.toast(`الطريق المظلم على ${v.name}: رميته الجاية هتمشيه لورا 🌑`, 'good', { icon: card.icon, title: card.title, reason: 'حركة معكوسة لرمية واحدة', who: p.name });
        break;
      case 'courtFine': {
        const amt = roundTo(Math.max(0, v.money) * card.fx.pct / 100, this.step);
        if (amt > 0) { this.charge(victim, amt); this.book('كارت أسطوري', victim, null, amt, `${card.title}: ${card.fx.pct}% من كاش ${v.name}`); }
        this.mood(victim, 'sad');
        this.toast(`${card.title} ⚖️: المحكمة غرّمت ${v.name} مبلغ ${fmt(amt)} (${card.fx.pct}% من كاشه) لصالح البنك`, 'good', { icon: card.icon, title: card.title, reason: `غرامة ${card.fx.pct}% من كاش المستهدف للبنك`, amount: amt, sign: '-', who: v.name });
        break;
      }
      case 'retaliate': {
        const amt = roundTo(Math.max(0, v.money) * card.fx.pct / 100, this.step);
        if (amt > 0) { this.charge(victim, amt); this.book('كارت أسطوري', victim, null, amt, `${card.title}: ${card.fx.pct}% من كاش ${v.name}`); }
        this.mood(victim, 'sad');
        this.toast(`غضب الكوبرا 🐍: ${p.name} ردّ على ${v.name} بغرامة ${fmt(amt)} (${card.fx.pct}% من كاشه)`, 'good', { icon: card.icon, title: card.title, reason: 'عقاب لاعب استهدفك سابقًا — الغرامة للبنك', amount: amt, sign: '-', who: v.name });
        break;
      }
      case 'freeze':
        v.frozen = card.fx.rounds;
        this.mood(victim, 'sad');
        this.toast(`لعنة المقبرة ⚰️: ${v.name} اتجمّد — ممنوع شراء وبناء وتداول جولة كاملة`, 'good', { icon: card.icon, title: card.title, reason: `${v.name} متجمّد لحد نهاية الجولة (الإيجار وتسوية الديون شغالين)`, who: p.name });
        break;
      case 'immunityBreaker':
        v.immune = undefined; v.rentFreeze = undefined;
        v.immuneBlock = card.fx.rounds;
        this.mood(victim, 'sad');
        this.toast(`كاسر الحصانة 🔨: حصانة ${v.name} اتلغت وممنوع يجددها جولتين`, 'good', { icon: card.icon, title: card.title, reason: 'إلغاء الحصانة/التجميد + منع التجديد جولتين', who: p.name });
        break;
      case 'randomTeleport': {
        const tile = Math.floor(Math.random() * N);
        v.pos = tile;
        this.mood(victim, 'sad');
        this.toast(`بوابة العالم الآخر 🌌: ${v.name} اتنقل لخانة «${this.board[tile].name}» (قواعد الخانة لا تتطبق)`, 'good', { icon: card.icon, title: card.title, reason: 'نقل عشوائي بلا تطبيق قواعد الخانة', who: p.name });
        break;
      }
      case 'debtAudit': {
        let settled = 0;
        if (v.freeLoan) {
          const due = v.freeLoan.amount; v.freeLoan = undefined;
          const pay = Math.min(due, Math.max(0, v.money));
          if (pay > 0) { v.money -= pay; settled += pay; this.pop(victim, -pay); }
          const rest = due - pay; if (rest > 0) v.loan = { owed: (v.loan?.owed ?? 0) + rest };
        }
        if (v.loan?.owed) {
          const pay = Math.min(v.loan.owed, Math.max(0, v.money));
          if (pay > 0) { v.money -= pay; settled += pay; v.loan.owed -= pay; this.pop(victim, -pay); }
          if (v.loan.owed <= 0) v.loan = null;
        }
        if (settled > 0) this.book('كارت أسطوري', victim, null, settled, `${card.title}: تسوية ديون فورية`);
        const fine = roundTo(Math.max(0, v.money) * card.fx.finePct / 100, this.step);
        if (fine > 0) { this.charge(victim, fine); this.book('كارت أسطوري', victim, null, fine, `${card.title}: غرامة ${card.fx.finePct}% من الكاش`); }
        this.mood(victim, 'sad');
        this.toast(`محكمة الآلهة 🏛️: ديون ${v.name} المعلقة استحقت فورًا${settled > 0 ? ` (اتسدد ${fmt(settled)})` : ''} + غرامة ${fmt(fine)}`, 'good', { icon: card.icon, title: card.title, reason: `استحقاق فوري للديون + غرامة ${card.fx.finePct}% من الكاش`, amount: fine, sign: '-', who: v.name });
        break;
      }
      case 'dragonWrath': {
        const amt = roundTo(Math.max(0, v.money) * card.fx.pct / 100, this.step);
        const keep = roundTo(amt * card.fx.keepShare, this.step);
        if (amt > 0) { this.charge(victim, amt); this.book('كارت أسطوري', victim, null, amt, `${card.title}: ${card.fx.pct}% من كاش ${v.name}`); }
        if (keep > 0) { this.gain(idx, keep); this.book('كارت أسطوري', null, idx, keep, `${card.title}: نص الغنيمة`); }
        this.mood(victim, 'sad');
        this.toast(`غضب التنين 🐉: ${v.name} خسر ${fmt(amt)} (${card.fx.pct}% من كاشه) و${p.name} خد ${fmt(keep)}`, 'good', { icon: card.icon, title: card.title, reason: `${card.fx.pct}% من كاش الهدف — نصها لصاحب الكارت والباقي للبنك`, amount: keep, sign: '+', who: p.name });
        break;
      }
      case 'pushBack':
        this.toast(`الرياح العكسية 💨: ${v.name} راجع ${card.fx.tiles} خانات لورا`, 'good', { icon: card.icon, title: card.title, reason: 'إرجاع بلا تطبيق قواعد الخانة', who: v.name });
        this.mood(victim, 'sad');
        await this.moveBy(victim, -card.fx.tiles);
        break;
      case 'royalJail':
        this.goJail(victim);
        this.toast(`السجن الملكي 🚔: ${p.name} حبس ${v.name} وفق قواعد اللعبة`, 'good', { icon: card.icon, title: card.title, reason: 'حبس فوري — يخرج بالقواعد العادية', who: v.name });
        break;
      case 'skipTurn':
        v.skip = 1; this.jailed.add(victim);
        this.mood(victim, 'sad');
        this.toast(`تجميد الزمن ⏸️: ${v.name} هيفوّت دوره القادم`, 'good', { icon: card.icon, title: card.title, reason: 'إيقاف دور واحد', who: v.name });
        break;
      case 'alliance': {
        /* موافقة الطرفين زي سوق التحالفات */
        const accept = v.human ? true : (this.net(victim) >= this.net(idx) * 0.66 || Math.random() < 0.4);
        if (!accept) {
          this.toast(`${v.name} رفض حلف الفراعنة مع ${p.name} 🤝❌`, 'warn', { icon: card.icon, title: card.title, reason: 'التحالف بموافقة الطرفين', who: v.name });
          this.mood(victim, 'idle');
          break;
        }
        const a = Math.min(idx, victim), b = Math.max(idx, victim);
        const existing = this.s.allyExp.find((q) => q.a === a && q.b === b);
        if (existing) existing.left = card.fx.rounds;
        else this.s.allyExp.push({ a, b, left: card.fx.rounds });
        this.mood(victim, 'cheer');
        this.toast(`حلف الفراعنة 🤝: تحالف بين ${p.name} و${v.name} ${card.fx.rounds === 2 ? 'جولتين' : `${card.fx.rounds} جولات`} — مفيش إيجار بينهم`, 'good', { icon: card.icon, title: card.title, reason: `بلا إيجار بين ${p.name} و${v.name} طوال المدة`, who: p.name });
        voice.play(p.id, 'alliance');
        break;
      }
      case 'tradePact': {
        /* موافقة الطرفين: البشري بيوافق من جهازه، والبوت يوافق لو مش أضعف بكتير من صاحب الكارت (وإلا 40%) */
        const accept = v.human ? true : (this.net(victim) >= this.net(idx) * 0.66 || Math.random() < 0.4);
        if (!accept) {
          this.toast(`${v.name} رفض اتفاق سوق التحالفات مع ${p.name} 🤝❌`, 'warn', { icon: card.icon, title: card.title, reason: 'الاتفاق بموافقة الطرفين', who: v.name });
          this.mood(victim, 'idle');
          break;
        }
        const a = Math.min(idx, victim), b = Math.max(idx, victim);
        const existing = this.s.pacts.find((q) => q.a === a && q.b === b);
        if (existing) existing.left = card.fx.rounds;
        else this.s.pacts.push({ a, b, left: card.fx.rounds });
        this.mood(victim, 'cheer');
        this.toast(`سوق التحالفات 🤝: اتفاق بين ${p.name} و${v.name} — الإيجار بينهم متنصّف جولتين`, 'good', { icon: card.icon, title: card.title, reason: `إيجار مخفّض 50% بين ${p.name} و${v.name} لمدة جولتين`, who: p.name });
        voice.play(p.id, 'alliance');
        break;
      }
      case 'breakAlliance': {
        const pairs = this.s.alliances.filter(([a, b]) => a === victim || b === victim);
        const expPairs = this.s.allyExp.filter((q) => q.a === victim || q.b === victim);
        if (!pairs.length && !expPairs.length) {
          this.toast(`${card.title}: ${v.name} مش في تحالف — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد تحالف على الهدف', who: p.name });
          break;
        }
        const members = new Set<number>();
        pairs.forEach(([a, b]) => { members.add(a); members.add(b); });
        expPairs.forEach((q) => { members.add(q.a); members.add(q.b); });
        this.s.alliances = this.s.alliances.filter(([a, b]) => !(a === victim || b === victim));
        this.s.allyExp = this.s.allyExp.filter((q) => !(q.a === victim || q.b === victim));
        const each = roundTo(this.economy.salary * card.fx.salaryMultPerMember, this.step);
        let total = 0;
        members.forEach((m) => {
          if (m === idx) return;
          const pay = Math.min(each, Math.max(0, this.P(m).money));
          if (pay > 0) { this.transfer(m, idx, pay); total += pay; this.mood(m, 'sad'); }
        });
        if (total > 0) this.book('كارت أسطوري', victim, idx, total, `${card.title}: فض تحالف وربع مرتب من كل عضو`);
        this.toast(`خيانة الحلفاء 🗡️: ${p.name} فضّ تحالف ${v.name} وكسب ${fmt(total)} (ربع مرتب من كل عضو)`, 'good', { icon: card.icon, title: card.title, reason: 'التحالف اتفضّ والإيجار رجع يتدفع بينهم', amount: total, sign: '+', who: p.name });
        break;
      }
    }
    this.persist();
    this.emit();
  }

  /** «الكارت المجهول»: أثر عشوائي من 8 (4 إيجابية و4 سلبية) يتكشف لحظة اللعب */
  private applyMystery(idx: number, card: LegendDef) {
    const p = this.P(idx);
    const sal = this.economy.salary;
    const roll = Math.floor(Math.random() * 8);
    const t = (text: string, kind: 'good' | 'bad', amount?: number, sign?: '+' | '-') =>
      this.toast(`الكارت المجهول اتكشف 🎭: ${text}`, kind, { icon: card.icon, title: card.title, reason: text, amount, sign, who: p.name });
    switch (roll) {
      case 0: {
        const v = roundTo(sal, this.step);
        this.gain(idx, v);
        this.book('كارت أسطوري', null, idx, v, 'الكارت المجهول: مكافأة مرتب كامل');
        t(`مكافأة مرتب كامل من البنك لـ ${p.name} ✨`, 'good', v, '+');
        break;
      }
      case 1:
        if ((p.immuneBlock ?? 0) > 0) t(`الحصانة مسدودة عن ${p.name} بكاسر الحصانة 🔨`, 'bad');
        else { p.immune = 1; t(`حصانة ملكية لـ ${p.name} جولة كاملة: لا إيجارات ولا ضرائب 🛡️`, 'good'); }
        break;
      case 2: {
        const k = this.ownedTiles(idx).filter((x) => this.canBuild(idx, x)).sort((a, b) => this.board[b].price - this.board[a].price)[0];
        if (k !== undefined) {
          this.s.props[k].level++;
          this.burst(k, p.color);
          t(`مستوى بناء مجاني: ${p.name} بنى ${LEVEL_NAMES[this.s.props[k].level]} في ${this.board[k].name} 🏗️`, 'good');
        } else {
          const v = roundTo(sal / 2, this.step);
          this.gain(idx, v);
          this.book('كارت أسطوري', null, idx, v, 'الكارت المجهول: تعويض نص مرتب (مفيش عقار مؤهل)');
          t(`مفيش عقار مؤهل للبناء — ${p.name} خد تعويض نص مرتب`, 'good', v, '+');
        }
        break;
      }
      case 3:
        p.extraTurn = true;
        t(`دور إضافي فوري لـ ${p.name} بعد دوره ده 🎲`, 'good');
        break;
      case 4: {
        const v = roundTo(Math.max(0, p.money) * 0.06, this.step);
        this.charge(idx, v);
        this.book('كارت أسطوري', idx, null, v, 'الكارت المجهول: خصم 6% من الكاش');
        this.mood(idx, 'sad');
        t(`${p.name} خسر 6% من كاشه للبنك 📉`, 'bad', v, '-');
        break;
      }
      case 5:
        p.skip++;
        this.mood(idx, 'sad');
        t(`${p.name} هيتخطى دوره الجاي ⏳`, 'bad');
        break;
      case 6: {
        const rich = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => b.money - a.money)[0];
        if (rich) {
          const v = roundTo(Math.max(0, p.money) * 0.04, this.step);
          this.transfer(idx, rich.idx, v);
          this.book('كارت أسطوري', idx, rich.idx, v, 'الكارت المجهول: 4% لأغنى منافس');
          this.mood(idx, 'sad');
          t(`${p.name} دفع 4% من كاشه لـ ${rich.name} (أغنى منافس) 💸`, 'bad', v, '-');
        } else t('مفيش منافس مؤهل — عدّت على خير', 'bad');
        break;
      }
      default:
        p.frozen = 1;
        this.mood(idx, 'sad');
        t(`${p.name} اتجمّد جولة: ممنوع شراء وبناء وتداول 🧊`, 'bad');
    }
  }

  /** «مشروع العاصمة»: مستوى بناء مجاني على عقار مؤهل يملكه صاحب الكارت */
  private applyFreeBuild(idx: number, card: LegendDef, tile: number | null) {
    const p = this.P(idx);
    const k = tile ?? this.ownedTiles(idx).filter((x) => this.canBuild(idx, x)).sort((a, b) => this.board[b].price - this.board[a].price)[0];
    if (k === undefined || k === null || !this.canBuild(idx, k)) {
      this.toast(`${card.title}: مفيش عقار مؤهل للبناء — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد عقار مؤهل', who: p.name });
      return;
    }
    this.s.props[k].level++;
    this.persist();
    this.burst(k, p.color);
    this.mood(idx, 'cheer');
    sfx.buy();
    voice.play(p.id, 'build');
    this.toast(`مشروع العاصمة 🏗️: ${p.name} بنى ${LEVEL_NAMES[this.s.props[k].level]} في ${this.board[k].name} ببلاش`, 'good', { icon: card.icon, title: card.title, reason: `مستوى بناء مجاني في ${this.board[k].name} (اتوفّر ${fmt(buildCost(this.board[k]))})`, who: p.name });
  }

  /** كومتي الأحداث/الأختام: مخلوطتين بدون إرجاع — الكارت مبيتكررش لحد ما الكومة كلها تخلص */
  private cardBags: Record<'chance' | 'stamp', string[]> = { chance: [], stamp: [] };
  private drawNormalCard(deck: 'chance' | 'stamp'): CardDef {
    const pool = CARDS.filter((c) => c.deck === deck);
    const bag = this.cardBags[deck];
    if (!bag.length) {
      bag.push(...pool.map((c) => c.id));
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    const id = bag.pop()!;
    return pool.find((c) => c.id === id) ?? pool[0];
  }

  /** سحب من كومة الأسطورية: مخلوطة بدون إرجاع، ونفس الكارت مبيتكررش ورا بعض */
  private drawLegendId(idx: number): string | null {
    const bag = this.s.legendBag;
    if (!bag.length) {
      /* كومة موزونة بالندرة (خطة الـ 50): نادر ×4 · ملحمي ×2 · أسطوري ×1 · مظلم ×1 */
      const W: Record<string, number> = { rare: 4, epic: 2, legendary: 1, dark: 1 };
      LEGEND_CARDS.filter((c) => LEGEND_ENABLED.has(c.id)).forEach((c) => {
        const w = W[rarityOf(c.id)] ?? 1;
        for (let k = 0; k < w; k++) bag.push(c.id);
      });
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    /* أهلية الساحب: «غضب التنين» بعد زيارة التنين بس + حدود الجيب (5 عادي + 1 أسطوري/مظلم) */
    const held = this.P(idx).held ?? [];
    const isLegR = (id: string) => { const r = rarityOf(id); return r === 'legendary' || r === 'dark'; };
    const heldLeg = held.filter(isLegR).length;
    const heldNor = held.length - heldLeg;
    const eligible = [...new Set(bag)].filter((id) => {
      if (id === 'c49' && !this.s.dragonHappened) return false;
      return isLegR(id) ? heldLeg < 1 : heldNor < 5;
    });
    if (!eligible.length) return null;
    const pool = eligible.length > 1 ? eligible.filter((id) => id !== this.s.legendLast) : eligible;
    const id = pool[Math.floor(Math.random() * pool.length)];
    bag.splice(bag.indexOf(id), 1);
    this.s.legendLast = id;
    return id;
  }

  /** سطر «اللي هيحصل» للكارت الأسطوري — بنفس أسلوب كروت الإشعار/الختم */
  legendEffect(card: LegendDef, idx: number): { text: string; kind: 'good' | 'bad' | 'warn' | 'info'; amount?: number; sign?: '+' | '-' } {
    const p = this.P(idx);
    switch (card.fx.t) {
      case 'richTax': {
        const target = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => b.money - a.money)[0];
        if (!target) return { text: 'مفيش منافس مؤهل — الكارت بلا أثر', kind: 'info' };
        const v = roundTo(Math.max(0, target.money) * card.fx.pct / 100, this.step);
        return { text: `هتاخد ${card.fx.pct}% من كاش ${target.name} (أغنى منافس)`, kind: 'good', amount: v, sign: '+' };
      }
      case 'bankBonus': { const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step); return { text: 'البنك هيديك مكافأة استثنائية', kind: 'good', amount: v, sign: '+' }; }
      case 'marketCrash': { const v = roundTo(Math.max(0, p.money) * card.fx.pct / 100, this.step); return { text: `كل اللاعبين هيخسروا ${card.fx.pct}% من كاشهم للبنك (نصيبك إنت: ${fmt(v)})`, kind: 'bad', amount: v, sign: '-' }; }
      case 'disasterStrike': { const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step); return { text: `الكل يخسر ${card.fx.pct}% من كاشه، وإنت تاخد مكافأة من البنك`, kind: 'warn', amount: v, sign: '+' }; }
      case 'inherit': {
        const free = this.board.filter((t) => t.kind === 'prop' && this.s.props[t.i]?.owner === null && !this.s.props[t.i]?.mortgaged);
        return free.length ? { text: 'هتاخد عقارًا عشوائيًا غير مملوك هدية من البنك', kind: 'good' } : { text: 'مفيش عقار فاضي عند البنك — هتاخد تعويض نص مرتب بدلها', kind: 'info' };
      }
      case 'swapCash': return { text: 'هتختار منافسًا تتبادل معه الكاش كاملًا', kind: 'warn' };
      case 'freeze': return { text: `هتختار منافسًا يتجمّد ${card.fx.rounds === 1 ? 'جولة كاملة' : card.fx.rounds === 2 ? 'جولتين كاملتين' : `${card.fx.rounds} جولات`}: ممنوع شراء وبناء وتداول`, kind: 'good' };
      case 'seizeRents': return { text: `هتختار منافسًا إيجارات عقاراته تروح ليك ${card.fx.rounds === 1 ? 'جولة كاملة' : card.fx.rounds === 2 ? 'جولتين كاملتين' : `${card.fx.rounds} جولات`}`, kind: 'good' };
      case 'courtFine': return { text: `هتختار منافسًا تغرمّه المحكمة ${card.fx.pct}% من كاشه للبنك`, kind: 'good' };
      case 'estateFire': return { text: `هتختار منافسًا يدفع صيانة ${card.fx.startPctPerLevel}% من رأس ماله عن كل مستوى تطوير عنده`, kind: 'good' };
      case 'blackPaper': return { text: `هتختار منافسًا يُطالب بتسوية ${card.fx.startPct}% من رأس ماله ليك — يسدد خلال 3 جولات وإلا يفلس`, kind: 'good' };
      case 'duel': return { text: `هتختار منافسًا لتحدي نرد: الفائز ياخد ${card.fx.startPct}% من رأس مال الخاسر`, kind: 'warn' };
      case 'forceMove': return { text: 'هتختار منافسًا ثم خانة على اللوحة ينتقل إليها قسرًا — وقواعد الخانة تتطبق طبيعي', kind: 'good' };
      case 'forceAuction': return { text: 'هتختار منافسًا ثم عقارًا من عقاراته يتطرح في مزاد عام — المالك يحتفظ به لو مفيش بيع صحيح', kind: 'good' };
      case 'buyOffer': return { text: 'هتختار منافسًا ثم عقارًا من عقاراته تقدّم عليه عرض شراء بالسعر الأساسي — وللمالك القبول أو الرفض', kind: 'warn' };
      case 'revealHand': return { text: 'هتختار منافسًا وتكشف أسماء الكروت اللي في جيبه', kind: 'good' };
      case 'debtGrace': return { text: 'هتدفع نصف قرضك دلوقتي والباقي يتجمّد بلا فوايد لفتين', kind: 'good' };
      case 'mystery': return { text: 'أثر مخفي عشوائي من 8 (4 في صالحك و4 ضدك) بيتكشف لحظة اللعب', kind: 'warn' };
      case 'darkPath': return { text: 'هتختار منافسًا رميته الجاية تمشيه لورا لرمية واحدة', kind: 'good' };
      case 'freeBuild': return { text: 'مستوى بناء مجاني واحد على عقار مؤهل تملكه', kind: 'good' };
      case 'tradePact': return { text: 'هتختار منافسًا تعمل معاه اتفاق: إيجار مخفّض 50% بينكم جولتين (بموافقته)', kind: 'warn' };
      case 'meteor': return { text: 'جولة كاملة: الإيجارات وتكاليف البناء -25% على الجميع (ومنهم إنت)', kind: 'info' };
      case 'breakAlliance': return { text: 'هتختار لاعبًا طرف في تحالف قائم: التحالف يتفضّ وتاخد ربع مرتب من كل عضو', kind: 'good' };
      default: return { text: card.text, kind: 'info' };
    }
  }

  /** لوحة تفاصيل الكارت الأسطوري: الرقم المميّز، مين المتأثر، وإيه اللي هيحصل بعد كده سطر بسطر */
  legendPanel(card: LegendDef, idx: number): { kind: 'good' | 'bad' | 'warn' | 'info'; big: string; bigLabel: string; who: string; steps: string[] } {
    const e = this.legendEffect(card, idx);
    const f = card.fx;
    const rn = (n: number) => (n === 1 ? 'جولة كاملة' : n === 2 ? 'جولتين' : `${n} جولات`);
    const rich = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => b.money - a.money)[0];
    const money = e.amount ? `${e.sign ?? ''}${fmt(e.amount)}` : '';
    switch (f.t) {
      case 'richTax': return { kind: e.kind, big: `${f.pct}%`, bigLabel: 'من كاش أغنى منافس', who: rich ? `المتأثر: ${rich.name}` : 'مفيش منافس مؤهل', steps: [`${rich?.name ?? 'الأغنى'} يدفع ليك ${money.replace('+', '')}`, 'التحويل فوري من كاشه لكاشك', 'العقارات والديون ما بتتأثرش'] };
      case 'bankBonus': return { kind: e.kind, big: f.salaryMult === 1 ? 'مرتب' : `${f.salaryMult} مرتب`, bigLabel: money ? `= ${money}` : 'مكافأة من البنك', who: 'المستفيد: إنت', steps: ['البنك بيحوّل المكافأة فورًا', 'مفيش حد بيخسر حاجة', 'ما بتحسبش ضمن المرتب العادي'] };
      case 'marketCrash': return { kind: e.kind, big: `${f.pct}%`, bigLabel: 'خسارة من كاش كل لاعب', who: 'المتأثر: كل اللاعبين (ومنهم إنت)', steps: ['كل واحد يدفع للبنك نسبته من كاشه', 'اللي محصّن مش بيدفع', 'العقارات ما بتتأثرش'] };
      case 'swapCash': return { kind: e.kind, big: '⇄', bigLabel: 'تبادل الكاش كامل', who: 'المتأثر: منافس تختاره', steps: ['اختار المنافس اللي عايز تبدّل معاه', 'كاشك وكاشه يتبدّلوا', 'العقارات والديون ما بتنتقلش'] };
      case 'disasterStrike': return { kind: e.kind, big: `${f.pct}%`, bigLabel: 'خسارة من كاش الباقي', who: 'المتأثر: كل المنافسين · المستفيد: إنت', steps: ['كل منافس يخسر نسبته للبنك', 'إنت تاخد مرتب كامل من البنك', 'اللي محصّن مش بيخسر'] };
      case 'freeze': return { kind: e.kind, big: rn(f.rounds), bigLabel: 'تجميد كامل', who: 'المتأثر: منافس تختاره', steps: ['ممنوع يشتري ويبني ويتداول', 'الإيجار وتسوية الديون شغالين', 'بيخلص تلقائيًا بعد المدة'] };
      case 'seizeRents': return { kind: e.kind, big: rn(f.rounds), bigLabel: 'إيجاراته ليك', who: 'المتأثر: منافس تختاره', steps: ['كل إيجار يتحصّل على عقاراته يروح ليك', 'الملكية ما بتنتقلش', 'بيرجع له تلقائيًا بعد المدة'] };
      case 'blackPaper': return { kind: e.kind, big: `${f.startPct}%`, bigLabel: 'من رأس ماله', who: 'المتأثر: منافس تختاره', steps: ['بيُطالب بالتسوية ليك', 'قدامه 3 جولات يسدد', 'لو ما سددش يتفلّس'] };
      case 'duel': return { kind: e.kind, big: `${f.startPct}%`, bigLabel: 'من رأس مال الخاسر', who: 'الطرفين: إنت ومنافس تختاره', steps: ['تحدي نرد بينكم', 'الفايز ياخد النسبة من الخاسر', 'التعادل = إعادة'] };
      case 'courtFine': return { kind: e.kind, big: `${f.pct}%`, bigLabel: 'غرامة من كاشه', who: 'المتأثر: منافس تختاره', steps: ['المحكمة بتغرّمه للبنك', 'التفاصيل بتظهر قبل التنفيذ', 'العقارات ما بتتأثرش'] };
      case 'inherit': return { kind: e.kind, big: '🎁', bigLabel: 'عقار هدية', who: 'المستفيد: إنت', steps: ['عقار عشوائي غير مملوك', 'ما يبقاش مرهون', 'بيتسجّل باسمك فورًا'] };
      case 'forceAuction': return { kind: e.kind, big: '🔨', bigLabel: 'مزاد إجباري', who: 'المتأثر: منافس تختاره', steps: ['اختار عقار من عقاراته', 'يتطرح في مزاد عام للكل', 'المالك يحتفظ به لو مفيش بيع صحيح'] };
      case 'buyOffer': return { kind: e.kind, big: '🗝️', bigLabel: 'عرض بالسعر الأساسي', who: 'المتأثر: منافس تختاره', steps: ['اختار عقار من عقاراته', 'تقدّم عرض شراء بالسعر الأساسي', 'المالك يقبل أو يرفض'] };
      case 'estateFire': return { kind: e.kind, big: `${f.startPctPerLevel}%`, bigLabel: 'عن كل مستوى تطوير', who: 'المتأثر: منافس تختاره', steps: ['صيانة من رأس ماله عن كل مستوى', 'كل ما عقاراته أعلى المبلغ أكبر', 'بيدفع للبنك'] };
      case 'royalImmunity': return { kind: e.kind, big: rn(f.rounds), bigLabel: 'حصانة ملكية', who: 'المستفيد: إنت', steps: ['لا إيجارات ولا ضرائب مؤهلة عليك', 'ما بتشملش ديون سابقة', 'بتتحفظ في جيبك وتلعبها في دورك'] };
      case 'rentFreeze': return { kind: e.kind, big: rn(f.rounds), bigLabel: 'تجميد الإيجار', who: 'المستفيد: إنت', steps: ['محدش يحصل إيجار منك', 'الإيجارات المؤجلة ما بتتراكمش', 'بتتحفظ في جيبك وتلعبها في دورك'] };
      case 'rescue': return { kind: e.kind, big: f.salaryMult === 1 ? 'مرتب' : `${f.salaryMult} مرتب`, bigLabel: 'دعم من البنك', who: 'المستفيد: إنت', steps: ['البنك يدعمك لتسوية التزاماتك', 'مرة واحدة بس في الماتش', 'بتتحفظ في جيبك'] };
      case 'forceMove': return { kind: e.kind, big: '🧲', bigLabel: 'نقل إجباري', who: 'المتأثر: منافس تختاره', steps: ['اختار المنافس', 'اختار الخانة على اللوحة', 'قواعد الخانة تتطبق عليه طبيعي'] };
      case 'goldenDice': return { kind: e.kind, big: '+1', bigLabel: 'دور إضافي', who: 'المستفيد: إنت', steps: ['ترمي النرد مرة زيادة فورًا', 'ممنوع تلعبه جوه دور إضافي', 'بتتحفظ في جيبك'] };
      case 'revealHand': return { kind: e.kind, big: '🦅', bigLabel: 'كشف كروت منافس', who: 'المتأثر: منافس تختاره', steps: ['اختار المنافس', 'تظهر ليك أسماء كروته المحفوظة', 'الكشف ليك إنت بس'] };
      case 'debtGrace': return { kind: e.kind, big: '50%', bigLabel: 'من قرضك تدفعها دلوقتي', who: 'المستفيد: إنت', steps: ['تدفع نصف المستحق فورًا', 'الباقي يتجمّد بلا فوايد لفتين', 'بيشتغل لو عليك قرض وكاشك يغطّي النص'] };
      case 'mystery': return { kind: e.kind, big: '🎭', bigLabel: 'أثر مخفي من 8', who: 'المتأثر: إنت', steps: ['4 آثار في صالحك و4 ضدك', 'الاختيار عشوائي لحظة اللعب', 'مفيش رجوع بعد الكشف'] };
      case 'darkPath': return { kind: e.kind, big: '◀', bigLabel: 'حركة معكوسة لرمية', who: 'المتأثر: منافس تختاره', steps: ['رميته الجاية تمشيه لورا', 'قواعد الخانة اللي هيقف عليها تتطبق طبيعي', 'الأثر لرمية واحدة بس'] };
      case 'freeBuild': return { kind: e.kind, big: '🏗️', bigLabel: 'مستوى بناء مجاني', who: 'المستفيد: إنت', steps: ['اختار عقار مؤهل من عقاراتك', 'مستوى واحد ببلاش', 'نفس قواعد البناء العادية'] };
      case 'tradePact': return { kind: e.kind, big: '-50%', bigLabel: 'إيجار بينكم جولتين', who: 'الطرفين: إنت ومنافس تختاره', steps: ['الاتفاق بموافقة الطرف التاني', 'الإيجار بينكم يتنصّف جولتين', 'بيخلص تلقائيًا بعد المدة'] };
      case 'meteor': return { kind: e.kind, big: '-25%', bigLabel: 'إيجارات وبناء للجميع', who: 'المتأثر: كل اللاعبين جولة كاملة', steps: ['الإيجارات تقل 25%', 'تكاليف البناء تقل 25%', 'جولة واحدة وينتهي'] };
      case 'breakAlliance': return { kind: e.kind, big: '💔', bigLabel: 'فض تحالف + ربع مرتب', who: 'المتأثر: تحالف قائم تختاره', steps: ['اختار لاعبًا طرف في تحالف', 'التحالف يتفضّ فورًا', 'تاخد ربع مرتب من كل عضو فيه'] };
      default: return { kind: e.kind, big: card.icon, bigLabel: card.title, who: '', steps: [e.text] };
    }
  }

  /** تنفيذ الكارت الأسطوري — كل عملية مالية ذرية ومتقيدة في الدفتر */
  private async applyLegend(idx: number, card: LegendDef, depth: number) {
    const p = this.P(idx);
    switch (card.fx.t) {
      case 'richTax': {
        const target = this.s.players.filter((o) => o.idx !== idx && !o.bankrupt).sort((a, b) => b.money - a.money)[0];
        if (!target) { this.toast(`${card.title}: مفيش منافس مؤهل — اتلغى الأثر`, 'info', { icon: card.icon, title: card.title, reason: 'لا يوجد هدف مؤهل', who: p.name }); break; }
        const v = roundTo(Math.max(0, target.money) * card.fx.pct / 100, this.step);
        this.transfer(target.idx, idx, v);
        this.book('كارت أسطوري', target.idx, idx, v, `${card.title} (${card.fx.pct}% من كاش الأغنى)`);
        this.mood(idx, 'cheer'); this.mood(target.idx, 'sad');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`${p.name} قلّب الترابيزة على ${target.name} واخد ${fmt(v)} 👑`, 'good', { icon: card.icon, title: card.title, reason: `${card.fx.pct}% من كاش ${target.name}`, amount: v, sign: '+', who: p.name });
        await this.wait(1300);
        break;
      }
      case 'bankBonus': {
        const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step);
        this.gain(idx, v);
        this.book('كارت أسطوري', null, idx, v, `${card.title} (مكافأة = مرتب)`);
        this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`خزنة البنك اتفتحت لـ ${p.name}: +${fmt(v)} 🏦`, 'good', { icon: card.icon, title: card.title, reason: 'مكافأة استثنائية من البنك', amount: v, sign: '+', who: p.name });
        await this.wait(1200);
        break;
      }
      case 'marketCrash': {
        voice.playAny(p.id, ['tax', 'bad-luck']);
        for (const o of this.s.players) {
          if (o.bankrupt || (o.immune ?? 0) > 0) continue;
          const loss = roundTo(Math.max(0, o.money) * card.fx.pct / 100, this.step);
          if (loss <= 0) continue;
          o.money -= loss; this.pop(o.idx, -loss);
          this.book('كارت أسطوري', o.idx, null, loss, `${card.title} (${card.fx.pct}% من الكاش)`);
          this.mood(o.idx, 'sad');
        }
        this.toast(`انهيار السوق! كل اللاعبين خسروا ${card.fx.pct}% من كاشهم للبنك 📉`, 'bad', { icon: card.icon, title: card.title, reason: `${card.fx.pct}% من كاش كل لاعب للبنك`, who: p.name });
        await this.wait(1500);
        break;
      }
      case 'disasterStrike': {
        voice.playAny(p.id, ['tax', 'bad-luck']);
        for (const o of this.s.players) {
          if (o.bankrupt || o.idx === idx || (o.immune ?? 0) > 0) continue;
          const loss = roundTo(Math.max(0, o.money) * card.fx.pct / 100, this.step);
          if (loss <= 0) continue;
          o.money -= loss; this.pop(o.idx, -loss);
          this.book('كارت أسطوري', o.idx, null, loss, `${card.title} (${card.fx.pct}% من الكاش)`);
          this.mood(o.idx, 'sad');
        }
        const v = roundTo(this.economy.salary * card.fx.salaryMult, this.step);
        this.gain(idx, v);
        this.book('كارت أسطوري', null, idx, v, `${card.title} (مكافأة = مرتب كامل)`);
        this.mood(idx, 'cheer');
        this.toast(`ضربة الكارثة! الكل خسر ${card.fx.pct}% من كاشه، و${p.name} كسب ${fmt(v)} من البنك ☄️`, 'warn', { icon: card.icon, title: card.title, reason: `${card.fx.pct}% من الكل + مكافأة لصاحب الكارت`, amount: v, sign: '+', who: p.name });
        await this.wait(1500);
        break;
      }
      case 'inherit': {
        const free = this.board.filter((t) => t.kind === 'prop' && this.s.props[t.i]?.owner === null && !this.s.props[t.i]?.mortgaged);
        if (!free.length) {
          /* بديل متوازن عند التعذر: تعويض نص مرتب */
          const v = roundTo(this.economy.salary * 0.5, this.step);
          this.gain(idx, v);
          this.book('كارت أسطوري', null, idx, v, `${card.title} (تعذر: لا عقار متاح — تعويض نص مرتب)`);
          this.toast(`${card.title}: مفيش عقار فاضي عند البنك — ${p.name} اخد تعويض ${fmt(v)}`, 'info', { icon: card.icon, title: card.title, reason: 'تعذر التنفيذ: لا عقارات متاحة', amount: v, sign: '+', who: p.name });
          await this.wait(1200);
          break;
        }
        const t = free[Math.floor(Math.random() * free.length)];
        this.s.props[t.i] = { owner: idx, level: 0, debt: null };
        this.book('كارت أسطوري', null, idx, 0, `${card.title}: ملّك ${t.name} (هدية بلا مقابل)`);
        this.persist();
        this.burst(t.i, p.color);
        this.checkGroupCele(idx, t.i);
        this.mood(idx, 'cheer');
        sfx.buy();
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`ميراث مفاجئ! ${p.name} ورس ${t.name} من البنك 🎁`, 'good', { icon: card.icon, title: card.title, reason: `${t.name} بقت ملك ${p.name} بلا مقابل`, who: p.name });
        await this.wait(1500);
        break;
      }
      case 'swapCash': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس أقل منك كاش — التبديل مش في صالحك'); break; }
        const o = this.P(t);
        const mine = Math.max(0, p.money); const theirs = Math.max(0, o.money);
        p.money = theirs; o.money = mine;
        const diff = theirs - mine;
        if (diff !== 0) { this.pop(idx, diff); this.pop(t, -diff); }
        this.book('كارت أسطوري', idx, t, Math.abs(diff), `${card.title}: تبادل الكاش (${fmt(mine)} ⇄ ${fmt(theirs)})`);
        this.persist();
        this.mood(diff >= 0 ? idx : t, 'cheer'); this.mood(diff >= 0 ? t : idx, 'sad');
        voice.playAny(p.id, diff >= 0 ? ['reward', 'good-luck'] : ['bad-luck']);
        this.toast(`الملك الجديد! ${p.name} بدّل كاشه مع ${o.name}: ${fmt(mine)} ⇄ ${fmt(theirs)} 👑`, diff >= 0 ? 'good' : 'warn', { icon: card.icon, title: card.title, reason: `كاش ${p.name} بقى ${fmt(theirs)} وكاش ${o.name} بقى ${fmt(mine)}`, who: p.name });
        await this.wait(1600);
        break;
      }
      case 'freeze': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس مؤهل'); break; }
        const o = this.P(t);
        o.frozen = card.fx.rounds;
        this.persist();
        this.mood(t, 'sad'); this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`${p.name} جمّد ${o.name} جولتين كاملتين: ممنوع شراء وبناء وتداول 🧊`, 'good', { icon: card.icon, title: card.title, reason: `${o.name} متجمّد لحد نهاية الجولة (الإيجار وتسوية الديون شغالين)`, who: p.name });
        await this.wait(1500);
        break;
      }
      case 'seizeRents': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس عنده عقارات تتصادر إيجاراتها'); break; }
        const o = this.P(t);
        o.seizeTo = { to: idx, left: card.fx.rounds };
        this.persist();
        this.mood(t, 'sad'); this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`${p.name} صادَر إيجارات ${o.name} جولتين كاملتين 🏴`, 'good', { icon: card.icon, title: card.title, reason: `كل إيجارات عقارات ${o.name} تروح لـ ${p.name} لحد نهاية الجولة (الملكية لا تنتقل)`, who: p.name });
        await this.wait(1500);
        break;
      }
      case 'courtFine': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس مؤهل'); break; }
        const o = this.P(t);
        const v = roundTo(Math.max(0, o.money) * card.fx.pct / 100, this.step);
        if (v <= 0) { this.legendCancel(idx, card, 'كاش المنافس صفر'); break; }
        this.charge(t, v, null);
        this.book('كارت أسطوري', t, null, v, `${card.title} (غرامة ${card.fx.pct}% من الكاش)`);
        this.mood(t, 'sad'); this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`محكمة الطوارئ غرّمت ${o.name} مبلغ ${fmt(v)} (${card.fx.pct}% من كاشه) ⚖️`, 'good', { icon: card.icon, title: card.title, reason: `غرامة ${card.fx.pct}% من كاش ${o.name} للبنك`, amount: v, sign: '-', who: o.name });
        await this.wait(1500);
        break;
      }
      case 'estateFire': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس عنده مبانٍ'); break; }
        const o = this.P(t);
        const levels = this.devLevels(t);
        if (levels <= 0) { this.legendCancel(idx, card, 'المنافس ماعندوش مبانٍ'); break; }
        const v = roundTo(Math.max(0, this.net(t)) * card.fx.startPctPerLevel / 100 * levels, this.step);
        if (v <= 0) { this.legendCancel(idx, card, 'قيمة الصيانة صفر'); break; }
        this.charge(t, v, null);
        this.book('كارت أسطوري', t, null, v, `${card.title} (صيانة ${levels} مستوى × ${card.fx.startPctPerLevel}% من رأس المال)`);
        this.mood(t, 'sad'); this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`حريق العقارات! ${o.name} دفع صيانة ${fmt(v)} عن ${levels} مستوى تطوير 🔥`, 'good', { icon: card.icon, title: card.title, reason: `${card.fx.startPctPerLevel}% من رأس مال ${o.name} عن كل مستوى (${levels} مستوى)`, amount: v, sign: '-', who: o.name });
        await this.wait(1600);
        break;
      }
      case 'blackPaper': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس مؤهل'); break; }
        const o = this.P(t);
        if (o.court) { this.legendCancel(idx, card, `${o.name} تحت المحكمة بالفعل`); break; }
        const v = roundTo(Math.max(0, this.net(t)) * card.fx.startPct / 100, this.step);
        if (v <= 0) { this.legendCancel(idx, card, 'قيمة المطالبة صفر'); break; }
        o.court = { creditor: idx, amount: v, left: 3 };
        this.persist();
        this.mood(t, 'sad'); this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`الورقة السوداء! على ${o.name} تسوية ${fmt(v)} لـ ${p.name} خلال 3 جولات وإلا الإفلاس 📜`, 'good', { icon: card.icon, title: card.title, reason: `مطالبة ${card.fx.startPct}% من رأس مال ${o.name} — يقدر يبيع عقارًا للبنك بإرادته`, amount: v, sign: '-', who: o.name });
        await this.wait(1600);
        break;
      }
      case 'duel': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس مؤهل'); break; }
        let winner = -1; let guard = 0;
        while (winner < 0 && guard++ < 6) {
          const duelRoll = async (whoIdx: number): Promise<number> => {
            const a = 1 + Math.floor(Math.random() * 6);
            const b = 1 + Math.floor(Math.random() * 6);
            this.s.dice = [a, b]; this.s.rollId++; this.s.showDice = true;
            sfx.dice();
            this.emit();
            await this.wait(1600);
            this.s.showDice = false;
            this.emit();
            this.toast(`⚔️ ${this.P(whoIdx).name} رمى ${a + b}`, 'info');
            await this.wait(900);
            return a + b;
          };
          const sa = await duelRoll(idx);
          const sb = await duelRoll(t);
          if (sa === sb) { this.toast(`تعادل ${sa} — إعادة! 🎲`, 'warn'); await this.wait(900); }
          else winner = sa > sb ? idx : t;
        }
        if (winner < 0) { this.legendCancel(idx, card, 'تعادلات متتالية — لا غالب'); break; }
        const loser = winner === idx ? t : idx;
        const v = roundTo(Math.max(0, this.net(loser)) * card.fx.startPct / 100, this.step);
        if (v <= 0) { this.legendCancel(idx, card, 'قيمة الجائزة صفر'); break; }
        this.transfer(loser, winner, v);
        this.book('كارت أسطوري', loser, winner, v, `${card.title} (الفائز ياخد ${card.fx.startPct}% من رأس مال الخاسر)`);
        this.mood(winner, 'cheer'); this.mood(loser, 'sad');
        voice.playAny(this.P(winner).id, ['reward', 'good-luck']);
        this.toast(`تحدي الملوك! ${this.P(winner).name} كسب واخد ${fmt(v)} من ${this.P(loser).name} ⚔️`, winner === idx ? 'good' : 'bad', { icon: card.icon, title: card.title, reason: `${card.fx.startPct}% من رأس مال ${this.P(loser).name} للفائز`, amount: v, sign: winner === idx ? '+' : '-', who: this.P(winner).name });
        await this.wait(1600);
        break;
      }
      case 'forceMove': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس مؤهل'); break; }
        const tile = await this.pickLegendTile(idx, card, t);
        if (tile === null || !this.board[tile]) { this.legendCancel(idx, card, 'مفيش خانة مؤهلة'); break; }
        const o = this.P(t);
        const dest = this.board[tile];
        this.mood(idx, 'cheer');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`${p.name} نقل ${o.name} قسرًا إلى ${dest.name} 🧲`, 'good', { icon: card.icon, title: card.title, reason: `${o.name} → ${dest.name} (قواعد الخانة تتطبق طبيعي)`, who: p.name });
        await this.wait(1200);
        const steps = (tile - o.pos + N) % N;
        if (steps > 0) await this.moveBy(t, steps);
        await this.resolveTile(t, depth + 1);
        break;
      }
      case 'forceAuction': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس عنده عقار مؤهل'); break; }
        const o = this.P(t);
        const tile = await this.pickLegendTile(idx, card, t);
        if (tile === null || !this.board[tile]) { this.legendCancel(idx, card, 'مفيش عقار مؤهل للمزاد'); break; }
        this.mood(idx, 'cheer'); this.mood(t, 'sad');
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.toast(`${p.name} طرح ${this.board[tile].name} بتاع ${o.name} في مزاد إجباري! 🔨`, 'warn', { icon: card.icon, title: card.title, reason: `مزاد عام على ${this.board[tile].name} — ${o.name} يحتفظ به لو مفيش بيع صحيح`, who: p.name });
        await this.wait(1400);
        await this.runAuction(tile, idx);
        break;
      }
      case 'buyOffer': {
        const t = await this.pickLegendTarget(idx, card);
        if (t === null) { this.legendCancel(idx, card, 'مفيش منافس عنده عقار مؤهل'); break; }
        const o = this.P(t);
        const tile = await this.pickLegendTile(idx, card, t);
        if (tile === null || !this.board[tile]) { this.legendCancel(idx, card, 'مفيش عقار مؤهل أو رصيدك أقل من السعر الأساسي'); break; }
        const price = this.board[tile].price;
        if (p.money < price) { this.legendCancel(idx, card, 'رصيدك أقل من السعر الأساسي'); break; }
        const offer: TradeOffer = { from: idx, to: t, give: [], want: [tile], giveCash: price, wantCash: 0 };
        this.toast(`${p.name} قدّم عرض شراء لـ ${this.board[tile].name} بالسعر الأساسي ${fmt(price)} 🗝️`, 'info', { icon: card.icon, title: card.title, reason: `عرض على ${o.name}: ${fmt(price)} مقابل ${this.board[tile].name} — وللمالك القبول أو الرفض`, amount: price, sign: '-', who: p.name });
        this.s.phase = 'decision';
        this.emit();
        const r = this.proposeTrade(offer);
        let accepted = r === 'accepted';
        if (r === 'pending') accepted = await new Promise<boolean>((res) => { this.res.trade = res; });
        this.s.phase = 'idle';
        this.emit();
        this.mood(idx, accepted ? 'cheer' : 'sad');
        if (!accepted) this.mood(t, 'cheer');
        await this.wait(1200);
        break;
      }
      default:
        this.toast(`${card.title}: الكارت لسه بيتجهّز`, 'info', { icon: card.icon, title: card.title, reason: 'قيد التفعيل', who: p.name });
    }
    void depth;
  }

  /** سطر يشرح اللي هيحصل لما تتسحب البطاقة */
  cardEffect(card: CardDef, idx: number): { text: string; kind: 'good' | 'bad' | 'warn' | 'info'; amount?: number; sign?: '+' | '-' } {
    const fx = card.fx;
    const v = 'v' in fx && (fx.t === 'gain' || fx.t === 'pay' || fx.t === 'collectAll' || fx.t === 'payAll' || fx.t === 'propTax') ? this.money(fx.v) : 0;
    switch (fx.t) {
      case 'gain': return { text: 'هتقبض مبلغ في رصيدك', kind: 'good', amount: v, sign: '+' };
      case 'pay': return { text: 'هتدفع المبلغ ده من رصيدك', kind: 'bad', amount: v, sign: '-' };
      case 'move': return { text: fx.v > 0 ? `هتتقدّم ${fx.v} خانات وتنفّذ الخانة اللي توصلها` : `هترجع ${-fx.v} خانات وتنفّذ الخانة اللي توصلها`, kind: fx.v > 0 ? 'info' : 'warn' };
      case 'goto': return { text: fx.v === 0 ? 'هتروح البداية وتقبض مرتبك' : `هتروح على ${this.board[fx.v]?.name ?? 'الخانة'}`, kind: 'info' };
      case 'collectAll': return { text: 'هتاخد المبلغ ده من كل لاعب', kind: 'good', amount: v, sign: '+' };
      case 'payAll': return { text: 'هتدفع المبلغ ده لكل لاعب', kind: 'bad', amount: v, sign: '-' };
      case 'skip': return { text: 'هتفوّت دورك الجاي', kind: 'warn' };
      case 'jail': return { text: 'هتتحبس جولة: هتفوّت دورك الجاي', kind: 'bad' };
      case 'jailfree': return { text: 'هتاخد كارت خروج من السجن وتحتفظ بيه', kind: 'good' };
      case 'propTax': { const n = this.ownedTiles(idx).length; return n ? { text: `هتدفع على ${n} عقار عندك (${fmt(v)} للعقار)`, kind: 'bad', amount: v * n, sign: '-' } : { text: 'مالكش عقارات، هتنجو من الضريبة', kind: 'good' }; }
    }
  }
  /** لوحة تفاصيل الكارت العادي — نفس أسلوب لوحة الأسطوري بشكل مدمج */
  cardPanel(card: CardDef, idx: number): { kind: 'good' | 'bad' | 'warn' | 'info'; big: string; bigUnit?: string; bigLabel: string; who: string; steps: string[] } {
    const e = this.cardEffect(card, idx);
    const fx = card.fx;
    const amtFull = e.amount ? fmt(e.amount) : '';
    const amtParts = amtFull.split(' ');
    const amt = amtParts[0] ?? '';
    const unit = amtParts.slice(1).join(' ') || undefined;
    switch (fx.t) {
      case 'gain': return { kind: e.kind, big: `+${amt}`, bigUnit: unit, bigLabel: 'تدخل رصيدك', who: 'المستفيد: إنت', steps: [] };
      case 'pay': return { kind: e.kind, big: `-${amt}`, bigUnit: unit, bigLabel: 'يخرج من رصيدك', who: 'الخاسر: إنت', steps: [] };
      case 'move': return { kind: e.kind, big: fx.v > 0 ? `+${fx.v}` : `${fx.v}`, bigLabel: fx.v > 0 ? 'خانات لقدام' : 'خانات لورا', who: 'المتأثر: إنت', steps: ['الطوكن بيتحرك الخانات دي', 'بتنفّذ الخانة اللي توصلها'] };
      case 'goto': return { kind: e.kind, big: '🏁', bigLabel: fx.v === 0 ? 'ارجع البداية' : 'انتقال', who: 'المتأثر: إنت', steps: [fx.v === 0 ? 'بتروح للبداية' : `بتروح على ${this.board[fx.v]?.name ?? 'الخانة'}`, fx.v === 0 ? 'وتقبض مرتبك' : 'وتنفّذ قواعد الخانة'] };
      case 'collectAll': return { kind: e.kind, big: `+${amt}`, bigUnit: unit, bigLabel: 'من كل لاعب', who: 'المتأثر: كل المنافسين', steps: ['كل منافس يدفع لك المبلغ', 'بيتجمّع كله في رصيدك'] };
      case 'payAll': return { kind: e.kind, big: `-${amt}`, bigUnit: unit, bigLabel: 'لكل لاعب', who: 'الخاسر: إنت', steps: ['بتدفع لكل منافس المبلغ', 'بيتخصم من رصيدك'] };
      case 'skip': return { kind: e.kind, big: '⏭️', bigLabel: 'فوّت دور', who: 'المتأثر: إنت', steps: ['دورك الجاي بيتخطى', 'بترجع تلعب بعده طبيعي'] };
      case 'jail': return { kind: e.kind, big: '⛓️', bigLabel: 'سجن جولة', who: 'المتأثر: إنت', steps: ['بتروح السجن فورًا', 'بتفوّت دورك الجاي'] };
      case 'jailfree': return { kind: e.kind, big: '🗝️', bigLabel: 'كارت خروج', who: 'المستفيد: إنت', steps: ['بتحتفظ بالكارت', 'بتستخدمه لو اتحبست'] };
      case 'propTax': return { kind: e.kind, big: e.amount ? `-${amt}` : '0', bigUnit: e.amount ? unit : undefined, bigLabel: 'ضريبة عقارات', who: 'المتأثر: إنت', steps: [e.text, 'بتتخصم من رصيدك'] };
      default: return { kind: e.kind, big: card.icon, bigLabel: card.title, who: '', steps: [e.text] };
    }
  }
  private async applyCard(idx: number, card: CardDef, depth: number) {
    const p = this.P(idx);
    const raw = card.fx;
    // كل مبالغ البطاقات مكتوبة بعملة مصر المرجعية → تُحوّل لعملة الدولة
    const fx = raw.t === 'gain' || raw.t === 'pay' || raw.t === 'collectAll' || raw.t === 'payAll' || raw.t === 'propTax'
      ? { ...raw, v: this.money(raw.v) } : raw;
    switch (fx.t) {
      case 'gain':
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.gain(idx, fx.v); this.mood(idx, 'cheer');
        this.toast(`${p.name}: ${card.title} +${fmt(fx.v)}`, 'good', { icon: card.icon, title: card.title, reason: 'كارت حظ', amount: fx.v, sign: '+', who: p.name });
        await this.wait(1100);
        break;
      case 'pay':
        voice.playAny(p.id, ['tax', 'bad-luck']);
        this.mood(idx, 'sad'); this.charge(idx, fx.v);
        this.toast(`${p.name}: ${card.title} -${fmt(fx.v)}`, 'bad', { icon: card.icon, title: card.title, reason: 'كارت حظ', amount: fx.v, sign: '-', who: p.name });
        await this.wait(1100);
        break;
      case 'move':
      case 'goto': {
        const steps = fx.t === 'move' ? fx.v : (fx.v - p.pos + N) % N;
        this.mood(idx, 'wow', 1400);
        if (steps !== 0) await this.moveBy(idx, steps);
        if (depth < 2) await this.resolveTile(idx, depth + 1);
        break;
      }
      case 'collectAll':
        voice.playAny(p.id, ['reward', 'good-luck']);
        this.s.players.forEach((o) => { if (o.idx !== idx && !o.bankrupt) this.transfer(o.idx, idx, fx.v); });
        this.mood(idx, 'cheer');
        this.toast(`${p.name} حصّل ${fmt(fx.v)} من كل لاعب 🎁`, 'good', { icon: '🎁', title: 'هدية من الكل', reason: 'حصّل من كل لاعب', amount: fx.v, sign: '+', who: p.name });
        await this.wait(1300);
        break;
      case 'payAll':
        voice.playAny(p.id, ['tax', 'bad-luck']);
        this.s.players.forEach((o) => { if (o.idx !== idx && !o.bankrupt && !p.bankrupt) this.transfer(idx, o.idx, fx.v); });
        this.mood(idx, 'sad');
        this.toast(`${p.name} دفع ${fmt(fx.v)} لكل لاعب 🍰`, 'bad', { icon: '🍰', title: 'عزومة', reason: 'دفع لكل لاعب', amount: fx.v, sign: '-', who: p.name });
        await this.wait(1300);
        break;
      case 'skip':
        p.skip = 1; this.mood(idx, 'sad');
        this.jailed.add(idx);
        this.toast(`${p.name} هيفوّت دوره الجاي 🚧`, 'warn', { icon: '🚧', title: 'فوّت دور', reason: 'هتفوّت دورك الجاي', who: p.name });
        await this.wait(1100);
        break;
      case 'jail':
        this.toast(`${p.name} اتقبض عليه وراح السجن 🚔`, 'bad', { icon: '🚔', title: 'اذهب إلى السجن حالًا', reason: 'هتتحبس جولة وتفوّت دورك الجاي', who: p.name });
        this.goJail(idx);
        await this.wait(1300);
        break;
      case 'jailfree':
        p.jailFree = (p.jailFree ?? 0) + 1;
        this.mood(idx, 'cheer');
        this.toast(`${p.name} خد كارت خروج من السجن 🗝️`, 'good', { icon: '🗝️', title: 'كارت خروج من السجن', reason: 'محتفظ بيه لحد ما تحتاجه', who: p.name });
        this.persist();
        await this.wait(1100);
        break;
      case 'propTax': {
        const n = this.ownedTiles(idx).length;
        if (n && (p.immune ?? 0) > 0) {
          this.toast(`${p.name} نجا من الضريبة العقارية بالحصانة الملكية 🛡️`, 'good', { icon: '🛡️', title: 'حصانة ملكية', reason: `اتوفّر ${fmt(n * fx.v)} ضريبة عقارية`, who: p.name });
          await this.wait(1100);
          break;
        }
        if (n) voice.playAny(p.id, ['tax', 'bad-luck']);
        if (n) { this.charge(idx, n * fx.v); this.mood(idx, 'sad'); this.toast(`${p.name} دفع ضريبة عقارية ${fmt(n * fx.v)}`, 'bad', { icon: '🧾', title: 'ضرائب', reason: `ضريبة على ${n} عقار من عقاراتك`, amount: n * fx.v, sign: '-', who: p.name }); }
        else this.toast(`${p.name} مالوش عقارات… نجا من الضريبة 😅`, 'good', { icon: '😅', title: 'ضرائب', reason: 'مفيش عقارات، مفيش ضريبة', who: p.name });
        await this.wait(1100);
        break;
      }
    }
  }

  /* ---------- auction ---------- */
  runAuction(tileIdx: number, trigger: number): Promise<void> {
    const t = this.board[tileIdx];
    const start = Math.max(this.money(50_000), roundTo(t.price * 0.5, this.step));
    const players = this.s.players;
    const a: AuctionState = {
      tile: tileIdx, trigger, start, bid: start, bidder: null,
      withdrawn: players.map((p) => p.bankrupt), timeLeft: 15, maxTime: 15,
      status: 'live', message: '', bids: 0,
    };
    this.s.auction = a;
    this.s.popup = null;
    this.s.phase = 'auction';
    this.auctionBidders.clear();
    voice.play(this.P(trigger).id, 'auction-enter');
    for (const cue of auctionCues('start')) voice.playAuction(cue, this.country.id);
    sfx.card();
    this.emit();
    const pers = players.map((p) => rnd(0.75, 1.3) * (p.human ? 1 : this.botAI(p.idx).auctionFactor));
    const nextAct = players.map(() => rnd(2.2, 4));
    return new Promise<void>((resolve) => {
      let lastSec = 99;
      let saidOnce = false;
      let saidTwice = false;
      const done = () => {
        if (this.res.result === undefined) return;
        this.res.result = undefined;
        this.s.auction = null;
        voice.endAuctionVoices(false); // المزاد اتقفل: مفيش أي صوت مزاد يفضل في الطابور
        this.emit();
        resolve();
      };
      this.auctionTimer = setInterval(() => {
        if (!this.alive || a.status !== 'live' || this.paused) return;
        a.timeLeft = Math.max(0, a.timeLeft - 0.25);
        const sec = Math.ceil(a.timeLeft);
        /* تكة العد التنازلي اتشالت ضمن تقليل المؤثرات */
        if (sec !== lastSec) {
          if (sec === 3 && !saidOnce) { saidOnce = true; for (const cue of auctionCues('countdown', { sec })) voice.playAuction(cue, this.country.id); }
          if (sec === 2 && !saidTwice) { saidTwice = true; for (const cue of auctionCues('countdown', { sec })) voice.playAuction(cue, this.country.id); }
        }
        lastSec = sec;
        players.forEach((p) => {
          if (p.human || a.withdrawn[p.idx] || a.bidder === p.idx) return;
          nextAct[p.idx] -= 0.25;
          if (nextAct[p.idx] > 0) return;
          nextAct[p.idx] = rnd(1.1, 3);
          const cap = Math.min(t.price * pers[p.idx], p.money - this.money(300_000));
          const inc = roundTo(Math.max(this.money(100_000), t.price * rnd(0.02, 0.08)), this.step);
          const nb = a.bidder === null ? a.start : a.bid + inc;
          if (nb <= cap) this.placeBid(p.idx, nb);
          else { a.withdrawn[p.idx] = true; }
        });
        const active = players.filter((p) => !a.withdrawn[p.idx]);
        const sole = a.bidder !== null && active.length === 1 && active[0].idx === a.bidder;
        if (a.timeLeft <= 0 || active.length === 0 || sole) {
          if (this.auctionTimer) clearInterval(this.auctionTimer);
          this.finishAuction(a);
          this.res.result = done;
          this.later(done, 3600);
        }
        this.emit();
      }, 250);
    });
  }

  private finishAuction(a: AuctionState) {
    const t = this.board[a.tile];
    voice.endAuctionVoices(true); // جمل العدّ التنازلي والمزايدات اللي لسه واقفة في الطابور بقت قديمة
    if (a.bidder !== null) {
      const w = this.P(a.bidder);
      w.money -= a.bid;
      this.s.props[a.tile] = { owner: w.idx, level: 0, debt: null };
      this.checkGroupCele(w.idx, a.tile);
      this.book('مزاد', w.idx, null, a.bid, t.name);
      a.status = 'sold';
      a.message = `${t.name} ل${w.name} — اتباعت بـ ${fmt(a.bid)} · الفلوس للبنك`;
      sfx.bang();
      this.pop(w.idx, -a.bid);
      this.burst(a.tile, w.color);
      this.mood(w.idx, 'win', 3200);
      this.s.players.forEach((o) => { if (o.idx !== w.idx && !o.bankrupt) this.mood(o.idx, 'sad', 2600); });
      for (const cue of auctionCues('sold')) voice.playAuction(cue, this.country.id);
      voice.play(w.id, 'auction-win');
      /* كل من زايد فعلًا ولم يفز (وغير مفلس) يسمع جملة الخسارة — لا مجرد الحاضرين */
      for (const o of this.s.players) if (o.idx !== w.idx && !o.bankrupt && this.auctionBidders.has(o.idx)) voice.play(o.id, 'auction-lose');
      this.auctionBidders.clear();
      this.toast(`${w.name} كسب مزاد ${t.name} بـ ${fmt(a.bid)} 🔨`, 'good', { icon: '🔨', title: 'فاز بالمزاد', reason: t.name, amount: a.bid, sign: '-', who: w.name });
      this.ensureSolvent(w.idx);
      this.persist();
    } else {
      a.status = 'nosale';
      a.message = this.s.props[a.tile]?.owner !== null && this.s.props[a.tile]?.owner !== undefined ? 'محدش زايد · العقار فضل مع صاحبه' : 'محدش زايد · العقار فضل مع البنك';
      for (const cue of auctionCues('nosale')) voice.playAuction(cue, this.country.id);
    }
  }

  skipAuctionResult() { this.res.result?.(); }

  placeBid(idx: number, amount: number): boolean {
    const a = this.s.auction;
    if (!a || a.status !== 'live' || a.withdrawn[idx]) return false;
    const p = this.P(idx);
    if (p.frozen && p.frozen > 0) return false; // تجميد الثروة: ممنوع مزايدة
    const min = a.bidder === null ? a.start : a.bid + this.step;
    if (amount < min || amount > p.money) return false;
    const firstBid = a.bidder === null;
    a.bid = amount; a.bidder = idx; a.bids++;
    this.auctionBidders.add(idx);
    a.timeLeft = Math.max(a.timeLeft, 7);
    a.maxTime = Math.max(a.maxTime, 15);
    for (const cue of auctionCues('bid', { first: firstBid })) voice.playAuction(cue, this.country.id);
    /* صوت المزايدة الروتيني اتشال — المهم: صوت البيع (bang) */
    this.mood(idx, 'cheer', 1200);
    this.emit();
    return true;
  }
  raiseBid(delta: number, idx?: number) {
    const a = this.s.auction;
    if (!a) return false;
    const who = idx ?? this.human.idx;
    return this.placeBid(who, (a.bidder === null ? a.start : a.bid) + delta);
  }
  withdraw(idx: number) {
    const a = this.s.auction;
    if (!a || a.status !== 'live' || a.bidder === idx) return;
    a.withdrawn[idx] = true;
    this.toast(`${this.P(idx).name} انسحب من المزاد`, 'info');
    this.emit();
  }

  /* ---------- UI actions ---------- */
  roll() {
    if (!this.myLockedTurn()) return;
    if (this.s.phase === 'awaitRoll' && this.P(this.s.turn).human) { sfx.click(); this.res.roll?.(); }
  }
  chooseBuy(c: BuyChoice) {
    if (!this.myLockedTurn() && c !== 'timeout') return;
    const pop = this.s.popup;
    if (!pop || pop.type !== 'buy' || !this.res.buy) return;
    const t = this.board[pop.tile];
    const p = this.human;
    if (c === 'cash' && p.money < t.price) { this.toast('رصيدك مش كفاية للشراء كاش', 'warn'); return; }
    if (c === 'install') {
      if (!this.settings.installments) return;
      if (p.money < this.installmentPlan(t).down) { this.toast('رصيدك مش كفاية للمقدّم', 'warn'); return; }
    }
    if (c === 'auction' && !this.settings.auctions) return;
    this.clearT(this.decisionTimer);
    this.s.popup = null;
    const r = this.res.buy; this.res.buy = undefined;
    this.emit();
    r(c);
  }
  chooseBuild(yes: boolean) {
    if (!this.myLockedTurn()) return;
    const r = this.res.build; if (!r) return;
    this.res.build = undefined;
    this.s.popup = null;
    this.emit();
    r(yes);
  }
  closeCard() { if (!this.myLockedTurn()) return; const r = this.res.card; if (r) { this.res.card = undefined; r(); } }
  /** رهن العقار للبنك مقابل 50% من قيمته (لازم يكون بلا مباني) */
  mortgage(tile: number): boolean {
    const st = this.s.props[tile];
    if (!st || st.owner === null || st.mortgaged || st.level > 0) return false;
    if (st.debt) return false; // تعارض: ممنوع رهن عقار لسه عليه أقساط للبنك — سدّد مبكرًا الأول
    const p = this.P(st.owner);
    const t = this.board[tile];
    if (t.group && this.groupTiles(t.group).some((g) => (this.s.props[g.i]?.level ?? 0) > 0)) return false;
    const value = this.mortgageValue(tile);
    this.gain(st.owner, value);
    st.mortgaged = true;
    this.book('رهن', null, st.owner, value, t.name);
    this.toast(`${p.name} رهن ${t.name} للبنك واستلم ${fmt(value)} 🏦`, 'warn', { icon: '🏦', title: 'رهن عقار', reason: `${t.name} اترهن للبنك`, amount: value, sign: '+', who: p.name });
    voice.play(p.id, 'mortgage');
    sfx.mortgage();
    this.persist();
    this.emit();
    return true;
  }

  /** سداد مبكر لأقساط عقار: يدفع الباقي كله مرة واحدة ويتحرر العقار (رهن/تداول/ضمان قرض) */
  payoffDebt(tile: number): boolean {
    const st = this.s.props[tile];
    if (!st || st.owner === null || !st.debt) return false;
    const p = this.P(st.owner);
    const total = st.debt.left * st.debt.amount;
    if (p.money < total) return false;
    p.money -= total;
    this.pop(st.owner, -total);
    this.book('سداد مبكر', st.owner, null, total, `${this.board[tile].name} (${st.debt.left} قسط)`);
    st.debt = null;
    this.toast(`${p.name} سدد أقساط ${this.board[tile].name} كلها مبكرًا: ${fmt(total)} 💳`, 'good', { icon: '💳', title: 'سداد مبكر', reason: `${this.board[tile].name} بقى ملكك كامل — تقدر ترهنه أو تتداوله`, amount: total, sign: '-', who: p.name });
    this.persist();
    this.emit();
    return true;
  }

  /** فك الرهن مقابل 55% من السعر */
  unmortgage(tile: number): boolean {
    const st = this.s.props[tile];
    if (!st || st.owner === null || !st.mortgaged) return false;
    const p = this.P(st.owner);
    const t = this.board[tile];
    const cost = this.unmortgageCost(tile);
    if (p.money < cost) return false;
    p.money -= cost;
    this.pop(st.owner, -cost);
    st.mortgaged = false;
    sfx.unmortgage();
    this.book('فك رهن', st.owner, null, cost, t.name);
    this.toast(`${p.name} فك رهن ${t.name} بـ ${fmt(cost)} ✅`, 'good', { icon: '🔓', title: 'فك رهن', reason: `${t.name} رجع ملكك`, amount: cost, sign: '-', who: p.name });
    this.persist();
    this.emit();
    return true;
  }

  buildNow(tile: number): boolean {
    const cur = this.P(this.s.turn);
    if (!this.canManage) return false;
    return this.doBuild(cur.idx, tile);
  }
}
