/**
 * RemoteEngine — محرك الضيف في مباراة أونلاين (مضيف موثوق).
 * بيرث كل دوال القراءة من Engine (إيجارات، أصول، ملكية...) شغالة على اللقطة المستلمة،
 * وبيحوّل أكشنات الواجهة إلى رسائل تُبعت للمضيف بدل تنفيذها محليًا.
 */
import { Engine } from './engine';
import type { RemoteAction, Settings, State } from './engine';

export interface RemoteLink {
  /** مقعد اللاعب على هذا الجهاز */
  seat: number;
  /** إرسال أكشن للمضيف */
  push: (a: RemoteAction) => void;
}

export class RemoteEngine extends Engine {
  private link: RemoteLink;
  constructor(settings: Settings, link: RemoteLink) {
    super(settings);
    this.link = link;
  }
  /** الضيف ما بيشغّلش حلقة محرك محلية */
  start() { /* لا شيء — الحالة بتيجي من المضيف */ }
  stop() { /* بلا مؤقتات محلية */ }
  /** استبدال الحالة بلقطة المضيف */
  applySnapshot(snap: State) {
    // وقفة المضيف (إعدادات/خروج) ما تعلّقش الضيف: الضيف ملوش زر استئناف
    this.s = snap.paused ? { ...snap, paused: false } : snap; this.emit();
  }
  /** دوري أنا بس (مش أي بشري) */
  get isLocalTurn(): boolean {
    const cur = this.s.players[this.s.turn];
    return !!cur && !!cur.human && cur.idx === this.link.seat;
  }
  /** «أنا» على هذا الجهاز = مقعدي، مش أول بشري */
  get human() { return this.s.players[this.link.seat] ?? this.s.players[0]; }
  private send(a: RemoteAction) { this.link.push(a); }

  /* ---------- أكشنات تتحول لرسائل ---------- */
  roll() { this.send({ type: 'roll' }); }
  chooseBuy(c: import('./engine').BuyChoice) {
    if (c === 'cash') this.send({ type: 'buy' });
    else if (c === 'install') this.send({ type: 'install' });
    else if (c === 'auction') this.send({ type: 'chooseAuction' });
    else this.send({ type: 'declineBuy' });
  }
  chooseBuild(yes: boolean) { this.send(yes ? { type: 'build' } : { type: 'declineBuild' }); }
  chooseJail(c: import('./engine').JailChoice) {
    this.send(c === 'pay' ? { type: 'jailPay' } : c === 'card' ? { type: 'jailCard' } : { type: 'jailRoll' });
  }
  closeCard() { this.send({ type: 'closeCard' }); }
  respondTrade(accept: boolean) { this.send({ type: 'tradeRespond', accept }); }
  cancelTrade() { this.send({ type: 'tradeCancel' }); }
  pickTarget(target: number): boolean { this.send({ type: 'pickTarget', target }); return true; }
  pickTile(tile: number): boolean { this.send({ type: 'pickTile', tile }); return true; }
  playHeld(cardId: string): boolean { this.send({ type: 'playHeld', cardId }); return true; }
  placeBid(_idx: number, amount: number): boolean { this.send({ type: 'auctionBid', amount }); return true; }
  raiseBid(_delta: number, _idx?: number): boolean { this.send({ type: 'auctionBid' }); return true; }
  skipAuctionResult() { /* نتيجة المزاد عند المضيف */ }
  mortgage(tile: number): boolean { this.send({ type: 'manage', op: 'mortgage', tile }); return true; }
  unmortgage(tile: number): boolean { this.send({ type: 'manage', op: 'unmortgage', tile }); return true; }
  sellBuilding(tile: number): boolean { this.send({ type: 'manage', op: 'sellBuilding', tile }); return true; }
  takeLoan(_idx: number, amount: number): boolean { this.send({ type: 'manage', op: 'takeLoan', amount }); return true; }
  repayLoan(_idx?: number): boolean { this.send({ type: 'manage', op: 'repayLoan' }); return true; }
  payoffDebt(tile: number): boolean { this.send({ type: 'manage', op: 'payoffDebt', tile }); return true; }
}

/** أصوات الضيف من فروق اللقطات (بدل أحداث المحرك المباشرة) */
export function diffSfx(prev: State | null, next: State, sfx: { dice(): void; win(): void; click(): void }) {
  if (!prev) return;
  if (next.rollId !== prev.rollId) sfx.dice();
  if (next.phase === 'over' && prev.phase !== 'over') sfx.win();
}
