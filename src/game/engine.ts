import { CARDS, CHARS, N, RENT_MULT, SALARY, TILES, buildCost, charOf, fmt, groupTiles } from './data';
import type { CardDef, CharId, Mood, Tile } from './data';
import { BOT_AI } from './modes';
import type { BotLevel, GameMode, SeatConfig } from './modes';
import { sfx } from './sfx';

export interface Settings {
  humanId: CharId;
  rounds: number;
  installments: boolean;
  auctions: boolean;
  startCash: number;
  /** نمط اللعب — افتراضيًا "ضد الكمبيوتر" للحفاظ على السلوك القديم */
  mode?: GameMode;
  /** مقاعد اللاعبين (2 إلى 4). لو مش موجودة يتم استخدام الوضع القديم: أنت + 3 بوتات */
  seats?: SeatConfig[];
  /** مستوى ذكاء الكمبيوتر الافتراضي */
  botLevel?: BotLevel;
  /** كود الغرفة في نمط الأونلاين */
  roomCode?: string;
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
  bankrupt: boolean;
  /** مستوى ذكاء الكمبيوتر (للاعبين الآليين فقط) */
  level?: BotLevel;
  /** وسم يظهر بجانب الاسم (لاعب 2 / كمبيوتر 1 …) */
  label?: string;
}
export interface PropState {
  owner: number | null;
  level: number;
  debt: { left: number; amount: number } | null;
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
export interface ToastItem { id: number; text: string; kind: 'info' | 'good' | 'bad' | 'warn' }
export interface PopItem { id: number; pid: number; tile: number; amount: number }
export type Popup = { type: 'buy'; tile: number; deadline: number } | { type: 'build'; tile: number } | null;
export type Phase = 'idle' | 'awaitRoll' | 'rolling' | 'moving' | 'landing' | 'decision' | 'auction' | 'card' | 'over';
export type BuyChoice = 'cash' | 'install' | 'auction' | 'close' | 'timeout';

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
  popup: Popup;
  auction: AuctionState | null;
  card: { card: CardDef; id: number } | null;
  toasts: ToastItem[];
  log: ToastItem[];
  pops: PopItem[];
  mood: Record<number, Mood>;
  fx: { id: number; tile: number; color: string }[];
  moving: number | null;
  banner: { id: number; text: string; idx: number } | null;
  ranking: number[];
}

const STOP = new Error('stopped');
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const roundTo = (v: number, step: number) => Math.round(v / step) * step;

