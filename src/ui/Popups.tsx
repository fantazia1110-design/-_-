import { isMine } from '../game/seat';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { Character, Dallal } from '../art/Characters';
import { OIcon, Glyph, type GlyphName } from '../art/OnlineIcons';
import { dallalForCountry } from '../game/prefs';
import { darkSurface, legibleOn } from '../game/palette';
import { CornerArt, Eagle, SpecialArt } from '../art/Landmarks';
import { Avatar, Button, Chip, Coin, Confetti, Currency, Dialog, Die, Stat, TimerBar, useStage } from './kit';
import { AutoFitText } from './AutoFit';
import { LegendFlames } from './FireCanvas';
export { LegendFlames };
import { CARD_CATS, GROUPS, LEGEND_COLORS, LOAN_INTEREST_PCT, RARITY_META, rarityOf, LEVEL_NAMES, RENT_MULT, buildCost, charOf, fmt, fmtNum, moneyFull } from '../game/data';
import { PlacePhoto } from './PlacePhoto';
import type { Engine } from '../game/engine';
import { readCardAloud, stopCardReading, hasArabicVoice } from '../game/cardVoice';
import { sfx } from '../game/sfx';
import { cardFaceUrl } from '../reel3d/face';
import { byId } from '../reel3d/cards';

/** أيقونة SVG وسط النص بدل الإيموجي (الإيموجي بيطلع مربع فاضي على بعض الأجهزة) */
const Gx = ({ n, s = 15 }: { n: GlyphName; s?: number }) => <Glyph name={n} size={s} className="inline-block align-[-0.15em]" />;

const splitMoney = (n: number) => {
  const [num, ...rest] = fmt(n).split(' ');
  return { num, unit: rest.join(' ') };
};

/* ============================ DICE ============================ */
export function DiceOverlay({ engine }: { engine: Engine }) {
  const { w, h } = useStage();
  const s = engine.s;
  const p = s.players[s.turn];
  const pc = charOf(p.id);
  const [a, b] = s.dice ?? [1, 1];
  const size = Math.round(Math.min(124, h * 0.27, w * 0.15));
  return (
    <div
      className="a-fade absolute inset-0 z-[35] overflow-hidden"
      style={{ background: `radial-gradient(ellipse at 50% 65%, ${pc.color} 0%, ${pc.dark} 38%, color-mix(in srgb, ${pc.dark} 30%, var(--c-black)) 75%, var(--k-0c0520) 110%)`, ['--sw' as string]: `${w}px`, ['--sh' as string]: `${h}px` } as CSSProperties}
    >
      <div className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--g-white-12)] px-4 py-1.5 ring-1 ring-white/25" dir="rtl">
        <Avatar id={p.id} color={p.color} size={38} ring={p.color} />
        <div className="leading-tight">
          <div className="text-lg font-black">{p.name}</div>
          <div className="text-xs font-bold text-[var(--c-gold-soft)]">سيولة {fmt(p.money)}</div>
        </div>
      </div>
      <div className="absolute left-1/2 top-[22%] -translate-x-1/2 rounded-full bg-black/35 px-5 py-1.5 text-lg font-black a-pop" dir="rtl">{isMine(engine, p) ? 'دورك!' : `${p.name} بيرمي النرد…`}</div>

      <div className="absolute inset-0 flex items-center justify-center" style={{ gap: size * 0.5 }}>
        {[a, b].map((v, i) => (
          <div key={i} className="relative" style={{ animation: `${i ? 'throw-b' : 'throw-a'} 1.6s cubic-bezier(.25,.75,.35,1) both` }}>
            <div style={{ transform: `rotate(${i ? 14 : -10}deg)` }}>
              <Die value={v} rollKey={s.rollId} size={size} />
            </div>
            <span className="absolute left-1/2 rounded-full bg-black" style={{ width: size * 0.9, height: size * 0.18, top: size * 1.05, translate: '-50% 0', filter: 'blur(6px)', animation: 'dice-shadow 1.6s ease-out both' }} />
          </div>
        ))}
      </div>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-black/40 px-3 py-2 ring-1 ring-white/15" style={{ animation: 'slide-up .4s 1.55s both' }} dir="ltr">
        <span className="px-1 text-xl font-black text-[var(--c-gold-soft)]">{a + b} =</span>
        {[a, b].map((v, i) => <span key={i} className="grid h-11 w-11 place-items-center rounded-xl bg-white text-2xl font-black text-[var(--c-ink)] shadow-[0_3px_0_var(--k-b9aee0)]">{v}</span>)}
        {a === b && <span className="rounded-full bg-[var(--c-gold2)] px-3 py-1 text-sm font-black text-[var(--c-brown)]">دبل!</span>}
      </div>
    </div>
  );
}

/* ============================ BUY ============================ */
/* شاشة شراء العقار — إصلاحات حسام (57264401 + 57265526):
   · حواف الكارت وزرار الإغلاق بلون المحافظة نفسه (مش بنفسجي ثابت)
   · سعر واحد كبير واضح، والرصيد بعد الشراء أصغر وبعنوان صريح
   · جدول الإيجارات: عنوان كل عمود (المستوى) فوق القيمة، متوسّط
   · الأزرار مثبّتة تحت ومفيش قص — والمحتوى اللي في النص بيتسكرول جوّه الكارت
   · على الموبايل الطولي الكارت بيلفّ ويقف طولي (مش بالعرض)
   · «بالتقسيط» و«سيبها للمزاد» الاتنين أصفر */
/* اللعبة كلها عرضي من جوه (المسرح 844x390 بيتلف على الموبايل الطولي): النوافذ دايمًا بتصميم عرضي
   وبتلف مع المسرح زي اللوحة. كان في تصميم طولي مستقل (v41) بيتعرض واقف عكس اللوحة، اتلغى بقرار حسام. */
function usePortrait() {
  return false;
}

/** غلاف للموبايل الطولي: كارت طولي بيتلف 90° جوه المسرح المدوّر فيبان مستقيم على الموبايل */
function PortraitDialog({ children, maxH = 600, fit = true }: { children: ReactNode; maxH?: number; fit?: boolean }) {
  const { w, h } = useStage();
  const cw = Math.min(392, h - 6);
  const ch = Math.min(maxH, w - 6);
  const [on, setOn] = useState(false);
  useEffect(() => { const r = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(r); }, []);
  return (
    <div className={`${on ? 'a-fade ' : ''}absolute inset-0`} style={{ zIndex: 40, background: 'rgba(14,5,38,.86)', opacity: on ? 1 : 0 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: cw, ...(fit ? { maxHeight: ch } : { height: ch }), transform: 'translate(-50%,-50%) rotate(-90deg)' }}>
        <div className={`${on ? 'a-pop ' : ''}${fit ? '' : 'h-full '}w-full`} style={fit ? { maxHeight: ch, display: 'flex', flexDirection: 'column' } : undefined}>{children}</div>
      </div>
    </div>
  );
}

export function BuyDialog({ engine }: { engine: Engine }) {
  const s = engine.s;
  const pop = s.popup as { type: 'buy'; tile: number; deadline: number };
  const t = engine.board[pop.tile];
  const g = GROUPS[t.group!];
  const me = engine.human;
  const plan = engine.installmentPlan(t);
  const portrait = usePortrait();
  const [left, setLeft] = useState(() => Math.max(0, (pop.deadline - Date.now()) / 1000));
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, (pop.deadline - Date.now()) / 1000)), 250);
    return () => clearInterval(id);
  }, [pop.deadline]);
  const after = me.money - t.price;
  const pr = splitMoney(t.price);
  const canCash = me.money >= t.price;
  const canInst = engine.settings.installments && me.money >= plan.down;
  const close = () => engine.chooseBuy('close');

  /* سعر واحد كبير + الرصيد الباقي أصغر وبعنوان صريح */
  const priceBlock = (
    <div className="rounded-2xl border-2 border-dashed bg-white px-3 py-1.5" style={{ borderColor: g.color }}>
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[11px] font-black" style={{ color: g.dark }}>سعر العقار</span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[40px] font-extrabold leading-none">{pr.num}</span>
            <span className="text-[17px] font-black">{pr.unit}</span>
          </div>
        </div>
        <div className="text-right leading-tight">
          <div className="text-[10.5px] font-bold" style={{ color: g.dark }}>هيفضل معاك بعد الشراء</div>
          <div className="text-[13px] font-black" style={{ color: after >= 0 ? 'var(--c-green)' : 'var(--c-red)' }}>
            {after >= 0 ? fmt(after) : 'مش كفاية'}
          </div>
        </div>
      </div>
    </div>
  );

  /* جدول الإيجارات: اسم المستوى فوق، السعر تحته، وكل عمود عنوانه متوسّط */
  const rentTable = (
    <div className="rounded-2xl border-2 bg-white px-2 py-1.5" style={{ borderColor: `${g.color}55` }}>
      <div className="mb-1 px-1 text-[12px] font-black" style={{ color: g.dark }}><Gx n="coin" /> هتقبض إيجار من كل لاعب يقف هنا</div>
      <div className="grid grid-cols-6 gap-1">
        {LEVEL_NAMES.map((n) => (
          <div key={n} className="rounded-t-lg py-0.5 text-center text-[10.5px] font-black leading-tight text-white" style={{ background: g.dark }}>{n}</div>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {LEVEL_NAMES.map((n, i) => (
          <div key={n} title={`إيجار مستوى ${n}: ${moneyFull(engine.rentAt(t.i, i))}`} className="rounded-b-lg px-0.5 py-1 text-center text-[11.5px] font-black leading-tight text-white" style={{ background: g.color, boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.25)' }}>{fmt(engine.rentAt(t.i, i))}</div>
        ))}
      </div>
      <div className="mt-1 px-1 text-[11px] font-bold leading-snug" style={{ color: g.dark }}>الإيجار الأساسي (أرض) {fmt(t.rent)} · ×2 لو جمعت كل المجموعة · بناء {fmt(buildCost(t))} للمستوى</div>
    </div>
  );

  const installLine = engine.settings.installments && (
    <div className="rounded-xl border px-3 py-1.5 text-[12.5px] font-extrabold leading-snug" style={{ borderColor: g.color, background: `${g.color}22`, color: g.dark }}>
      أو بالتقسيط: مقدّم {fmt(plan.down)} + {plan.count} أقساط × {fmt(plan.amount)} مع كل لفة
    </div>
  );

  const buttons = (
    <>
      <Button variant="primary" size="md" disabled={!canCash} onClick={() => engine.chooseBuy('cash')} className="w-full !py-2 !text-[19px]"><span className="inline-flex items-center justify-center gap-2"><OIcon name="cash" size={24} />اشتري كاش</span></Button>
      <div className="flex gap-2">
        {engine.settings.installments && <Button variant="gold" disabled={!canInst} onClick={() => engine.chooseBuy('install')} className="flex-1 !py-2">بالتقسيط</Button>}
        {engine.settings.auctions
          ? <Button variant="gold" onClick={() => engine.chooseBuy('auction')} className="flex-1 !py-2"><span className="inline-flex items-center justify-center gap-1.5"><OIcon name="hammer" size={20} />سيبها للمزاد</span></Button>
          : <Button variant="gold" onClick={close} className="flex-1 !py-2">مش دلوقتي</Button>}
      </div>
    </>
  );

  const closeBtn = (
    <button onClick={close} aria-label="إغلاق"
      className="btn-3d absolute left-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full text-[17px] font-black text-white"
      style={{ background: g.color, boxShadow: `0 3px 0 ${g.dark}` }}>✕</button>
  );

  const card = portrait ? (
    <div dir="rtl" className="relative flex max-h-full w-full flex-col overflow-hidden rounded-[26px] border-[5px] bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]" style={{ borderColor: g.color, maxHeight: 'inherit' }}>
      {closeBtn}
      <div className="flex shrink-0 items-center gap-2.5 px-3 pb-1.5 pt-2" style={{ background: `linear-gradient(180deg, ${g.color}66 0%, var(--c-cream) 100%)` }}>
        <PlacePhoto countryId={engine.country.id} tile={t.i} animate boxRatio={1} zoom={0.96} variant="mid" className="h-[74px] w-[74px] shrink-0 drop-shadow" />
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          <Chip color={g.dark}>{t.tag}</Chip>
          <h2 className="font-display text-[26px] font-extrabold leading-none">{t.name}</h2>
          <p className="text-[11px] font-bold" style={{ color: g.dark }}>وقفت عليها وهي فاضية… تشتريها؟</p>
        </div>
      </div>
      <div className="scroll-y flex min-h-0 flex-col gap-2 overflow-y-auto px-3 pb-1.5">
        {priceBlock}
        {rentTable}
        {installLine}
        <TimerBar left={left} max={45} />
      </div>
      <div className="flex shrink-0 flex-col gap-2 px-3 pb-3 pt-1.5">{buttons}</div>
    </div>
  ) : (
    <Dialog dw={780} dh={440}>
      <div dir="rtl" className="relative h-full w-full overflow-hidden rounded-[32px] border-[5px] bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]" style={{ borderColor: g.color }}>
        {closeBtn}
        <div className="flex h-full">
          <div className="relative flex w-[270px] shrink-0 flex-col items-center justify-center gap-1.5 px-4" style={{ background: `linear-gradient(180deg, ${g.color}66 0%, var(--c-cream) 95%)` }}>
            <PlacePhoto countryId={engine.country.id} tile={t.i} animate boxRatio={1} zoom={0.96} variant="mid" className="h-[190px] w-[190px] drop-shadow-lg" />
            <Chip color={g.dark}>{t.tag}</Chip>
            <h2 className="font-display text-[38px] font-extrabold leading-none">{t.name}</h2>
            <p className="text-center text-[13px] font-bold" style={{ color: g.dark }}>وقفت عليها وهي فاضية… تشتريها؟</p>
          </div>
          <div className="flex min-w-0 flex-1 flex-col py-2 pl-4 pr-4">
            <div className="scroll-y flex min-h-0 flex-1 flex-col justify-center gap-2 overflow-y-auto pb-1 pt-9">
              {priceBlock}
              {rentTable}
              {installLine}
              <TimerBar left={left} max={45} />
            </div>
            <div className="flex shrink-0 flex-col gap-2 pt-1">{buttons}</div>
          </div>
        </div>
      </div>
    </Dialog>
  );

  return portrait ? <PortraitDialog fit>{card}</PortraitDialog> : card;
}

/* ============================ BUILD ============================ */
export function BuildDialog({ engine }: { engine: Engine }) {
  const s = engine.s;
  const pop = s.popup as { type: 'build'; tile: number };
  const t = engine.board[pop.tile];
  const st = s.props[t.i];
  const cost = buildCost(t);
  const g = GROUPS[t.group!];
  const nextRent = engine.rentAt(t.i, st.level + 1);
  const portrait = usePortrait();

  const head = (
    <div
      className={portrait ? 'flex shrink-0 items-center gap-2.5 px-3 pb-1.5 pt-2' : 'flex w-[230px] shrink-0 flex-col items-center justify-center gap-1'}
      style={{ background: `linear-gradient(180deg, ${g.color}66, var(--c-cream))` }}
    >
      <PlacePhoto countryId={engine.country.id} tile={t.i} animate boxRatio={1} zoom={0.96} variant="mid" className={portrait ? 'h-[74px] w-[74px] shrink-0' : 'h-[160px] w-[160px]'} />
      <div className={portrait ? 'flex min-w-0 flex-col items-start gap-0.5' : 'contents'}>
        <h2 className={`font-display font-extrabold leading-none ${portrait ? 'text-[26px]' : 'text-[32px]'}`}>{t.name}</h2>
        <Chip color={g.dark}>{LEVEL_NAMES[st.level]}</Chip>
      </div>
    </div>
  );

  const body = (
    <div className={portrait ? 'flex min-h-0 flex-1 flex-col justify-center gap-2 px-3 pb-1' : 'flex flex-col gap-2.5'}>
      <h3 className={`font-black ${portrait ? 'text-[21px]' : 'text-[24px]'}`}>وصلت لعقارك!</h3>
      <p className="text-[13.5px] font-bold leading-snug text-[var(--c-violet)]">تبني <b className="text-[var(--c-ink)]">{LEVEL_NAMES[st.level + 1]}</b> وتزوّد الإيجار.</p>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="تكلفة البناء" value={fmt(cost)} tone="warn" />
        <Stat label="الإيجار الجديد" value={fmt(nextRent)} tone="good" />
      </div>
    </div>
  );

  const buttons = (
    <div className={portrait ? 'flex shrink-0 flex-col gap-2 px-3 pb-3 pt-1.5' : 'flex flex-col gap-2'}>
      <Button variant="green" size="md" onClick={() => engine.chooseBuild(true)} className="w-full !py-2 !text-[19px]">ابنِ دلوقتي</Button>
      <Button variant="gold" onClick={() => engine.chooseBuild(false)} className="w-full !py-2">مش دلوقتي</Button>
    </div>
  );

  const card = (
    <div dir="rtl"
      className={`relative flex h-full w-full overflow-hidden bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)] ${portrait ? 'flex-col rounded-[26px] border-[5px]' : 'rounded-[32px] border-[5px] border-[var(--c-violet2)]'}`}
      style={portrait ? { borderColor: g.color } : undefined}>
      {head}
      {body}
      {portrait ? buttons : <div className="flex flex-1 flex-col justify-center gap-2.5 p-5">{body}{buttons}</div>}
    </div>
  );

  if (!portrait) {
    return <Dialog dw={600} dh={340}><div dir="rtl" className="relative flex h-full w-full overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">{head}<div className="flex flex-1 flex-col justify-center gap-3 p-5">{body}{buttons}</div></div></Dialog>;
  }
  return <PortraitDialog maxH={470}>{card}</PortraitDialog>;
}

/* ============================ JAIL ============================ */
export function JailDialog({ engine, onManage }: { engine: Engine; onManage: () => void }) {
  const pop = engine.s.popup as { type: 'jail'; tries: number; fee: number; canPay: boolean; hasCard: boolean };
  const p = engine.human;
  const left = 3 - pop.tries;
  return (
    <Dialog dw={600} dh={360} z={42}>
      <div dir="rtl" className="relative flex h-full w-full overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">
        <button onClick={onManage} aria-label="إغلاق وفتح اللوحة" title="افتح اللوحة" className="btn-3d absolute left-3 top-3 z-20 grid h-10 w-10 place-items-center rounded-full bg-[var(--c-violet2)] text-xl font-black text-white shadow-[0_3px_0_var(--th-deep)]">✕</button>
        <div className="flex w-[210px] flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#d6334a55] to-[var(--c-cream)] p-3">
          <div className="h-[150px] w-[150px] overflow-hidden rounded-3xl border-4 border-white shadow-lg"><CornerArt kind="jail" className="h-full w-full" /></div>
          <h2 className="font-display text-[28px] font-extrabold leading-none">السجن</h2>
          <span className="rounded-full bg-[var(--g-light-80)] px-2 py-0.5 text-[12px] font-black text-[var(--c-red)]">محاولات باقية: {left} من 3</span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2 p-4">
          <h3 className="text-[22px] font-black">{p.name} محبوس، اختار تخرج إزاي</h3>
          <Button variant="gold" onClick={() => engine.chooseJail('pay')} disabled={!pop.canPay} className="w-full !py-2"><Gx n="cash" /> ادفع {fmt(pop.fee)} وكمّل دورك</Button>
          <Button variant="green" onClick={() => engine.chooseJail('card')} disabled={!pop.hasCard} className="w-full !py-2"><Gx n="lock" /> استعمل كارت خروج {pop.hasCard ? `(معاك ${p.jailFree})` : '(معكش)'}</Button>
          <Button variant="gold" onClick={() => engine.chooseJail('roll')} className="w-full !py-2"><Gx n="dice" /> ارمي النرد (دبل = تخرج){left === 1 ? ' · آخر محاولة، لو فشلت هتدفع غصب' : ''}</Button>
          <button onClick={onManage} className="text-[12.5px] font-black text-[var(--c-violet)] underline"><Gx n="build" /> عايز أبني أو أرهن الأول؟ (افتح اللوحة)</button>
        </div>
      </div>
    </Dialog>
  );
}

/* ============================ AUCTION ============================ */
export function AuctionDialog({ engine }: { engine: Engine }) {
  const s = engine.s;
  const a = s.auction!;
  const t = engine.board[a.tile];
  /* مسرح قصير (موبايل مدوّر): عناصر المزاد الأربعة (أزرار الزيادة وبطاقات اللاعبين) 2×2
     بدل صف واحد طويل — في عرض التليفون كانت بتظهر متفرقة/تحت بعض */
  const short = useStage().h < 500;
  const humans = engine.humans;
  // في اللعب المحلي أكتر من لاعب بشري بيزايدوا من نفس الشاشة — بنختار مين بيزايد الآن
  const [who, setWho] = useState(() => engine.human.idx);
  const activeSeat = s.players[who];
  const me = engine.mode !== 'online' && activeSeat && activeSeat.human ? activeSeat : engine.human;
  const [input, setInput] = useState('');
  const sold = a.status === 'sold';
  const over = a.status !== 'live';
  const bidder = a.bidder !== null ? s.players[a.bidder] : null;
  const trigger = s.players[a.trigger];
  const cur = a.bidder === null ? a.start : a.bid;
  const canBid = !over && !a.withdrawn[me.idx] && a.bidder !== me.idx;
  const typed = parseInt(input.replace(/[^0-9]/g, ''), 10) || 0;
  const minNext = a.bidder === null ? a.start : a.bid + 10_000;
  useEffect(() => { setInput(String(cur + 100_000)); }, [cur]);
  const bumps: [number, string][] = [[100_000, '+100 ألف'], [500_000, '+500 ألف'], [1_000_000, '+1 مليون'], [5_000_000, '+5 مليون']];
  const pr = splitMoney(t.price);
  const bd = bidder ? charOf(bidder.id) : null;
  return (
    <Dialog dw={800} dh={450} z={45}>
      {sold && <Confetti count={60} />}
      <div className="relative h-full w-full" dir="rtl">
        <div className="absolute inset-0 overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">
          <div className="flex h-[58px] items-center gap-3 pl-24 pr-4 text-white" style={{ background: 'var(--th-head-grad)' }}>
            <span className="flex items-center gap-1.5 rounded-full bg-[var(--c-gold2)] px-4 py-1 text-[18px] font-black text-[var(--c-dark2)] shadow-[0_3px_0_var(--k-b27400)]"><span className="inline-flex items-center gap-1.5"><OIcon name="hammer" size={22} />مزاد</span></span>
            <span className="min-w-0 truncate leading-[1.5] text-[15px] font-extrabold">
              {over ? (sold ? 'المزاد خلص!' : 'المزاد خلص من غير مزايدين') : a.bids === 0 ? `${trigger.name} رفضها · اللي يزوّد أكتر ياخدها` : `آخر مزايدة من ${bidder?.name} · زوّد وخدها!`}
            </span>
          </div>
          <div className={`scroll-y flex h-full min-h-0 flex-col gap-1.5 overflow-y-auto pb-3 ${short ? 'pl-[128px]' : 'pl-[160px]'} pr-4`}>
            <div className="flex items-center gap-3">
              <PlacePhoto countryId={engine.country.id} tile={t.i} animate boxRatio={1} zoom={0.96} variant="mid" className="-mt-1 h-[92px] w-[92px] shrink-0 drop-shadow-lg" />
              <div className="min-w-0 flex-1 leading-tight">
                <h2 className="font-display text-[34px] font-extrabold">{t.name}</h2>
                <div className="flex flex-wrap items-center gap-2 text-[14px] font-extrabold">
                  <span>سعرها {pr.num} {pr.unit}</span>
                  <span className="rounded-lg bg-[var(--c-green)] px-2 py-0.5 text-[12px] text-white">المزاد بدأ من {fmt(a.start)}</span>
                </div>
              </div>
            </div>

            {over ? (
              <div className="relative flex h-[84px] items-center gap-3 rounded-2xl px-4 text-white shadow-[0_5px_0_rgba(0,0,0,.25)]" style={{ background: sold ? 'linear-gradient(180deg,var(--k-1f9a46),var(--k-157a36))' : 'linear-gradient(180deg,var(--k-9b8fd6),var(--k-6a5cb0))' }}>
                {sold && bidder ? <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-white"><Avatar id={bidder.id} color={bidder.color} size={50} /></span> : <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-white"><Glyph name="users" size={34} className="text-[var(--k-6b5fa0)]" /></span>}
                <div className="leading-tight">
                  <div className="text-[26px] font-black">{sold && bidder ? `${t.name} ل${bidder.name}` : 'محدش اشترى'}</div>
                  <div className="text-[14px] font-extrabold opacity-90">{sold ? `اتباعت بـ ${fmt(a.bid)} · الفلوس للبنك` : 'العقار فضل مع البنك'}</div>
                </div>
              </div>
            ) : (
              <div className="flex h-[84px] items-center justify-between rounded-2xl border-2 border-dashed border-[var(--c-violet)] bg-white px-4">
                <div className="leading-tight">
                  <div className="text-[13px] font-bold text-[var(--c-violet)]">{bidder ? 'أعلى مزايدة' : 'سعر الافتتاح'}</div>
                  <div className="flex items-baseline gap-1.5"><span key={cur} className="a-pop inline-block font-display text-[40px] font-extrabold leading-none">{splitMoney(cur).num}</span><span className="text-[18px] font-black">{splitMoney(cur).unit}</span></div>
                </div>
                {bidder && bd ? (
                  <div key={bidder.idx + '-' + a.bids} className="a-pop flex items-center gap-2">
                    <div className="text-right leading-tight"><div className="text-[12px] font-bold text-[var(--c-violet)]">صاحب العرض</div><div className="text-[20px] font-black" style={{ color: bd.dark }}>{bidder.name}</div></div>
                    <Avatar id={bidder.id} color={bidder.color} size={52} mood="cheer" still={false} />
                  </div>
                ) : <span className="a-float-sm grid place-items-center text-[var(--c-ink)]"><Glyph name="hammer" size={34} /></span>}
              </div>
            )}

            {!over && <TimerBar left={a.timeLeft} max={a.maxTime} />}

            {!over ? (
              <>
                {humans.length > 1 && engine.mode !== 'online' && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-[var(--k-efe6ff)] px-2 py-1">
                    <span className="text-[11.5px] font-black text-[var(--c-violet)]">بيزايد دلوقتي:</span>
                    {humans.map((h) => (
                      <button
                        key={h.idx} onClick={() => setWho(h.idx)}
                        className={`btn-3d flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11.5px] font-black ${h.idx === me.idx ? 'bg-[var(--th)] text-white' : 'bg-white text-[var(--c-ink)] ring-1 ring-[var(--k-d9cff2)]'}`}
                      >
                        <Avatar id={h.id} color={h.color} size={18} />{h.label ?? h.name}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-4 gap-1.5">
                  {bumps.map(([d, label]) => (
                    <Button key={d} variant="primary" size="sm" disabled={!canBid || me.money < cur + d} onClick={() => engine.raiseBid(d, me.idx)} className="!px-1 !py-1.5 !text-[14px]">{label}</Button>
                  ))}
                </div>
                <div className="flex items-stretch gap-1.5">
                  <Button variant="green" disabled={!canBid || typed < minNext || typed > me.money} onClick={() => engine.placeBid(me.idx, typed)} className="!px-5 !py-1.5 !text-[18px]">زوّد</Button>
                  <input
                    dir="ltr" inputMode="numeric" value={input ? fmtNum(typed) : ''} onChange={(e) => setInput(e.target.value)} disabled={!canBid}
                    className="min-w-0 flex-1 rounded-xl border-2 border-[var(--k-d9cff2)] bg-white px-3 text-center text-[18px] font-black text-[var(--c-ink)] outline-none focus:border-[var(--c-violet2)] disabled:opacity-50"
                  />
                  <Button variant="red" disabled={a.withdrawn[me.idx] || a.bidder === me.idx} onClick={() => engine.withdraw(me.idx)} className="!px-3 !py-1.5 !text-[14px]">{a.withdrawn[me.idx] ? 'انسحبت' : 'انسحب'}</Button>
                </div>
              </>
            ) : (
              <Button variant="gold" size="md" onClick={() => engine.skipAuctionResult()} className="w-full !py-2.5 !text-xl">متابعة ◀</Button>
            )}

            {/* الأربع شخصيات في صف واحد بجوار بعض حتى على الموبايل — نسخة مدمجة (أفاتار + اسم مختصر) على المسارح القصيرة */}
            <div className="grid grid-cols-4 gap-1.5">
              {s.players.map((p) => {
                const top = a.bidder === p.idx;
                const out = a.withdrawn[p.idx];
                return (
                  <div key={p.idx} className={`flex items-center gap-1.5 rounded-xl px-1.5 py-1 transition ${top ? 'bg-[var(--k-fff0b0)] ring-2 ring-[var(--c-gold-deep2)]' : 'bg-white ring-1 ring-[var(--c-lav)]'} ${out ? 'opacity-45 grayscale' : ''}`}>
                    <Avatar id={p.id} color={p.color} size={short ? 22 : 30} />
                    <div className="min-w-0 leading-tight">
                      <AutoFitText text={`${p.name}${p.idx === engine.human.idx ? (p.label && p.label !== 'أنت' ? ` (${p.label})` : ' (أنت)') : ''}`} max={short ? 11 : 13} min={8.5} className="font-black" />
                      {!short && <div className="truncate text-[11px] font-bold text-[var(--c-violet)]">{top ? `أعلى مزايدة` : out ? 'انسحب' : 'بيزايد'}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {sold && (
            <div className="pointer-events-none absolute bottom-10 right-16 z-30 rounded-xl border-[5px] border-[var(--c-red)] bg-[var(--g-light-70)] px-5 py-1 font-display text-[44px] font-extrabold text-[var(--c-red)]" style={{ animation: 'stamp-in .6s .1s both', boxShadow: '0 0 0 3px var(--c-white) inset' }}>اتباعت!</div>
          )}
        </div>
        <div className="pointer-events-none absolute -left-3 bottom-0 z-20">
          <Dallal bang={sold || a.bids > 0} size={short ? 132 : 168} variant={dallalForCountry(engine.settings.countryId)} />
        </div>
      </div>
    </Dialog>
  );
}

/* ============================ CARD ============================ */


/** هالة نار حية حوالين الكارت: حزام لهب مشوّه بضوضاء + ألسنة بتتموّج + جمرات طايرة */
/** كارت تفاعلي: ميلان مع الماوس/اللمس + لمعة بتعدي + وهج نار بيشتعل فوق الميدالية */
/* ميلان تفاعلي للكروت العادية: الكارت يميل مع اللمس/السحب + وشوشة خفيفة */
function TiltBox({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState('perspective(900px)');
  const lastTick = useRef(0);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTf(`perspective(900px) rotateY(${(px * 14).toFixed(2)}deg) rotateX(${(-py * 14).toFixed(2)}deg)`);
    const now = performance.now();
    if (now - lastTick.current > 280) { lastTick.current = now; sfx.swipe(); }
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={() => setTf('perspective(900px)')} className={className} style={{ transform: tf, transition: 'transform .25s ease-out', transformStyle: 'preserve-3d' }}>
      {children}
    </div>
  );
}

function TiltCard({ children, lgc, txt, rarity }: { children: ReactNode; lgc: string; txt?: string; rarity?: import('../game/data').Rarity }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState('perspective(900px)');
  const rm = rarity ? RARITY_META[rarity] : null;
  const move = (e: PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTf(`perspective(900px) rotateY(${(px * 10).toFixed(2)}deg) rotateX(${(-py * 10).toFixed(2)}deg)`);
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={() => setTf('perspective(900px)')} className="relative" style={{ transform: tf, transition: 'transform .3s ease-out', transformStyle: 'preserve-3d' }}>
      {children}
      {rm && (
        <>
          {/* اسم الندرة فوق كلمة «أسطوري» المطبوعة في وش الكارت */}
          <div className="pointer-events-none absolute left-1/2 z-[9] grid -translate-x-1/2 place-items-center rounded-full text-[11px] font-black text-white" style={{ top: '5%', height: '5.6%', width: '40%', background: `linear-gradient(180deg, var(--k-14102a), var(--k-0b0818))`, boxShadow: `0 0 0 1.5px ${rm.color}, 0 0 8px ${rm.color}88`, color: rm.color }}>{rm.name}</div>
        </>
      )}
      <LegendFlames color={lgc} hueDeg={rm ? rm.hue - 35 : 0} />
      {/* وهج النار بيشتعل ورا الميدالية */}
      <div className="pointer-events-none absolute left-1/2 top-[31%] h-[44%] w-[74%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(ellipse at 50% 62%, ${lgc}66, ${lgc}50 46%, transparent 72%)`, mixBlendMode: 'screen', animation: 'flame-pulse 1.6s ease-in-out infinite' }} />
      {/* تلوين موحّد: الكارت كله (أرت + نار) بلون الندرة */}
      {rm && (
        <div className="pointer-events-none absolute inset-0 rounded-[15px]" style={{ background: rm.color, mixBlendMode: 'hue' }} />
      )}
      {/* لمعة قطرية بتعدي كل شوية */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[15px]">
        <div style={{ position: 'absolute', inset: '-40%', background: 'linear-gradient(105deg, transparent 42%, rgba(255,255,255,.30) 50%, transparent 58%)', animation: 'shine 3.8s ease-in-out infinite' }} />
      </div>
    </div>
  );
}

function FireAura() {
  const ringMask: any = { WebkitMask: 'linear-gradient(var(--c-black) 0 0) content-box, linear-gradient(var(--c-black) 0 0)', WebkitMaskComposite: 'xor', mask: 'linear-gradient(var(--c-black) 0 0) content-box, linear-gradient(var(--c-black) 0 0)', maskComposite: 'exclude' };
  const licks = Array.from({ length: 12 }, (_, i) => {
    const th = (i / 12) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + 49 * Math.cos(th), y: 50 + 51 * Math.sin(th) * 1.28, d: i * 0.11 };
  });
  const embers = Array.from({ length: 9 }, (_, i) => ({ x: 8 + i * 10.5, d: i * 0.42, dx: `${(i % 2 ? -1 : 1) * (10 + (i * 13) % 26)}px` }));
  return (
    <div className="pointer-events-none absolute -inset-[22px]" style={{ zIndex: -1, animation: 'flame-in .5s .6s ease-out both' }}>
      {/* وهج ناري واسع مشوّه */}
      <div className="absolute inset-0 rounded-[34px] p-6" style={{ ...ringMask, background: 'radial-gradient(ellipse at 50% 100%, var(--k-ff2d00), var(--k-ff8a00) 45%, var(--k-ffc93e) 78%, var(--k-fff3b0))', filter: 'blur(11px)', opacity: .92, animation: 'flame-pulse 1.7s ease-in-out infinite' }} />
      {/* قلب اللهب الساخن */}
      <div className="absolute inset-[11px] rounded-[26px] p-2.5" style={{ ...ringMask, background: 'linear-gradient(0deg,var(--k-ff4d00),var(--k-ffa200) 45%,var(--k-ffe23e) 80%,var(--k-fffbd0))', filter: 'blur(4px)', animation: 'flame-pulse 1.1s ease-in-out infinite' }} />
      {/* ألسنة لهب بتتموّج على المحيط */}
      {licks.map((l, i) => (
        <span key={i} className="absolute h-[34px] w-[20px] rounded-full" style={{ left: `${l.x}%`, top: `${l.y}%`, transform: 'translate(-50%,-50%) scaleY(1.7)', background: 'radial-gradient(ellipse at 50% 80%, var(--k-fff6c9) 0%, var(--k-ffd23e) 35%, var(--k-ff7a00) 65%, transparent 75%)', filter: 'blur(4px)', mixBlendMode: 'screen', animation: `flame-flick2 ${0.8 + (i % 4) * 0.18}s ${l.d}s ease-in-out infinite` }} />
      ))}
      {/* جمرات طايرة */}
      {embers.map((e, i) => (
        <span key={`e${i}`} className="absolute bottom-[6%] h-[5px] w-[5px] rounded-full" style={{ left: `${e.x}%`, background: 'var(--k-ffd23e)', boxShadow: '0 0 6px 2px var(--k-ff8a00)', ['--dx' as any]: e.dx, animation: `ember-rise 2.4s ${e.d}s linear infinite` }} />
      ))}
    </div>
  );
}

function SpecNote({ name, heard }: { name: string; heard: boolean }) {
  return (
    <div dir="rtl" className="rounded-2xl bg-[var(--g-white-12)] px-4 py-2 text-center text-[15px] font-black text-white/90 ring-1 ring-white/25">
      {heard ? `${name} بيكمل دوره…` : `${name} سحب كارت — بيتقرا للكل`}
    </div>
  );
}

export function CardDialog({ engine, spectator = false }: { engine: Engine; spectator?: boolean }) {
  const s = engine.s;
  const { card } = s.card!;
  const p = s.players[s.turn];
  const legend = card.deck === 'legend';
  const chance = card.deck === 'chance';
  /* وش الكارت نفسه بتاع التصميم ثلاثي الأبعاد، مرسوم بدقة عالية — التصميم القديم المسطح اتحذف نهائيًا */
  /* كارت المحكمة (stamp) بيترسم بنفس رسّام الأسطوري بس بندرة «ياقوت» حمرا */
  const court = card.deck === 'stamp';
  const baseDef = byId(card.id, card.deck) ?? { id: card.id, deck: card.deck, icon: card.icon, title: card.title, text: card.text, val: '', r: 'gold' };
  const faceSrc = cardFaceUrl(court ? { ...baseDef, r: 'ruby' } : baseDef, 2, legend ? RARITY_META[rarityOf(card.id)].color : court ? '#C41E3A' : null);
  const lgc = legend ? RARITY_META[rarityOf(card.id)].color : null;
  const cat = !legend ? CARD_CATS[(card as import('../game/data').CardDef).cat] : null;
  /* القراءة الصوتية الإجبارية: الكارت يتقرا كاملًا بصوت قبل ما الزر يتفعّل */
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    setHeard(false);
    let live = true;
    let readDone = false;
    const maybeHeard = () => { if (live && readDone) setHeard(true); };
    /* مفيش صوت عربي على الجهاز: القراءة صامتة، فالزر يتفتح بعد 3 ثواني بدل ما الشاشة تبان معلّقة */
    const silentTimer = window.setTimeout(() => { if (!hasArabicVoice()) { readDone = true; maybeHeard(); } }, 3000);
    void readCardAloud(card.title, card.text, { legend, id: card.id }).then(() => { readDone = true; maybeHeard(); });
    return () => {
      live = false;
      clearTimeout(silentTimer);
      stopCardReading();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.card!.id]);
  /* الخلفية الموسيقية الملحمية: بتلف طول عرض الكارت الأسطوري وبتقفل معاه */
  useEffect(() => {
    if (!legend) return;
    sfx.legendBedStart();
    return () => sfx.legendBedStop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.card!.id]);
  /* اهتزاز خفيف عند كشف كارت أسطوري/مظلم (لو الجهاز يدعم) */
  useEffect(() => {
    if (!legend || spectator) return;
    const r = rarityOf(card.id);
    const tm = window.setTimeout(() => { try { navigator.vibrate?.(r === 'dark' ? [40, 40, 90] : r === 'legendary' ? [30, 30, 30] : r === 'epic' ? 20 : 0); } catch { /* مش مدعوم */ } }, 700);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.card!.id]);
  /* صوت لحظة ظهور شريط النتيجة: مبتهج للكسب، هابط للخسارة، محايد للمعلومة */
  useEffect(() => {
    const kind = legend ? engine.legendEffect(card as import('../game/data').LegendDef, s.turn).kind : engine.cardPanel(card as import('../game/data').CardDef, s.turn).kind;
    if (kind === 'good') sfx.stripGood();
    else if (kind === 'bad' || kind === 'warn') sfx.stripBad();
    else sfx.stripInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.card!.id]);
  if (legend) {
    const ef = engine.legendEffect(card as import('../game/data').LegendDef, s.turn);
    const pn = engine.legendPanel(card as import('../game/data').LegendDef, s.turn);
    const col = { good: ['var(--k-e5fbe9)', 'var(--c-green)'], bad: ['var(--k-ffe3e6)', 'var(--c-red)'], warn: ['var(--k-fff3c4)', 'var(--k-a86a00)'], info: ['var(--k-e6e9ff)', 'var(--th)'] }[ef.kind];
    return (
      <Dialog dw={830} dh={370} z={42}>
        <div className="relative flex h-full w-full items-center gap-8 overflow-hidden rounded-[28px] px-8" dir="rtl" style={{ background: `radial-gradient(ellipse at 30% 50%, color-mix(in srgb, ${lgc} 22%, var(--k-0c0716)) 0%, var(--k-0c0716) 68%)`, border: `3px solid ${lgc}66`, boxShadow: `inset 0 0 60px rgba(0,0,0,.55)` }}>
          {/* وميض لحظة الظهور + وميض ناري تاني مع التقديمة */}
          <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: 'var(--k-fff6d8)', animation: 'legend-strike .4s .05s ease-out both' }} />
          <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: `radial-gradient(circle at 26% 50%, ${lgc}B8, transparent 62%)`, animation: 'legend-strike .5s .4s ease-out both' }} />
          {/* أشعة هادية خلف الكارت */}
          <div className="pointer-events-none absolute left-[26%] top-1/2 z-0 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${lgc}16 0deg 5deg, transparent 5deg 16deg)`, maskImage: 'radial-gradient(circle, var(--c-black) 0%, transparent 58%)', WebkitMaskImage: 'radial-gradient(circle, var(--c-black) 0%, transparent 58%)', animation: 'legend-rays 22s linear infinite' }} />
          <div className="pointer-events-none absolute left-[26%] top-1/2 z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${lgc}38, transparent 64%)`, animation: 'legend-glow 2.6s ease-in-out infinite' }} />
          {/* حلقة طاقة واحدة */}
          <div className="pointer-events-none absolute left-[26%] top-1/2 z-[1] h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ border: `2px solid ${lgc}`, animation: 'legend-ring 1s .15s cubic-bezier(.1,.7,.3,1) both' }} />
          {/* الكارت بحدّه الأصلي بس — من غير إطار كبير حواليه */}
          <div key={s.card!.id} className="relative z-[2] shrink-0" style={{ animation: 'legend-in .2s 0s cubic-bezier(.16,.84,.3,1.04) both', willChange: 'transform, opacity' }}>
            {/* ظهر الكارت الموحد: بيتقلب ويكشف الوش */}
            <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-[14px]" style={{ background: `url(${import.meta.env.BASE_URL}images/cards/back.webp) center/cover, var(--k-1a1030)`, boxShadow: `inset 0 0 0 4px ${RARITY_META[rarityOf(card.id)].color}, inset 0 0 30px #000`, animation: 'card-back-flip .22s ease-in both', backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}>

            </div>
            <TiltCard lgc={lgc!} txt={card.text} rarity={rarityOf(card.id)}>
              <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[20px]" style={{ background: `radial-gradient(ellipse, ${lgc}77, transparent 68%)`, filter: 'blur(10px)' }} />
              <img src={faceSrc} alt={card.title} className="block h-auto w-[218px] select-none rounded-[14px]" style={{ boxShadow: '0 10px 18px rgba(0,0,0,.6)', animation: 'legend-float 3.4s .8s ease-in-out infinite' }} draggable={false} />
            </TiltCard>
          </div>
          {/* النصوص والأثر */}
          <div className="relative z-[2] flex min-w-0 flex-1 flex-col items-stretch gap-0">
            <div className="mb-2" style={{ animation: 'legend-rise .26s .12s cubic-bezier(.2,.9,.3,1.2) both' }}>
              <div className="flex items-center gap-2 text-[13px] font-black" style={{ color: lgc ?? undefined }}>
                <span className="rounded-full px-2.5 py-0.5 text-[12px] text-white" style={{ background: `linear-gradient(135deg,${lgc},var(--c-dark3))`, boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}>{RARITY_META[rarityOf(card.id)].badge} {RARITY_META[rarityOf(card.id)].name}</span>
                <span>{p.name} سحب كارت {RARITY_META[rarityOf(card.id)].name}</span>
              </div>
              <h2 className="font-display text-[34px] font-extrabold leading-tight text-white" style={{ textShadow: `0 0 24px ${lgc}88` }}>{card.icon} {card.title}</h2>
            </div>
            <div className="mb-4 flex items-stretch gap-3 rounded-2xl p-4" style={{ background: `linear-gradient(160deg, ${col[0]}, var(--c-white))`, border: `2px solid ${col[1]}`, color: 'var(--c-ink)', boxShadow: `0 6px 18px ${col[1]}44, inset 0 0 0 1px var(--c-white)`, animation: 'legend-rise .45s .45s cubic-bezier(.2,.9,.3,1.2) both' }}>
              <div className="flex w-[104px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center" style={{ background: `linear-gradient(160deg, ${col[1]}, var(--c-dark3))`, color: 'var(--c-white)' }}>
                <div className="font-display text-[34px] font-extrabold leading-none" style={{ color: 'var(--k-fff3b0)', textShadow: '0 2px 0 rgba(0,0,0,.35)' }}>{pn.big === '💔' ? <Glyph name="swords" size={34} /> : pn.big}</div>
                {pn.bigUnit ? <div className="text-[14px] font-black leading-[1.3]" style={{ color: 'var(--k-fff3b0)' }}>{pn.bigUnit}</div> : null}
                <div className="text-[11px] font-black leading-[1.4] text-white/90">{pn.bigLabel}</div>
                {ef.amount ? <div className="mt-1 rounded-full bg-black/35 px-2 text-[12px] font-black tabular-nums text-[var(--k-fff3b0)]">{ef.sign}{fmt(ef.amount)}</div> : null}
              </div>
              <div className="min-w-0 flex-1 text-right leading-[1.6]">
                <div className="mb-1 inline-block rounded-full px-2 py-0 text-[11.5px] font-black" style={{ background: `${col[1]}22`, color: col[1] }}>{pn.who}</div>
                <ol className="flex flex-col gap-2">
                  {(pn.steps ?? []).map((st, i) => (
                    <li key={i} className="flex items-start gap-2 text-[12.5px] font-extrabold leading-[1.6]">
                      <span className="mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[10.5px] font-black text-white" style={{ background: col[1] }}>{i + 1}</span>
                      <span className="block flex-1 leading-[1.6]">{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div style={{ animation: 'legend-rise .26s .28s cubic-bezier(.2,.9,.3,1.2) both' }}>
              {p.human && !spectator ? (
                <Button variant="gold" size="lg" onClick={() => { sfx.click(); engine.closeCard(); }} glow className="w-full" disabled={!heard} style={heard ? {} : { opacity: .55, filter: 'grayscale(.4)' }}>{heard ? 'تمام ✔' : 'بيتقرا الكارت…'}</Button>
              ) : (
                <div className="rounded-full bg-black/40 px-4 py-1.5 text-center text-[15px] font-extrabold text-white">{p.name} بيسمع الكارت…</div>
              )}
            </div>
          </div>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog dw={court ? 500 : 460} dh={court ? 540 : 480} z={42}>
      <div className="relative flex h-full w-full flex-col items-center justify-center gap-3" dir="rtl">
        {court && (
          <>
            {/* شاشة التحذير الحمرا: خلفية ياقوت + وميض عند السحب + هالة نابضة حوالين الكارت */}
            <div className="pointer-events-none absolute -inset-10 z-0 rounded-[40px]" style={{ background: 'radial-gradient(ellipse at 50% 46%, #c4101f66 0%, #7a0710aa 42%, #12030a 78%)', animation: 'legend-glow 2.4s ease-in-out infinite' }} aria-hidden />
            <div className="pointer-events-none absolute -inset-10 z-[1] rounded-[40px]" style={{ background: 'radial-gradient(circle at 50% 50%, #ff3b4bcc, transparent 62%)', animation: 'legend-strike .5s ease-out both' }} aria-hidden />
            <div className="pointer-events-none absolute -inset-6 z-[1] rounded-[36px]" style={{ border: '2px solid #ff5a67', boxShadow: '0 0 34px 6px #c4101f88, inset 0 0 40px #c4101f55', animation: 'legend-ring 1s .1s cubic-bezier(.1,.7,.3,1) both' }} aria-hidden />
            <div className="relative z-[2] flex items-center gap-2 rounded-full px-4 py-1.5" style={{ background: 'linear-gradient(135deg,#c4101f,#6d0710)', border: '2px solid #ff9aa2', boxShadow: '0 4px 14px #c4101f77' }}>
              <OIcon name="warn" size={20} />
              <span className="text-[15px] font-black text-white">قرار محكمة — مش جايزة</span>
            </div>
          </>
        )}
        {!legend && (card as import('../game/data').CardDef).cat === 'family' && Array.from({ length: 5 }, (_, i) => (
          <span key={`h${i}`} className="pointer-events-none absolute text-[16px]" style={{ left: `${32 + i * 9}%`, top: '46%', ['--hr' as any]: `${(i % 2 ? -1 : 1) * (8 + i * 5)}deg`, animation: `heart-rise 1.9s ${0.15 + i * 0.18}s ease-out both` }}><Glyph name="star" size={16} className="text-[var(--c-red)]" /></span>
        ))}
        {!legend && (card as import('../game/data').CardDef).cat === 'money' && Array.from({ length: 6 }, (_, i) => (
          <span key={`c${i}`} className="pointer-events-none absolute h-[7px] w-[7px] rounded-full" style={{ left: `${30 + i * 8}%`, top: '48%', background: 'var(--k-ffd23e)', boxShadow: '0 0 6px 2px #ffb30088', ['--cx' as any]: `${(i % 2 ? -1 : 1) * (6 + i * 6)}px`, animation: `coin-pop 1.2s ${0.35 + i * 0.09}s ease-out both` }} />
        ))}
        {(() => {
          const pn = engine.cardPanel(card as import('../game/data').CardDef, s.turn);
          const col = court ? '#c4101f' : { good: 'var(--c-green)', bad: 'var(--c-red)', warn: 'var(--k-a86a00)', info: 'var(--th)' }[pn.kind];
          const money = pn.bigUnit != null;
          return (
            <TiltBox className="relative w-[240px] select-none">
              <img key={s.card!.id} src={faceSrc} alt={card.title} className="w-full rounded-[15px]" style={{ boxShadow: court ? '0 0 0 3px #ff5a67cc, 0 0 34px 10px #c4101f88, 0 12px 26px rgba(0,0,0,.6)' : `0 0 0 2px ${cat!.bright}44, 0 0 26px 6px ${cat!.color}55, 0 10px 24px rgba(0,0,0,.55)`, animation: 'flip-in .18s cubic-bezier(.2,.9,.3,1.1) both', backfaceVisibility: 'hidden', willChange: 'transform, opacity' }} draggable={false} />
              <div className="absolute inset-x-[8px] bottom-[8px] flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5" style={{ background: `linear-gradient(135deg, ${col}, var(--c-dark3))`, border: '1.5px solid rgba(255,255,255,.35)', boxShadow: '0 4px 12px rgba(0,0,0,.45)' }}>
                <span className="min-w-0 flex-1 text-right text-[11.5px] font-black leading-[1.35] text-white">{pn.who}</span>
                {money ? (
                  <span className="shrink-0 font-display text-[18px] font-extrabold leading-none tabular-nums" style={{ color: 'var(--k-fff3b0)', textShadow: '0 2px 0 rgba(0,0,0,.35)' }}>{pn.big}<span className="mx-1 text-[11.5px] font-black">{pn.bigUnit}</span></span>
                ) : null}
              </div>
            </TiltBox>
          );
        })()}
        {p.human && !spectator ? (
          <Button variant="gold" size="lg" onClick={() => { sfx.click(); engine.closeCard(); }} glow className="!px-14" disabled={!heard} style={heard ? undefined : { opacity: .55, filter: 'grayscale(.4)' } as any}>{heard ? 'تمام ✔' : 'بيتقرا الكارت…'}</Button>
        ) : (
          <div className="rounded-full bg-black/40 px-4 py-1.5 text-[15px] font-extrabold text-white">{p.name} سحب البطاقة…</div>
        )}
      </div>
    </Dialog>
  );
}

/* ============================ INSPECT ============================ */
const SPECIAL_TEXT: Record<string, string> = {
  start: 'كل ما تعدّي من هنا بتقبض المرتب، ولو وقفت بالظبط على البداية تاخد بونص إضافي. وبتتحصل أقساط عقاراتك هنا كمان.',
  chance: 'اسحب بطاقة إشعار: ممكن تكسب فلوس، تدفع فاتورة، أو تتحرك فجأة على اللوحة.',
  stamp: 'المحكمة: قرارات رسمية ممكن تفيدك بمكافأة أو تكلفك رسوم وغرامات.',
  mixed: 'ممكن تطلعلك بطاقة إشعار أو محكمة — الحظ هو اللي يحدد!',
  disaster: 'كارثة على الطريق! بتدفع 6% من كاشك.',
  jail: 'السجن: لو وقفت على البلاطة بتتحبس جولة (بتفوّت دورك الجاي) وبتقبض إيجار وتبني عادي. وفيه حبس كامل بييجي من 3 دبل ورا بعض أو كارت «اذهب إلى السجن حالًا»، وبتخرج منه بدفع الكفالة أو كارت خروج أو دبل. وانت محبوس بتخرج بـ: دفع الكفالة، أو كارت خروج (من المحكمة)، أو رمي دبل. بعد 3 محاولات فاشلة بتدفع الكفالة غصب عنك. وانت محبوس بتقبض إيجار وتبني وتزايد عادي.',
  monorail: 'ركبت المترو! بتتقدم من 3 لـ 8 خانات مجاناً وتنفّذ الخانة اللي توصلها.',
  club: 'زور البنك واقبض مكافأة صغيرة. راحة حلوة بين الجولات!',
};

export function InspectDialog({ engine, tile, onClose, onBank }: { engine: Engine; tile: number; onClose: () => void; onBank?: (tile: number) => void }) {
  const s = engine.s;
  const t = engine.board[tile];
  const prop = t.kind === 'prop' ? s.props[tile] : null;
  const owner = prop && prop.owner !== null ? s.players[prop.owner] : null;
  const g = t.group ? GROUPS[t.group] : null;
  const gName = t.group ? engine.groupName(t.group) : null;
  /* ألوان النافذة من كارت المكان نفسه */
  const accent = g?.dark ?? 'var(--th)';
  const color = g?.color ?? 'var(--c-violet2)';
  const canBuild = !!prop && !!owner && isMine(engine, owner) && engine.canBuild(owner.idx, tile) && engine.canManage;
  const cost = buildCost(t);
  const cornerKind = t.kind === 'start' || t.kind === 'club' || t.kind === 'monorail' || t.kind === 'jail';
  const portrait = usePortrait();
  const inner = (
      <div
        dir="rtl"
        className={`relative flex h-full w-full overflow-hidden bg-[var(--c-cream)] text-[var(--c-ink)] ${portrait ? 'flex-col rounded-[26px] border-[5px]' : 'rounded-[32px] border-[5px]'}`}
        style={{ borderColor: accent, boxShadow: `0 10px 0 ${accent}, 0 22px 40px rgba(10,5,50,.45)` }}
      >
        {/* شريط علوي بلون الكارت */}
        <div
          className="absolute inset-x-0 top-0 z-10 flex h-[42px] items-center gap-2 px-3"
          style={{ background: `linear-gradient(160deg, ${color}, ${accent})` }}
        >
          <span className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-[var(--g-white-20)]" aria-hidden />
          <span className="relative grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[var(--g-white-25)] text-[11px] ring-1 ring-white/40" aria-hidden><Glyph name="city" size={14} /></span>
          <span className="relative truncate text-[13px] font-black text-white drop-shadow-[0_1px_0_rgba(0,0,0,.28)]">
            {gName ?? t.name}
          </span>
          {g && (
            <span className="relative shrink-0 rounded-full bg-[var(--g-white-25)] px-2 py-0.5 text-[10px] font-black text-white ring-1 ring-white/30">{t.tag}</span>
          )}
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="relative mr-auto grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/25 text-[13px] font-black text-white ring-1 ring-white/35 transition-transform active:translate-y-[1px]"
          >✕</button>
        </div>

        {/* اللوحة اليمنى: الصورة كاملة بلون المجموعة */}
        <div
          className={portrait ? 'flex w-full shrink-0 flex-row items-center gap-2.5 px-3 pb-1 pt-11' : 'flex w-[250px] shrink-0 flex-col items-center justify-center gap-1.5 px-3 pt-11'}
          style={{ background: `linear-gradient(180deg, ${color}59, var(--c-cream) 78%)` }}
        >
          <span
            className={`grid place-items-center rounded-[26px] shadow-md ring-4 ring-white/90 ${portrait ? 'h-[86px] w-[86px] shrink-0' : 'h-[182px] w-[182px]'}`}
            style={{ background: `radial-gradient(circle at 50% 58%, #ffffffaa, ${color}1a 62%, transparent 76%)` }}
          >
            {t.kind === 'prop'
              ? <PlacePhoto countryId={engine.country.id} tile={t.i} animate boxRatio={1} zoom={0.98} variant="mid" className={portrait ? 'h-[80px] w-[80px]' : 'h-[176px] w-[176px]'} />
              : cornerKind
                ? <CornerThumb kind={t.kind as 'start'} />
                : <SpecialArt kind={t.kind === 'chance' ? 'chance' : t.kind === 'stamp' ? 'stamp' : t.kind === 'mixed' ? 'mixed' : 'disaster'} className="h-[170px] w-[170px]" />}
          </span>
          <div className={portrait ? 'flex min-w-0 flex-col items-start gap-0.5' : 'contents'}>
            <h2 className={`font-display font-extrabold leading-none ${portrait ? 'text-left text-[24px]' : 'text-center text-[29px]'}`} style={{ color: accent }}>{t.name}</h2>
            <span className="rounded-full bg-[var(--g-light-80)] px-2 py-0.5 text-[11px] font-black" style={{ color: accent }}>
              {gName ?? 'خانة خاصة'}
            </span>
          </div>
        </div>

        {/* المحتوى */}
        <div className={`flex flex-1 flex-col gap-1.5 p-3 ${portrait ? 'scroll-y min-h-0 overflow-y-auto' : 'justify-center p-4 pt-12'}`}>
          {prop ? (
            <>
              <div className="rounded-2xl bg-[var(--g-light-85)] px-3 py-1.5 ring-1" style={{ boxShadow: `inset 0 0 0 1.5px ${color}33` }}>
                <p className="text-[13px] font-bold leading-snug" style={{ color: accent }}>{t.desc}</p>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1" style={{ borderColor: `${color}55`, boxShadow: `inset 0 0 0 1.5px ${color}44` }}>
                {owner ? (
                  <>
                    <Avatar id={owner.id} color={owner.color} size={34} />
                    <div className="leading-tight">
                      <div className="text-[11.5px] font-bold text-[var(--c-violet)]">المالك</div>
                      <div className="text-[16px] font-black">{owner.name} · {LEVEL_NAMES[prop.level]}</div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-xl py-1.5 text-[16px] font-black text-white shadow-[0_2px_0_rgba(0,0,0,.18)]" style={{ background: 'linear-gradient(160deg,var(--k-33b368),var(--k-1d8a49))' }}>
                    <span aria-hidden className="inline-block align-[-2px]"><Glyph name="coin" size={14} /></span> متاحة للشراء بـ {fmt(t.price)}
                  </div>
                )}
                {prop.debt && <span className="mr-auto rounded-lg px-2 py-0.5 text-[11px] font-black text-white" style={{ background: 'var(--k-b06a00)' }}>أقساط باقية: {prop.debt.left}</span>}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {LEVEL_NAMES.map((n, i) => {
                  const cur = owner && prop.level === i;
                  return (
                    <div
                      key={n}
                      className="flex flex-col items-center rounded-xl px-2 py-1.5 text-center"
                      style={{
                        background: darkSurface(accent),
                        boxShadow: cur ? '0 0 0 2.5px var(--c-white), 0 4px 10px rgba(0,0,0,.35)' : 'inset 0 0 0 1px rgba(255,255,255,.18)',
                      }}
                    >
                      <span className="text-[11px] font-bold text-white">{n}</span>
                      <span className="text-[15px] font-black leading-tight text-white">
                        {fmt(Math.round((t.rent * RENT_MULT[i]) / engine.step) * engine.step)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: darkSurface(accent) }}>اجمع كل «{engine.groupName(t.group!)}» والإيجار الأساسي ×2</div>
              {owner && isMine(engine, owner) && prop.mortgaged && (
                <Button variant="gold" onClick={() => { if (engine.unmortgage(tile)) onClose(); }} disabled={owner.money < engine.unmortgageCost(tile)} className="w-full !py-2"><span className="inline-flex items-center justify-center gap-1.5"><OIcon name="coin" size={20} />فك الرهن بـ {fmt(engine.unmortgageCost(tile))}</span></Button>
              )}
              {owner && isMine(engine, owner) && !prop.mortgaged && prop.level === 0 && engine.canManage && (t.group ? engine.groupTiles(t.group).every((g) => (s.props[g.i]?.level ?? 0) === 0) : true) && (
                <Button variant="dark" onClick={() => { if (onBank) { onClose(); onBank(tile); } else if (engine.mortgage(tile)) onClose(); }} className="w-full !py-2"><Gx n="bank" /> ارهن العقار في البنك بـ {fmt(engine.mortgageValue(tile))}</Button>
              )}
              {owner && isMine(engine, owner) && engine.canManage && engine.canSellBuilding(owner.idx, tile) && (
                <Button variant="dark" onClick={() => { if (engine.sellBuilding(tile)) onClose(); }} className="w-full !py-2"><Gx n="home" /> بيع {LEVEL_NAMES[prop.level]} للبنك بـ {fmt(engine.buildingSaleValue(tile))}</Button>
              )}
              {canBuild ? (
                <Button variant="green" onClick={() => { if (engine.buildNow(tile)) onClose(); }} disabled={engine.human.money < cost} className="w-full !py-2"><Gx n="build" /> ابنِ {LEVEL_NAMES[prop.level + 1]} بـ {fmt(cost)}</Button>
              ) : null}
              {!canBuild && owner && isMine(engine, owner) && !prop.mortgaged && prop.level < RENT_MULT.length - 1 && t.group && (() => {
                /* سبب منع البناء — نفس شروط engine.canBuild بالظبط، بس مكتوب للاعب */
                const grp = engine.groupTiles(t.group);
                const missing = grp.filter((g) => (s.props[g.i]?.owner ?? null) !== owner.idx).length;
                const mortgaged = grp.some((g) => s.props[g.i]?.mortgaged);
                const lowest = Math.min(...grp.map((g) => s.props[g.i]?.level ?? 0));
                const why = missing
                  ? `محتاج كل بلاد «${engine.groupName(t.group)}» الأول — ناقصك ${missing}`
                  : mortgaged
                    ? `فك رهن بلاد «${engine.groupName(t.group)}» الأول`
                    : prop.level > lowest
                      ? 'ابنِ بالتساوي: الترقية لازم تكون متساوية في المجموعة'
                      : '';
                return why ? <div className="w-full rounded-xl bg-[var(--c-white)] px-3 py-2 text-center text-[13px] font-black leading-snug text-[var(--k-4a3f86)] ring-1 ring-[var(--c-lav)]">{why}</div> : null;
              })()}
            </>
          ) : (
            <p className="text-[16px] font-bold leading-relaxed text-[var(--k-4a3f86)]">{SPECIAL_TEXT[t.kind]}</p>
          )}
        </div>
      </div>
  );
  return portrait ? <PortraitDialog maxH={560}>{inner}</PortraitDialog> : <Dialog dw={660} dh={368} z={38}>{inner}</Dialog>;
}

function CornerThumb({ kind }: { kind: 'start' | 'club' | 'monorail' | 'jail' }) {
  return <div className="h-[170px] w-[170px] overflow-hidden rounded-3xl border-4 border-white shadow-lg"><CornerArt kind={kind} className="h-full w-full" /></div>;
}

/* ============================ RESULTS ============================ */
export function ResultsDialog({ engine, onExit, onRestart }: { engine: Engine; onExit: () => void; onRestart: () => void }) {
  const s = engine.s;
  const rank = s.ranking.length ? s.ranking : engine.ranking();
  const win = s.players[rank[0]];
  const wc = charOf(win.id);
  const youWon = isMine(engine, win);
  return (
    <Dialog dw={900} dh={440} z={55} dim={0.86}>
      <Confetti count={90} />
      <div dir="rtl" className="relative flex h-full w-full overflow-hidden rounded-[34px] border-[5px] border-[var(--c-gold2)] text-white shadow-[0_12px_0_rgba(0,0,0,.4)]" style={{ background: 'linear-gradient(160deg,var(--k-3a1a8c),var(--k-1a0b45) 70%)' }}>
        <div className="relative flex w-[300px] shrink-0 flex-col items-center justify-center gap-0.5 text-center" style={{ background: `radial-gradient(circle at 50% 40%, ${wc.color}88, transparent 70%)` }}>
          <div className="a-float text-[var(--c-gold)]"><OIcon name="crown" size={42} /></div>
          <Character id={win.id} mood="win" size={140} />
          <AutoFitText text={win.name} max={34} min={18} weight={800} className="font-display font-extrabold leading-none text-[var(--c-gold)]" />
          <div className="text-[15px] font-black">{youWon ? 'مبروك! إنت بنك الحظ' : 'الفائز بالمباراة'}</div>
          <Currency value={engine.net(win.idx)} className="text-[18px] text-[var(--c-gold-soft)]" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-4">
          <h2 className="shrink-0 font-display text-[24px] font-extrabold">ترتيب اللاعبين</h2>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
          {rank.map((idx, r) => {
            const p = s.players[idx];
            return (
              <div key={idx} className="a-slide-up flex shrink-0 items-center gap-2.5 rounded-2xl bg-[var(--g-white-10)] px-3 py-1 ring-1 ring-white/15" style={{ animationDelay: `${r * 140}ms`, ...(r === 0 ? { background: 'rgba(255,201,40,.2)', boxShadow: '0 0 0 2px var(--c-gold2)' } : {}) }}>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[16px] font-black text-[var(--c-ink)]">{r + 1}</span>
                <Avatar id={p.id} color={p.color} size={36} mood={s.mood[idx] ?? 'idle'} still={false} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="leading-[1.5] text-[16px] font-black">{p.name}{p.idx === engine.human.idx ? ' (أنت)' : ''} {p.bankrupt && '· أفلس'}</div>
                  <div className="text-[11px] font-bold text-white/70" title={`كاش ${moneyFull(p.money)} · ممتلكات ${moneyFull(engine.assets(idx))} · ${engine.ownedTiles(idx).length} عقار`}>كاش {fmt(p.money)} · ممتلكات {fmt(engine.assets(idx))} · {engine.ownedTiles(idx).length} عقار</div>
                </div>
                <span title={`الثروة الصافية: ${moneyFull(engine.net(idx))}`} className="flex shrink-0 items-center gap-1 text-[16px] font-black text-[var(--c-gold-soft)]"><Coin size={16} />{fmt(engine.net(idx))}</span>
              </div>
            );
          })}
          </div>
          {(() => {
            /* ملخص المباراة: أغلى عقار إيجارًا + أكتر لاعب عقارات + عدد الجولات */
            let best: { tile: number; owner: number; rent: number } | null = null;
            for (const k of Object.keys(s.props).map(Number)) {
              const o = s.props[k].owner; if (o === null || o === undefined) continue;
              const r = engine.rentOf(k); if (!best || r > best.rent) best = { tile: k, owner: o, rent: r };
            }
            const most = [...s.players].sort((a, b) => engine.ownedTiles(b.idx).length - engine.ownedTiles(a.idx).length)[0];
            const bust = s.players.filter((p) => p.bankrupt).length;
            return (
              <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-0.5 rounded-xl bg-black/20 px-3 py-1 text-[11px] font-bold text-white/85" dir="rtl">
                <span className="inline-flex items-center gap-1"><Glyph name="clock" size={12} />{s.round} جولة</span>
                {best && <span className="inline-flex items-center gap-1"><Glyph name="cash" size={12} /> أغلى إيجار: {engine.board[best.tile].name} ({fmt(best.rent)}) · {s.players[best.owner].name}</span>}
                {most && engine.ownedTiles(most.idx).length > 0 && <span className="inline-flex items-center gap-1"><Glyph name="home" size={12} /> أكتر عقارات: {most.name} ({engine.ownedTiles(most.idx).length})</span>}
                {bust > 0 && <span className="inline-flex items-center gap-1"><Glyph name="bolt" size={12} /> أفلس {bust}</span>}
              </div>
            );
          })()}
          <div className="flex shrink-0 gap-3">
            <Button variant="gold" size="md" onClick={onRestart} className="flex-1 !py-1.5"><span className="inline-flex items-center justify-center gap-1.5"><OIcon name="repeat" size={20} />العب تاني</span></Button>
            <Button variant="gold" size="md" onClick={onExit} className="flex-1 !py-1.5"><span className="inline-flex items-center justify-center gap-1.5"><OIcon name="home" size={20} />القائمة</span></Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}


/* ============================ TRADE ============================ */
function PropPick({ engine, owner, picked, toggle }: { engine: Engine; owner: number; picked: number[]; toggle: (k: number) => void }) {
  const all = engine.ownedTiles(owner);
  const list = all.filter((k) => engine.tradable(k));
  const locked = all.filter((k) => !engine.tradable(k));
  if (!all.length) return <div className="py-3 text-center text-[12px] font-bold text-[var(--c-violet)]">مفيش عقارات أصلًا</div>;
  return (
    <div className="max-h-[96px] overflow-y-auto pr-1">
      <div className="flex flex-wrap gap-1">
        {list.map((k) => {
          const t = engine.board[k]; const on = picked.includes(k);
          const gc = GROUPS[t.group!].color;
          return (
            <button key={k} onClick={() => toggle(k)} title={fmt(t.price)}
              className="flex items-center gap-1 rounded-full border-2 py-0.5 pl-2 pr-1.5 text-[11.5px] font-black transition"
              style={on
                ? { borderColor: gc, background: gc, color: 'var(--c-white)', boxShadow: `0 2px 8px ${gc}88` }
                : { borderColor: `${gc}55`, background: 'var(--k-f6f3ff)', color: 'var(--c-ink)' }}>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: on ? 'var(--c-white)' : gc }} />
              <span>{t.name}</span>
              {on && <span>✓</span>}
            </button>
          );
        })}
        {locked.map((k) => {
          const t = engine.board[k]; const gc = GROUPS[t.group!].color;
          return (
            <span key={k} title={`مش بتتبادل: ${engine.lockReason(k)}`} className="flex cursor-not-allowed items-center gap-1 rounded-full border-2 border-dashed py-0.5 pl-2 pr-1.5 text-[11.5px] font-black opacity-75"
              style={{ borderColor: `${gc}66`, background: 'var(--k-eeeaf8)', color: 'var(--c-violet)' }}>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: gc }} />
              <span>{t.name}</span>
              <span className="inline-flex items-center gap-1 text-[10px]"><Glyph name="lock" size={10} />{engine.lockReason(k)}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
const kk = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1000 ? `${n / 1000}K` : `${n}`);
function CashStep({ label, value, max, step, onChange, availLabel }: { label: string; value: number; max: number; step: number; onChange: (v: number) => void; availLabel: string }) {
  const big = step * 50;
  const [warn, setWarn] = useState(false);
  const set = (v: number) => { const c = Math.max(0, Math.min(max, Math.round(v))); setWarn(v > max); onChange(c); };
  const parse = (t: string) => Number(t.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g, '') || 0);
  const btn = 'h-7 min-w-[34px] rounded-full bg-[var(--th)] px-1.5 text-[11px] font-black text-white';
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-white px-2 py-1">
      <div className="text-[12px] font-black text-[var(--c-violet)]">{label}</div>
      <div className="flex items-center gap-1" dir="ltr">
        <button onClick={() => set(value - big)} className={btn}>−{kk(big)}</button>
        <button onClick={() => set(value - step)} className={btn}>−{kk(step)}</button>
        <input value={value ? fmtNum(value) : ''} placeholder="0" inputMode="numeric" onChange={(e) => set(parse(e.target.value))} className="min-w-0 flex-1 rounded-lg border-2 border-[var(--th)]/40 bg-[var(--k-f3f0ff)] px-1 py-0.5 text-center text-[14px] font-black tabular-nums outline-none focus:border-[var(--th)]" />
        <button onClick={() => set(value + step)} className={btn}>+{kk(step)}</button>
        <button onClick={() => set(value + big)} className={btn}>+{kk(big)}</button>
      </div>
      <div className="flex justify-between text-[11px] font-bold" style={{ color: warn ? 'var(--c-red)' : 'var(--c-violet)' }}>
        <button onClick={() => set(max)} className="underline">الكل</button>
        <span>{warn ? 'ده أكتر من المتاح، اتظبط على أقصى مبلغ: ' : availLabel}{fmtNum(max)} جنيه</span>
      </div>
    </div>
  );
}
const she = (id: string) => id === 'layla' || id === 'mona';
function DealSummary({ engine, o, me }: { engine: Engine; o: import('../game/engine').TradeOffer; me: number }) {
  const d = engine.dealText(o, me);
  const other = engine.s.players[o.from === me ? o.to : o.from];
  return (
    <div className="flex items-stretch gap-2 text-[14px] font-black">
      <div className="flex-1 rounded-xl bg-[var(--k-ffe3e6)] px-2 py-1"><div className="text-[11px] text-[var(--c-red-ink)]">إنت هتدّي {other.name}</div>{d.give}</div>
      <div className="self-center text-[22px] text-[var(--th)]">⇄</div>
      <div className="flex-1 rounded-xl bg-[var(--k-e5fbe9)] px-2 py-1"><div className="text-[11px] text-[var(--c-green)]">{other.name} {she(other.id) ? 'هتدّيك' : 'هيدّيك'}</div>{d.get}</div>
    </div>
  );
}
export function TradeDialog({ engine, onClose }: { engine: Engine; onClose: () => void }) {
  const me = engine.human;
  const tr = engine.s.trade;
  const others = engine.s.players.filter((p) => !p.bankrupt && p.idx !== me.idx);
  const [composing, setComposing] = useState(!tr);
  const [to, setTo] = useState(tr?.partner ?? others[0]?.idx ?? 0);
  const [give, setGive] = useState<number[]>([]);
  const [want, setWant] = useState<number[]>([]);
  const [giveCash, setGiveCash] = useState(0);
  const [wantCash, setWantCash] = useState(0);
  const tog = (arr: number[], set: (a: number[]) => void) => (k: number) => set(arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);
  const partner = engine.s.players[to];
  const offer = { from: me.idx, to, give, want, giveCash, wantCash };
  const empty = !give.length && !want.length && !giveCash && !wantCash;
  const close = () => { if (engine.s.trade) engine.tradeClose(); onClose(); };
  const send = () => { if (engine.humanOffer(offer) === 'invalid') return; setComposing(false); };
  const counter = () => {
    const p = engine.s.trade?.pending; if (!p) return;
    const mine = p.from === me.idx;
    setTo(engine.s.trade!.partner);
    setGive(mine ? p.give : p.want); setWant(mine ? p.want : p.give);
    setGiveCash(mine ? p.giveCash : p.wantCash); setWantCash(mine ? p.wantCash : p.giveCash);
    engine.s.trade!.pending = null;
    setComposing(true);
  };
  const t = engine.s.trade;
  if (t && !composing) {
    const pc = engine.s.players[t.partner];
    return (
      <Dialog dw={720} dh={470} z={41}>
        <div dir="rtl" className="relative flex h-full w-full flex-col gap-2 overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] p-4 text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">
          <button onClick={close} aria-label="إغلاق" className="btn-3d absolute left-3 top-3 z-20 grid h-10 w-10 place-items-center rounded-full bg-[var(--c-violet2)] text-xl font-black text-white shadow-[0_3px_0_var(--th-deep)]">✕</button>
          <h2 className="flex items-center gap-2 font-display text-[24px] font-extrabold"><Avatar id={pc.id} color={pc.color} size={34} /><OIcon name="trade" size={26} />تفاوض مع {pc.name}</h2>
          <div ref={(el) => { if (el) el.scrollTop = el.scrollHeight; }} className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-2xl bg-[var(--g-light-60)] p-2">
            {t.thread.map((m, i) => {
              const mineMsg = m.from === me.idx; const who = engine.s.players[m.from];
              const col = m.kind === 'accept' ? 'var(--c-green)' : m.kind === 'reject' ? 'var(--c-red)' : 'var(--th)';
              return (
                <div key={i} className={`flex items-start gap-2 ${mineMsg ? '' : 'flex-row-reverse'}`}>
                  <Avatar id={who.id} color={who.color} size={34} />
                  <div className="max-w-[78%] flex-1 rounded-2xl border-2 bg-white px-3 py-1.5" style={{ borderColor: col }}>
                    <div className="text-[12px] font-black" style={{ color: col }}>{mineMsg ? 'إنت' : who.name}{m.kind === 'counter' ? ' · عرض مضاد' : m.kind === 'offer' ? ' · عرض' : m.kind === 'accept' ? ' · موافقة' : ' · رفض'}</div>
                    {m.line && <div className="text-[15px] font-black">{m.line}</div>}
                    {m.offer && <div className="mt-1"><DealSummary engine={engine} o={m.offer} me={me.idx} /></div>}
                  </div>
                </div>
              );
            })}
            {t.thinking && (
              <div className="flex flex-row-reverse items-center gap-2"><Avatar id={pc.id} color={pc.color} size={34} /><div className="rounded-2xl bg-[var(--k-e6e9ff)] px-3 py-1.5 text-[15px] font-black text-[var(--th)] a-float">{pc.name} بتفكر<span className="animate-pulse">...</span></div></div>
            )}
            {t.done && <div className={`rounded-xl px-3 py-1.5 text-center text-[16px] font-black ${t.done === 'accepted' ? 'bg-[var(--k-e5fbe9)] text-[var(--c-green)]' : 'bg-[var(--k-ffe3e6)] text-[var(--c-red)]'}`}>{t.done === 'accepted' ? 'الصفقة تمت' : 'الصفقة اترفضت'}</div>}
          </div>
          {t.pending && !t.thinking && !t.done && (
            <div className="flex gap-2">
              <Button variant="green" onClick={() => engine.tradeReply(true)} className="flex-1 !py-2">موافق</Button>
              <Button variant="primary" onClick={counter} className="flex-1 !py-2">عرض مضاد</Button>
              <Button variant="gold" onClick={() => engine.tradeReply(false)} className="flex-1 !py-2">رفض</Button>
            </div>
          )}
          {t.done && (
            <div className="flex gap-2">
                            <Button variant="gold" onClick={close} className="flex-1 !py-2">تمام</Button>
            </div>
          )}
          {!t.pending && !t.done && !t.thinking && <Button variant="gold" onClick={() => setComposing(true)} className="!py-2">عدّل وابعت تاني</Button>}
        </div>
      </Dialog>
    );
  }
  const rest = engine.s.players.filter((p) => p.idx !== me.idx);
  return (
    <Dialog dw={830} dh={440} z={41}>
      <div dir="rtl" className="relative flex h-full w-full flex-col gap-2 overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] px-4 pb-3 pt-3 text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">
        <div className="flex shrink-0 items-center gap-2">
          <h2 className="shrink-0 font-display text-[22px] font-extrabold">{t ? 'عرضك المضاد' : 'تداول مع'}</h2>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {rest.map((p) => (
              <button key={p.idx} disabled={!!t || p.bankrupt} onClick={() => { setTo(p.idx); setWant([]); setWantCash(0); }}
                className={`flex items-center gap-1.5 rounded-full border-2 py-0.5 pl-2.5 pr-1 text-[14px] font-black transition ${to === p.idx ? 'border-[var(--th)] bg-[var(--k-e6e9ff)] shadow-[0_2px_0_var(--th)]' : 'border-[var(--k-d9d0f3)] bg-white'} ${p.bankrupt ? 'opacity-50' : ''}`}>
                <Avatar id={p.id} color={p.color} size={30} />{p.name}{p.bankrupt && <span className="text-[11px] text-[var(--c-red)]">أفلس</span>}
              </button>
            ))}
          </div>
          <button onClick={close} aria-label="إغلاق" className="btn-3d grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--c-violet2)] text-xl font-black text-white shadow-[0_3px_0_var(--th-deep)]">✕</button>
        </div>
        {engine.settings.alliances && !t && (
          <div className="flex shrink-0 items-center gap-2 rounded-2xl border-2 border-[var(--c-lav)] bg-white px-3 py-1">
            <span className="text-[15px] text-[var(--c-violet)]"><Glyph name="shield" size={15} /></span>
            {engine.areAllied(me.idx, to) ? (
              <>
                <span className="text-[13px] font-black text-[var(--k-12803a)]">متحالف مع {partner.name} — مفيش إيجار بينكم</span>
                <span className="mr-auto" />
                <Button variant="white" size="xs" onClick={() => engine.breakAlliance(me.idx, to)}>فض التحالف</Button>
              </>
            ) : (
              <>
                <span className="text-[13px] font-black text-[var(--c-violet)]">مفيش تحالف مع {partner.name} — التحالف بيلغي الإيجار بينكم</span>
                <span className="mr-auto" />
                <Button variant="primary" size="xs" onClick={() => engine.proposeAlliance(me.idx, to)}>اعرض تحالف</Button>
              </>
            )}
          </div>
        )}
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
          <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto rounded-2xl border-2 border-[var(--k-ffd3d8)] bg-[var(--g-light-80)] p-2">
            <div className="text-[14px] font-black text-[var(--c-red)]">إنت بتدّي</div>
            <PropPick engine={engine} owner={me.idx} picked={give} toggle={tog(give, setGive)} />
            <CashStep label={`فلوس إنت هتدّيها لـ ${partner.name}`} availLabel="المتاح معاك: " value={giveCash} max={me.money} step={engine.step} onChange={(v) => { setGiveCash(v); if (v) setWantCash(0); }} />
          </div>
          <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto rounded-2xl border-2 border-[var(--k-bdeccb)] bg-[var(--g-light-80)] p-2">
            <div className="text-[14px] font-black text-[var(--c-green)]">إنت عايز من {partner.name}</div>
            <PropPick engine={engine} owner={to} picked={want} toggle={tog(want, setWant)} />
            <CashStep label={`فلوس ${partner.name} ${she(partner.id) ? 'هتدّيهالك' : 'هيدّيهالك'}`} availLabel={`المتاح مع ${partner.name}: `} value={wantCash} max={partner.money} step={engine.step} onChange={(v) => { setWantCash(v); if (v) setGiveCash(0); }} />
          </div>
        </div>
        <div className="shrink-0 rounded-2xl border-2 border-dashed border-[var(--th)]/40 bg-[var(--g-light-50)] px-2 py-1">
          {empty ? <div className="py-1 text-center text-[13px] font-bold text-[var(--c-violet)]">اختار حاجة تدّيها أو تاخدها وهيظهر ملخص الصفقة هنا</div> : <DealSummary engine={engine} o={offer} me={me.idx} />}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="gold" disabled={empty} onClick={send} className="flex-1 !py-2 disabled:![filter:saturate(.5)] disabled:!opacity-60"><span className="inline-flex items-center justify-center gap-1.5">ابعت العرض<OIcon name="trade" size={20} /></span></Button>
          <Button variant="gold" onClick={close} className="flex-1 !py-2">إلغاء</Button>
        </div>
      </div>
    </Dialog>
  );
}

export function TradeOfferDialog({ engine }: { engine: Engine }) {
  const pop = engine.s.popup as { type: 'trade'; offer: import('../game/engine').TradeOffer };
  const o = pop.offer;
  const from = engine.s.players[o.from];
  const online = engine.mode === 'online';
  const imRecipient = !online || o.to === engine.human.idx;
  const imSender = online && o.from === engine.human.idx;
  /* أونلاين: العرض للمستلم بس. المُرسل بيستنى (أو يسحب)، وأي لاعب تالت مبيشوفش حاجة */
  if (online && !imRecipient) {
    if (!imSender) return null;
    return (
      <Dialog dw={460} dh={230} z={43}>
        <div dir="rtl" className="relative flex h-full w-full flex-col items-center justify-center gap-3 rounded-[32px] border-[5px] border-[var(--c-panel)] bg-[var(--c-cream)] p-4 text-center text-[var(--c-ink)]">
          <div className="text-[34px]">⏳</div>
          <h2 className="font-display text-[22px] font-extrabold">مستني رد {engine.s.players[o.to].name} على صفقتك</h2>
          <Button variant="white" onClick={() => engine.cancelTrade()} className="!px-6 !py-2">اسحب العرض</Button>
        </div>
      </Dialog>
    );
  }
  const list = (ks: number[], cash: number) => (
    <div className="flex flex-col gap-1">
      {ks.map((k) => <div key={k} className="rounded-xl bg-white px-2 py-1 text-[14px] font-black">{engine.board[k].name} <span className="text-[11px] text-[var(--c-violet)]">{fmt(engine.board[k].price)}</span></div>)}
      {cash > 0 && <div className="rounded-xl bg-[var(--k-fff3c4)] px-2 py-1 text-[14px] font-black"><Glyph name="cash" size={14} className="inline-block align-[-2px]" /> {fmt(cash)}</div>}
      {!ks.length && !cash && <div className="text-[13px] font-bold text-[var(--c-violet)]">لا شيء</div>}
    </div>
  );
  return (
    <Dialog dw={620} dh={400} z={43}>
      <div dir="rtl" className="relative flex h-full w-full flex-col gap-2 overflow-hidden rounded-[32px] border-[5px] border-[var(--c-violet2)] bg-[var(--c-cream)] p-4 text-[var(--c-ink)] shadow-[0_10px_0_rgba(10,5,50,.5)]">
        <h2 className="font-display text-[24px] font-extrabold">{from.name} عارض عليك صفقة</h2>
        <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto">
          <div><div className="mb-1 text-[14px] font-black text-[var(--c-green)]">هتاخد</div>{list(o.give, o.giveCash)}</div>
          <div><div className="mb-1 text-[14px] font-black text-[var(--c-red-ink)]">هتدّي</div>{list(o.want, o.wantCash)}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="green" onClick={() => engine.respondTrade(true)} className="flex-1 !py-2">اقبل</Button>
          <Button variant="gold" onClick={() => engine.respondTrade(false)} className="flex-1 !py-2">ارفض</Button>
        </div>
      </div>
    </Dialog>
  );
}

/* ============================ البنك ============================ */
function bankImg(name: string): string {
  const clean = `images/bank/${name}`.replace(/^\/+/, '');
  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      const base = document.baseURI.endsWith('/') ? document.baseURI : `${document.baseURI}/`;
      return new URL(clean, base).href;
    } catch { /* ignore */ }
  }
  return clean;
}

const BANK_STAFF = {
  vault: { img: 'emp-vault.webp', name: 'الأستاذ شكري', role: 'أمين الخزنة' },
  loans: { img: 'emp-loans.webp', name: 'الأستاذ ماجد', role: 'موظف القروض' },
  mortgage: { img: 'emp-mortgage.webp', name: 'الأستاذة نيفين', role: 'موظفة الرهن العقاري' },
  install: { img: 'emp-install.webp', name: 'الأستاذة دينا', role: 'موظفة التقسيط' },
} as const;

function BankStation({ staff, children, scroll }: { staff: (typeof BANK_STAFF)[keyof typeof BANK_STAFF]; children: ReactNode; scroll?: boolean }) {
  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-2 border-[var(--k-b58300)]/80 bg-[var(--k-160b33)] shadow-[0_6px_0_rgba(181,131,0,.55),0_14px_24px_rgba(0,0,0,.45)] ">
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--k-b58300)]/50 bg-gradient-to-l from-[var(--k-2a1754)]/90 to-[var(--k-1a0d3d)]/90 px-2 py-1">
        <img src={bankImg(staff.img)} alt={staff.name} className="h-9 w-9 shrink-0 rounded-full border-2 border-[var(--k-f2b90f)] object-cover shadow-[0_3px_8px_rgba(0,0,0,.6)]" />
        <div className="min-w-0 leading-tight">
          <div className="truncate leading-[1.5] text-[12.5px] font-black text-[var(--k-ffdf6b)]">{staff.name}</div>
          <div className="truncate leading-[1.5] text-[10px] font-bold text-[var(--k-d9c8ff)]">{staff.role}</div>
        </div>
      </div>
      {/* الجسم دايمًا بيتسكرول جوّه الكارت: من غير كده المحتوى الطويل (قروض/رهن) كان بيتقص عند حد الكارت */}
      <div className="a-bank-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-2 pb-2.5"><div className={`my-auto ${scroll ? 'space-y-1' : 'flex flex-col gap-1.5'}`}>{children}</div></div>
    </div>
  );
}

export function BankDialog({ engine, focus, onClose }: { engine: Engine; focus: number | null; onClose: () => void }) {
  const s = engine.s;
  const me = engine.human;
  const mine = engine.ownedTiles(me.idx).sort((a, b) => a - b);
  useEffect(() => {
    if (focus === null) return;
    document.getElementById(`bank-row-${focus}`)?.scrollIntoView({ block: 'center' });
  }, [focus]);
  const portrait = usePortrait();
  const inner = (
      <div dir="rtl" className={`relative flex h-full w-full flex-col overflow-hidden border-[5px] border-[var(--k-b58300)] text-white ${portrait ? 'rounded-[26px]' : 'rounded-[32px]'}`} style={{ boxShadow: '0 10px 0 var(--k-b58300), 0 22px 40px rgba(10,5,50,.55)' }}>
        <img src={bankImg('hall-bg.webp')} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--k-0d0528)]/55 via-[var(--k-12083a)]/48 to-[var(--k-0d0528)]/68" />
        <div className="relative flex items-center gap-2 bg-gradient-to-l from-[var(--k-f2b90f)] to-[var(--k-c98a06)] px-4 py-2 shadow-[0_4px_10px_rgba(0,0,0,.4)]">
          <span className="text-[24px] text-[var(--k-ffdf6b)]"><Glyph name="bank" size={24} /></span>
          <span className="text-[19px] font-black text-white drop-shadow">بنك الحظ</span>
          <span title={`رصيدك: ${moneyFull(me.money)}`} className="mr-auto rounded-full bg-[var(--g-light-85)] px-3 py-0.5 text-[13px] font-black text-[var(--k-3a2a00)]">رصيدك: {fmt(me.money)}</span>
          <button onClick={onClose} aria-label="قفل" className="grid h-8 w-8 place-items-center rounded-full bg-[var(--g-light-85)] text-[16px] font-black text-[var(--k-3a2a00)] transition hover:bg-white">✕</button>
        </div>
        <div className={portrait
          ? 'relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2 [&>*]:min-h-[232px] [&>*]:shrink-0'
          : 'relative grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2 p-2.5'}>
          {/* الخزنة والسجل */}
          <BankStation staff={BANK_STAFF.vault}>
            <div className="flex shrink-0 items-center justify-center gap-3 rounded-xl border border-[var(--k-f2b90f)]/60 bg-gradient-to-l from-[var(--k-3a2405)]/80 to-[var(--k-22123f)]/80 px-2 py-1.5">
              <div className="text-center leading-tight">
                <div className="text-[10.5px] font-bold text-[var(--k-d9c8ff)]">كاش في الخزنة</div>
                <div title={`الكاش: ${moneyFull(me.money)}`} className="text-[17px] font-black text-[var(--k-ffdf6b)]">{fmt(me.money)}</div>
              </div>
              <div className="h-8 w-px bg-[var(--k-f2b90f)]/40" />
              <div className="text-center leading-tight">
                <div className="text-[10.5px] font-bold text-[var(--k-d9c8ff)]">صافي ثروتك</div>
                <div title={`الممتلكات: ${moneyFull(engine.assets(me.idx))}`} className="text-[17px] font-black text-white">{fmt(engine.assets(me.idx))}</div>
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {s.ledger.length === 0 && <div className="rounded-xl bg-[var(--g-white-10)] px-2 py-2 text-center text-[11.5px] font-bold text-[var(--k-d9c8ff)]">لسه مفيش عمليات مسجلة</div>}
              {s.ledger.slice(0, 12).map((en) => {
                const from = en.from === null ? 'البنك' : s.players[en.from]?.name ?? '—';
                const to = en.to === null ? 'البنك' : s.players[en.to]?.name ?? '—';
                const mineIn = en.to === me.idx; const mineOut = en.from === me.idx;
                return (
                  <div key={en.id} className="flex items-center gap-1.5 rounded-xl bg-[var(--g-light-92)] px-2 py-1 text-[11.5px] font-bold text-[var(--c-ink)] shadow-[0_2px_4px_rgba(0,0,0,.35)]">
                    <span className="shrink-0 font-black">{en.kind}</span>
                    {en.note && <span className="truncate leading-[1.5] text-[var(--c-violet)]">{en.note}</span>}
                    <span dir="ltr" className="mr-auto shrink-0 text-[10.5px] text-[var(--c-violet)]">{from} → {to}</span>
                    {en.amount > 0 && <span className="shrink-0 font-black" style={{ color: mineIn ? 'var(--c-green)' : mineOut ? 'var(--c-red)' : 'var(--k-3a2a00)' }}>{fmt(en.amount)}</span>}
                  </div>
                );
              })}
            </div>
          </BankStation>
          {/* القروض — مختصر: زرار واحد بس عشان الكارت ما يقصّش على 844×390 */}
          <BankStation staff={BANK_STAFF.loans}>
            {!engine.settings.loans ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
                <span className="text-[11px] font-bold leading-snug text-[var(--k-d9c8ff)]">القروض مقفولة في الماتش ده</span>
                <Button variant="gold" onClick={() => { engine.settings.loans = true; engine.emit(); }} className="!px-3 !py-1 !text-[12px]">فعّل القروض</Button>
              </div>
            ) : me.loan?.owed ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-[var(--k-2a1206)]/85 p-2 text-center">
                <span className="text-[11.5px] font-bold text-[var(--k-ffc46b)]">عليك قرض {fmt(me.loan.owed)}</span>
                <span className="text-[10px] font-bold text-[var(--k-d9c8ff)]">فايدة {LOAN_INTEREST_PCT}% كل لفة · بيتسدد تلقائي لما يكفي</span>
                <Button variant="gold" disabled={!engine.canManage || me.money < me.loan.owed} title={engine.canManage ? undefined : 'متاح في دورك قبل رمي النرد'} onClick={() => engine.repayLoan(me.idx)} className="!px-3 !py-1 !text-[12px]">سدّد {fmt(me.loan.owed)}</Button>
              </div>
            ) : engine.loanLimit(me.idx) > 0 ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-[var(--g-white-08)] p-2 text-center">
                <span className="text-[10px] font-bold text-[var(--k-d9c8ff)]">حد الاقتراض (بضمان عقاراتك)</span>
                <span className="text-[16px] font-black leading-none text-[var(--k-ffdf6b)]">{fmt(engine.loanLimit(me.idx))}</span>
                <Button variant="gold" disabled={!engine.canManage} title={engine.canManage ? undefined : 'متاح في دورك قبل رمي النرد'} onClick={() => engine.takeLoan(me.idx, engine.loanLimit(me.idx))} className="!px-3 !py-1 !text-[12px]">اقترض</Button>
                <span className="text-[length:var(--g-fs-9-5)] font-bold text-[var(--k-d9c8ff)]">فايدة {LOAN_INTEREST_PCT}% كل لفة · بيتسدد تلقائي لما يكفي</span>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 items-center justify-center rounded-xl bg-[var(--g-white-10)] px-2 text-center text-[11px] font-bold leading-snug text-[var(--k-d9c8ff)]">محتاج عقارات غير مرهونة ومخلّصة الأقساط عشان تقترض</div>
            )}
          </BankStation>
          {/* الرهن العقاري والمباني */}
          <BankStation staff={BANK_STAFF.mortgage} scroll>
            {mine.length === 0 && (
              <p className="rounded-xl bg-[var(--g-white-10)] p-3 text-center text-[12px] font-bold leading-relaxed text-[var(--k-d9c8ff)]">لسه ما تملكش عقارات. لما تشتري عقار، هتلاقي هنا الرهن وفك الرهن وبيع المباني.</p>
            )}
            {mine.map((k) => {
              const t = engine.board[k]; const st = s.props[k];
              const g = t.group ? GROUPS[t.group] : null;
              const groupClear = t.group ? engine.groupTiles(t.group).every((x) => (s.props[x.i]?.level ?? 0) === 0) : true;
              const ownerValue = engine.rentOf(k);
              return (
                <div key={k} id={`bank-row-${k}`} className="rounded-xl bg-[var(--g-light-92)] px-1.5 py-1 text-[var(--c-ink)] shadow-[0_2px_4px_rgba(0,0,0,.35)]" style={focus === k ? { boxShadow: `inset 0 0 0 2.5px ${g?.color ?? 'var(--c-violet2)'}` } : undefined}>
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: g?.color ?? 'var(--c-violet2)' }} />
                    <span className="min-w-0 truncate leading-[1.5] text-[12px] font-black">{t.name}</span>
                    <span className="shrink-0 text-[9px] font-bold text-[var(--c-violet)]">{LEVEL_NAMES[st.level]}{st.mortgaged ? ' · مرهون' : ''}{st.debt ? ` · أقساط ${st.debt.left}` : ''}</span>
                    <span className="mr-auto shrink-0 text-[10.5px] font-black" style={{ color: legibleOn(g?.dark ?? '#5b3aa8', '#ecebef') }}>{fmt(ownerValue)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    {st.mortgaged ? (
                      <Button variant="gold" disabled={me.money < engine.unmortgageCost(k)} onClick={() => engine.unmortgage(k)} className="w-full !px-2 !py-0.5 !text-[10.5px]">فك الرهن {fmt(engine.unmortgageCost(k))}</Button>
                    ) : (
                      st.level === 0 && groupClear && !st.debt && (
                        <Button variant="dark" disabled={!engine.canManage} title={engine.canManage ? undefined : 'متاح في دورك قبل رمي النرد'} onClick={() => engine.mortgage(k)} className="w-full !px-2 !py-0.5 !text-[10.5px]">ارهن بـ {fmt(engine.mortgageValue(k))}</Button>
                      )
                    )}
                    {engine.canSellBuilding(me.idx, k) && (
                      <Button variant="dark" disabled={!engine.canManage} title={engine.canManage ? undefined : 'متاح في دورك قبل رمي النرد'} onClick={() => engine.sellBuilding(k)} className="w-full !px-2 !py-0.5 !text-[10.5px]">بيع {LEVEL_NAMES[st.level]} {fmt(engine.buildingSaleValue(k))}</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </BankStation>
          {/* التقسيط */}
          <BankStation staff={BANK_STAFF.install} scroll>
            <div className="rounded-xl bg-[var(--g-white-10)] px-2 py-1 text-center text-[11px] font-bold text-[var(--k-d9c8ff)]">مقدم 30% + 4 أقساط (إجمالي 110% من السعر)</div>
            {!engine.settings.installments && <div className="rounded-xl bg-[var(--g-white-10)] px-2 py-2 text-center text-[12px] font-bold text-[var(--k-d9c8ff)]">التقسيط مقفول من إعدادات الماتش</div>}
            {engine.settings.installments && mine.filter((k) => s.props[k].debt).length === 0 && (
              <div className="rounded-xl bg-[var(--g-white-10)] px-2 py-3 text-center text-[12px] font-bold leading-relaxed text-[var(--k-d9c8ff)]">مفيش أقساط شغالة. اشتري عقار بزرار «بالتقسيط» وهتلاقيه هنا.</div>
            )}
            {engine.settings.installments && mine.filter((k) => s.props[k].debt).map((k) => {
              const st = s.props[k]; const total = st.debt!.left * st.debt!.amount;
              return (
                <div key={k} className="flex items-center gap-2 rounded-xl bg-[var(--k-fff6d9)] px-2 py-1.5 text-[var(--c-ink)] shadow-[0_2px_4px_rgba(0,0,0,.35)]">
                  <span className="min-w-0 truncate leading-[1.5] text-[12.5px] font-black">{engine.board[k].name}</span>
                  <span className="text-[11px] font-bold text-[var(--k-96550a)]">باقي {st.debt!.left} أقساط · {fmt(st.debt!.amount)} للقسط</span>
                  <span className="mr-auto" />
                  <Button variant="gold" disabled={!engine.canManage || me.money < total} title={engine.canManage ? undefined : 'متاح في دورك قبل رمي النرد'} onClick={() => engine.payoffDebt(k)} className="!px-2 !py-0.5 !text-[10.5px]">سداد مبكر {fmt(total)}</Button>
                </div>
              );
            })}
          </BankStation>
        </div>
      </div>
  );
  return portrait ? <PortraitDialog maxH={780}>{inner}</PortraitDialog> : <Dialog dw={780} dh={460} z={39}>{inner}</Dialog>;
}