export class Engine {
  s: State;
  version = 0;
  private subs = new Set<() => void>();
  private alive = true;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private uid = 1;
  private res: {
    roll?: () => void;
    buy?: (c: BuyChoice) => void;
    card?: () => void;
    build?: (b: boolean) => void;
    result?: () => void;
  } = {};
  private moodTimers: Record<number, ReturnType<typeof setTimeout>> = {};
  private auctionTimer: ReturnType<typeof setInterval> | null = null;
  private decisionTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(public settings: Settings) {
    const seats = settings.seats && settings.seats.length >= 2 ? settings.seats.slice(0, 4) : null;
    let players: Player[];
    if (seats) {
      const used = new Set<CharId>();
      players = seats.map((seat, idx) => {
        // ضمان عدم تكرار الشخصيات داخل المباراة
        let id = seat.id;
        if (used.has(id)) {
          const free = CHARS.map((c) => c.id).find((c) => !used.has(c));
          if (free) id = free;
        }
        used.add(id);
        const c = charOf(id);
        return {
          idx, id: c.id, name: c.name, color: c.color, human: seat.kind === 'human',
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
    TILES.forEach((t) => { if (t.kind === 'prop') props[t.i] = { owner: null, level: 0, debt: null }; });
    this.s = {
      players, props, round: 1, total: settings.rounds, turn: 0, phase: 'idle',
      dice: null, rollId: 0, showDice: false, popup: null, auction: null, card: null,
      toasts: [], log: [], pops: [], mood: {}, fx: [], moving: null, banner: null, ranking: [],
    };
  }

  /* ---------- plumbing ---------- */
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getVersion = () => this.version;
  emit() { this.version++; this.subs.forEach((f) => f()); }
  start() { void this.run(); }
  stop() {
    this.alive = false;
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    if (this.auctionTimer) clearInterval(this.auctionTimer);
    if (this.decisionTimer) clearTimeout(this.decisionTimer);
    Object.values(this.moodTimers).forEach(clearTimeout);
  }
  private wait(ms: number) {
    return new Promise<void>((res, rej) => {
      if (!this.alive) return rej(STOP);
      const t = setTimeout(() => { this.timers.delete(t); if (this.alive) res(); else rej(STOP); }, ms);
      this.timers.add(t);
    });
  }
  private later(fn: () => void, ms: number) {
    const t = setTimeout(() => { this.timers.delete(t); if (this.alive) fn(); }, ms);
    this.timers.add(t);
  }
  /**
   * اللاعب البشري صاحب الدور الحالي (للّعب المحلي بأكثر من لاعب).
   * لو الدور على بوت، بيرجع أول لاعب بشري — وبكده كل واجهات اللعبة تفضل شغالة.
   */
  get human() {
    const cur = this.s.players[this.s.turn];
    if (cur && cur.human) return cur;
    return this.s.players.find((p) => p.human) ?? this.s.players[0];
  }
  get humans() { return this.s.players.filter((p) => p.human); }
  get mode(): GameMode { return this.settings.mode ?? 'bots'; }
  /** مستوى ذكاء البوت المالك للدور/المقعد */
  private botAI(idx: number) { return BOT_AI[this.P(idx).level ?? this.settings.botLevel ?? 'medium']; }
  private P(i: number) { return this.s.players[i]; }

  toast(text: string, kind: ToastItem['kind'] = 'info') {
    const id = this.uid++;
    const item = { id, text, kind };
    this.s.toasts = [...this.s.toasts.slice(-2), item];
    this.s.log = [item, ...this.s.log].slice(0, 40);
    this.later(() => { this.s.toasts = this.s.toasts.filter((t) => t.id !== id); this.emit(); }, 3400);
    this.emit();
  }
  mood(idx: number, m: Mood, ms = 2600) {
    this.s.mood[idx] = m;
    if (this.moodTimers[idx]) clearTimeout(this.moodTimers[idx]);
    if (ms > 0) this.moodTimers[idx] = setTimeout(() => { if (this.alive && this.s.phase !== 'over') { this.s.mood[idx] = 'idle'; this.emit(); } }, ms);
    this.emit();
  }
  private pop(pid: number, amount: number) {
    const id = this.uid++;
    this.s.pops = [...this.s.pops, { id, pid, tile: this.P(pid).pos, amount }];
    if (amount > 0) sfx.coin(); else sfx.pay();
    this.later(() => { this.s.pops = this.s.pops.filter((p) => p.id !== id); this.emit(); }, 2100);
    this.emit();
  }
  private burst(tile: number, color: string) {
    const id = this.uid++;
    this.s.fx = [...this.s.fx, { id, tile, color }];
    this.later(() => { this.s.fx = this.s.fx.filter((f) => f.id !== id); this.emit(); }, 1200);
    this.emit();
  }

  /* ---------- economy helpers ---------- */
  ownedTiles(idx: number) { return Object.keys(this.s.props).map(Number).filter((k) => this.s.props[k].owner === idx); }
  assets(idx: number) {
    return this.ownedTiles(idx).reduce((sum, k) => {
      const t = TILES[k]; const st = this.s.props[k];
      return sum + t.price + st.level * buildCost(t) - (st.debt ? st.debt.left * st.debt.amount : 0);
    }, 0);
  }
  net(idx: number) { return this.P(idx).money + this.assets(idx); }
  ownsGroup(idx: number, t: Tile) { return !!t.group && groupTiles(t.group).every((g) => this.s.props[g.i].owner === idx); }
  rentOf(tile: number) {
    const t = TILES[tile]; const st = this.s.props[tile];
    let r = t.rent * RENT_MULT[st.level];
    if (st.level === 0 && st.owner !== null && this.ownsGroup(st.owner, t)) r *= 2;
    return Math.round(r / 10000) * 10000;
  }
  installmentPlan(t: Tile) {
    const down = roundTo(t.price * 0.3, 10000);
    const amount = roundTo(((t.price - down) * 1.1) / 4, 10000);
    return { down, amount, count: 4 };
  }
  ranking() {
    return this.s.players.map((p) => p.idx).sort((a, b) => {
      const pa = this.P(a); const pb = this.P(b);
      if (pa.bankrupt !== pb.bankrupt) return pa.bankrupt ? 1 : -1;
      return this.net(b) - this.net(a);
    });
  }

  private gain(idx: number, amount: number) { this.P(idx).money += amount; this.pop(idx, amount); }
  private charge(idx: number, amount: number) { this.P(idx).money -= amount; this.pop(idx, -amount); this.ensureSolvent(idx); }
  private transfer(from: number, to: number, amount: number) {
    this.P(from).money -= amount; this.P(to).money += amount;
    this.pop(from, -amount); this.pop(to, amount);
    this.ensureSolvent(from);
  }
  private ensureSolvent(idx: number) {
    const p = this.P(idx);
    while (p.money < 0) {
      const owned = this.ownedTiles(idx).sort((a, b) => TILES[a].price - TILES[b].price);
      if (!owned.length) break;
      const k = owned[0]; const st = this.s.props[k]; const t = TILES[k];
      const val = Math.round((t.price + st.level * buildCost(t)) * 0.5);
      p.money += val; st.owner = null; st.level = 0; st.debt = null;
      this.toast(`${p.name} باع ${t.name} للبنك بـ ${fmt(val)} عشان يسدد ديونه`, 'warn');
    }
    if (p.money < 0) this.goBankrupt(idx);
  }
  private goBankrupt(idx: number) {
    const p = this.P(idx);
    p.bankrupt = true; p.money = 0;
    this.ownedTiles(idx).forEach((k) => { this.s.props[k] = { owner: null, level: 0, debt: null }; });
    this.mood(idx, 'lose', 0);
    sfx.lose();
    this.toast(`${p.name} أفلس وخرج من اللعبة! 💔`, 'bad');
  }
  private aliveCount() { return this.s.players.filter((p) => !p.bankrupt).length; }

  /* ---------- main loop ---------- */
  private async run() {
    try {
      await this.wait(900);
      outer: for (let r = 1; r <= this.settings.rounds; r++) {
        this.s.round = r;
        this.emit();
        for (const p of this.s.players) {
          if (this.aliveCount() <= 1) break outer;
          if (p.bankrupt) continue;
          await this.playTurn(p.idx);
        }
      }
      this.finish();
    } catch (e) {
      if (e !== STOP) console.error(e);
    }
  }

  private finish() {
    this.s.phase = 'over';
    this.s.popup = null;
    this.s.ranking = this.ranking();
    this.s.ranking.forEach((idx, rank) => this.mood(idx, rank === 0 ? 'win' : rank === this.s.ranking.length - 1 ? 'lose' : 'sad', 0));
    sfx.win();
    this.emit();
  }

  private async playTurn(idx: number) {
    const p = this.P(idx);
    this.s.turn = idx;
    this.s.banner = { id: this.uid++, text: `دور ${p.name}`, idx };
    this.s.phase = 'idle';
    this.emit();
    this.later(() => { this.s.banner = null; this.emit(); }, 1500);
    await this.wait(700);
    if (p.skip > 0) {
      p.skip--;
      this.toast(`${p.name} عالق في زحمة الدائري ويفوّت دوره ⏳`, 'warn');
      this.mood(idx, 'sad');
      await this.wait(1500);
      return;
    }
    let again = true;
    let doubles = 0;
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
        if (doubles >= 3) {
          this.toast('3 مرات دبل ورا بعض! رايح زحمة الدائري 🚦', 'bad');
          this.s.moving = idx;
          p.pos = 10; p.skip = 1;
          this.emit();
          await this.wait(1200);
          this.s.moving = null;
          return;
        }
        this.toast(`دبل ${a}! ${p.name} يلعب تاني 🎲`, 'good');
        again = true;
      }
      await this.moveBy(idx, a + b);
      await this.resolveTile(idx, 0);
      if (p.skip > 0) again = false;
    }
    this.s.phase = 'idle';
    this.emit();
    await this.wait(500);
  }

  private async rollDice(): Promise<[number, number]> {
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
      sfx.step();
      this.emit();
      await this.wait(260);
    }
    this.s.moving = null;
    this.emit();
    await this.wait(250);
  }

  private passStart(idx: number) {
    const p = this.P(idx);
    this.gain(idx, SALARY);
    this.toast(`${p.name} عدّى البداية واستلم ${fmt(SALARY)} 🏁`, 'good');
    this.ownedTiles(idx).forEach((k) => {
      const st = this.s.props[k]; const t = TILES[k];
      if (!st.debt) return;
      if (p.money >= st.debt.amount) {
        p.money -= st.debt.amount;
        this.pop(idx, -st.debt.amount);
        st.debt.left--;
        if (st.debt.left <= 0) { st.debt = null; this.toast(`${p.name} سدد آخر قسط على ${t.name} ✅`, 'good'); }
        else this.toast(`قسط ${t.name}: ${fmt(st.debt.amount)} (باقي ${st.debt.left})`, 'warn');
      } else {
        this.toast(`${p.name} ما قدرش يسدد قسط ${t.name} والبنك سحب العقار!`, 'bad');
        this.s.props[k] = { owner: null, level: 0, debt: null };
      }
    });
  }

  /* ---------- tile resolution ---------- */
  private async resolveTile(idx: number, depth: number): Promise<void> {
    const p = this.P(idx);
    const t = TILES[p.pos];
    this.s.phase = 'landing';
    this.emit();
    switch (t.kind) {
      case 'prop': await this.landProp(idx, t); break;
      case 'start':
        this.gain(idx, 500_000);
        this.mood(idx, 'cheer');
        this.toast(`${p.name} وقف على البداية: بونص 500 ألف 🎁`, 'good');
        await this.wait(1100);
        break;
      case 'club':
        this.gain(idx, 400_000);
        this.mood(idx, 'cheer');
        this.toast(`${p.name} استمتع بالنادي واستلم 400 ألف 🏊`, 'good');
        await this.wait(1200);
        break;
      case 'chance':
      case 'stamp':
      case 'mixed':
        await this.drawCard(idx, t.kind === 'mixed' ? (Math.random() < 0.5 ? 'chance' : 'stamp') : t.kind, depth);
        break;
      case 'disaster': {
        const amt = Math.max(500_000, roundTo(p.money * 0.08, 50_000));
        this.toast(`كارثة على الدائري! ${p.name} يدفع ${fmt(amt)} 🔧`, 'bad');
        this.mood(idx, 'wow', 1200);
        await this.wait(500);
        this.mood(idx, 'sad');
        this.charge(idx, amt);
        await this.wait(1300);
        break;
      }
      case 'traffic':
        p.skip = 1;
        this.mood(idx, 'sad');
        this.toast(`${p.name} علق في زحمة الدائري ويفوّت دوره الجاي 🚗`, 'warn');
        await this.wait(1300);
        break;
      case 'monorail': {
        const steps = 3 + Math.floor(Math.random() * 6);
        this.toast(`${p.name} ركب المونوريل وهيتقدم ${steps} خانات 🚝`, 'good');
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
      const grp = groupTiles(t.group);
      nearGroup = grp.length > 1 && grp.every((g) => g.i === t.i || this.s.props[g.i]?.owner === p.idx);
    }
    const boost = nearGroup ? ai.groupBoost : 0;

    if (p.money >= t.price + ai.cashBuffer && Math.random() < Math.min(1, ai.buyChance + boost)) return 'cash';
    if (this.settings.installments && p.money >= down + ai.cashBuffer * 0.6 && Math.random() < Math.min(1, ai.installChance + boost)) return 'install';
    if (p.money >= t.price + 300_000 && Math.random() < ai.buyChance * 0.55) return 'cash';
    // البوت الصعب بيفضّل المزاد بدل ما يسيب العقار
    if (this.settings.auctions && ai.auctionFactor >= 1 && p.money > t.price * 0.6 && Math.random() < 0.4) return 'auction';
    return this.settings.auctions ? 'auction' : 'close';
  }

  private async landProp(idx: number, t: Tile) {
    const p = this.P(idx);
    const st = this.s.props[t.i];
    if (st.owner === null) {
      let choice: BuyChoice;
      if (p.human) {
        this.s.popup = { type: 'buy', tile: t.i, deadline: Date.now() + 45_000 };
        this.s.phase = 'decision';
        this.mood(idx, 'wow', 1500);
        sfx.card();
        this.emit();
        choice = await new Promise<BuyChoice>((res) => {
          this.res.buy = res;
          this.decisionTimer = setTimeout(() => this.chooseBuy('timeout'), 45_000);
        });
      } else {
        await this.wait(900);
        choice = this.botBuyChoice(p, t);
      }
      if (choice === 'cash' || choice === 'install') {
        this.purchase(idx, t, choice === 'install');
        await this.wait(1200);
      } else if ((choice === 'auction' || choice === 'timeout') && this.settings.auctions) {
        this.toast(`${p.name} سابها للمزاد: ${t.name}`, 'info');
        await this.runAuction(t.i, idx);
      }
    } else if (st.owner === idx) {
      await this.offerBuild(idx, t);
    } else {
      const owner = this.P(st.owner);
      const rent = this.rentOf(t.i);
      this.toast(`${p.name} دفع إيجار ${fmt(rent)} لـ ${owner.name} على ${t.name}`, 'bad');
      this.mood(idx, 'sad');
      this.mood(owner.idx, 'cheer');
      this.transfer(idx, owner.idx, rent);
      await this.wait(1600);
    }
  }

  private purchase(idx: number, t: Tile, inst: boolean) {
    const p = this.P(idx);
    const st = this.s.props[t.i];
    if (!inst) {
      p.money -= t.price;
      this.pop(idx, -t.price);
    } else {
      const plan = this.installmentPlan(t);
      p.money -= plan.down;
      this.pop(idx, -plan.down);
      st.debt = { left: plan.count, amount: plan.amount };
    }
    st.owner = idx; st.level = 0;
    this.burst(t.i, p.color);
    this.mood(idx, 'cheer');
    sfx.buy();
    this.toast(`${p.name} اشترى ${t.name} ${inst ? 'بالتقسيط' : 'كاش'} 🎉`, 'good');
  }

  private async offerBuild(idx: number, t: Tile) {
    const p = this.P(idx);
    const st = this.s.props[t.i];
    if (st.level >= 3) { await this.wait(500); return; }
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
    const p = this.P(idx); const t = TILES[tile]; const st = this.s.props[tile];
    const cost = buildCost(t);
    if (!st || st.owner !== idx || st.level >= 3 || p.money < cost) return false;
    p.money -= cost;
    st.level++;
    this.pop(idx, -cost);
    this.burst(tile, p.color);
    this.mood(idx, 'cheer');
    sfx.buy();
    this.toast(`${p.name} بنى ${['', 'بيت', 'عمارة', 'برج'][st.level]} في ${t.name} 🏗️`, 'good');
    return true;
  }

  /* ---------- cards ---------- */
  private async drawCard(idx: number, deck: 'chance' | 'stamp', depth: number) {
    const p = this.P(idx);
    const pool = CARDS.filter((c) => c.deck === deck);
    const card = pool[Math.floor(Math.random() * pool.length)];
    this.s.card = { card, id: this.uid++ };
    this.s.phase = 'card';
    sfx.card();
    this.emit();
    if (p.human) await new Promise<void>((res) => { this.res.card = res; });
    else await this.wait(2800);
    this.s.card = null;
    this.emit();
    await this.applyCard(idx, card, depth);
  }

  private async applyCard(idx: number, card: CardDef, depth: number) {
    const p = this.P(idx);
    const fx = card.fx;
    switch (fx.t) {
      case 'gain':
        this.gain(idx, fx.v); this.mood(idx, 'cheer');
        this.toast(`${p.name}: ${card.title} +${fmt(fx.v)}`, 'good');
        await this.wait(1100);
        break;
      case 'pay':
        this.mood(idx, 'sad'); this.charge(idx, fx.v);
        this.toast(`${p.name}: ${card.title} -${fmt(fx.v)}`, 'bad');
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
        this.s.players.forEach((o) => { if (o.idx !== idx && !o.bankrupt) this.transfer(o.idx, idx, fx.v); });
        this.mood(idx, 'cheer');
        this.toast(`${p.name} حصّل ${fmt(fx.v)} من كل لاعب 🎁`, 'good');
        await this.wait(1300);
        break;
      case 'payAll':
        this.s.players.forEach((o) => { if (o.idx !== idx && !o.bankrupt && !p.bankrupt) this.transfer(idx, o.idx, fx.v); });
        this.mood(idx, 'sad');
        this.toast(`${p.name} دفع ${fmt(fx.v)} لكل لاعب 🍰`, 'bad');
        await this.wait(1300);
        break;
      case 'skip':
        p.skip = 1; this.mood(idx, 'sad');
        this.toast(`${p.name} هيفوّت دوره الجاي 🚧`, 'warn');
        await this.wait(1100);
        break;
      case 'propTax': {
        const n = this.ownedTiles(idx).length;
        if (n) { this.charge(idx, n * fx.v); this.mood(idx, 'sad'); this.toast(`${p.name} دفع ضريبة عقارية ${fmt(n * fx.v)}`, 'bad'); }
        else this.toast(`${p.name} مالوش عقارات… نجا من الضريبة 😅`, 'good');
        await this.wait(1100);
        break;
      }
    }
  }

  /* ---------- auction ---------- */
  runAuction(tileIdx: number, trigger: number): Promise<void> {
    const t = TILES[tileIdx];
    const start = Math.max(50_000, roundTo(t.price * 0.5, 50_000));
    const players = this.s.players;
    const a: AuctionState = {
      tile: tileIdx, trigger, start, bid: start, bidder: null,
      withdrawn: players.map((p) => p.bankrupt), timeLeft: 15, maxTime: 15,
      status: 'live', message: '', bids: 0,
    };
    this.s.auction = a;
    this.s.popup = null;
    this.s.phase = 'auction';
    sfx.card();
    this.emit();
    const pers = players.map((p) => rnd(0.75, 1.3) * (p.human ? 1 : this.botAI(p.idx).auctionFactor));
    const nextAct = players.map(() => rnd(2.2, 4));
    return new Promise<void>((resolve) => {
      let lastSec = 99;
      const done = () => {
        if (this.res.result === undefined) return;
        this.res.result = undefined;
        this.s.auction = null;
        this.emit();
        resolve();
      };
      this.auctionTimer = setInterval(() => {
        if (!this.alive || a.status !== 'live') return;
        a.timeLeft = Math.max(0, a.timeLeft - 0.25);
        const sec = Math.ceil(a.timeLeft);
        if (sec !== lastSec && sec <= 5 && sec > 0) sfx.tick();
        lastSec = sec;
        players.forEach((p) => {
          if (p.human || a.withdrawn[p.idx] || a.bidder === p.idx) return;
          nextAct[p.idx] -= 0.25;
          if (nextAct[p.idx] > 0) return;
          nextAct[p.idx] = rnd(1.1, 3);
          const cap = Math.min(t.price * pers[p.idx], p.money - 300_000);
          const inc = roundTo(Math.max(100_000, t.price * rnd(0.02, 0.08)), 50_000);
          const nb = a.bidder === null ? a.start : a.bid + inc;
          if (nb <= cap) this.placeBid(p.idx, nb);
          else { a.withdrawn[p.idx] = true; this.toast(`${p.name} انسحب من المزاد`, 'info'); }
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
    const t = TILES[a.tile];
    if (a.bidder !== null) {
      const w = this.P(a.bidder);
      w.money -= a.bid;
      this.s.props[a.tile] = { owner: w.idx, level: 0, debt: null };
      a.status = 'sold';
      a.message = `${t.name} ل${w.name} — اتباعت بـ ${fmt(a.bid)} · الفلوس للبنك`;
      sfx.bang();
      this.pop(w.idx, -a.bid);
      this.burst(a.tile, w.color);
      this.mood(w.idx, 'win', 3200);
      this.s.players.forEach((o) => { if (o.idx !== w.idx && !o.bankrupt) this.mood(o.idx, 'sad', 2600); });
      this.toast(`${w.name} كسب مزاد ${t.name} بـ ${fmt(a.bid)} 🔨`, 'good');
      this.ensureSolvent(w.idx);
    } else {
      a.status = 'nosale';
      a.message = 'محدش زايد · العقار فضل مع البنك';
    }
  }

  skipAuctionResult() { this.res.result?.(); }

  placeBid(idx: number, amount: number): boolean {
    const a = this.s.auction;
    if (!a || a.status !== 'live' || a.withdrawn[idx]) return false;
    const p = this.P(idx);
    const min = a.bidder === null ? a.start : a.bid + 10_000;
    if (amount < min || amount > p.money) return false;
    a.bid = amount; a.bidder = idx; a.bids++;
    a.timeLeft = Math.max(a.timeLeft, 7);
    a.maxTime = Math.max(a.maxTime, 15);
    sfx.bid();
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
    if (this.s.phase === 'awaitRoll' && this.P(this.s.turn).human) { sfx.click(); this.res.roll?.(); }
  }
  chooseBuy(c: BuyChoice) {
    const pop = this.s.popup;
    if (!pop || pop.type !== 'buy' || !this.res.buy) return;
    const t = TILES[pop.tile];
    const p = this.human;
    if (c === 'cash' && p.money < t.price) { this.toast('رصيدك مش كفاية للشراء كاش', 'warn'); return; }
    if (c === 'install') {
      if (!this.settings.installments) return;
      if (p.money < this.installmentPlan(t).down) { this.toast('رصيدك مش كفاية للمقدّم', 'warn'); return; }
    }
    if (c === 'auction' && !this.settings.auctions) return;
    if (this.decisionTimer) clearTimeout(this.decisionTimer);
    this.s.popup = null;
    const r = this.res.buy; this.res.buy = undefined;
    this.emit();
    r(c);
  }
  chooseBuild(yes: boolean) {
    const r = this.res.build; if (!r) return;
    this.res.build = undefined;
    this.s.popup = null;
    this.emit();
    r(yes);
  }
  closeCard() { const r = this.res.card; if (r) { this.res.card = undefined; r(); } }
  buildNow(tile: number): boolean {
    const cur = this.P(this.s.turn);
    if (this.s.phase !== 'awaitRoll' || !cur.human) return false;
    return this.doBuild(cur.idx, tile);
  }
}
