import { isMine } from '../game/seat';
import { skinOf } from '../game/palette';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RemoteEngine, diffSfx } from '../game/remote';
import type { RemoteAction } from '../game/engine';
import type { State as EngineState } from '../game/engine';
import { Character } from '../art/Characters';
import { FlagBadge } from '../art/Flags';
import { Board, MyCardsDialog, boardSize, tileWidthFor } from '../ui/Board';
import { AuctionDialog, BuildDialog, BuyDialog, CardDialog, DiceOverlay, InspectDialog, JailDialog, ResultsDialog, TradeDialog, TradeOfferDialog , BankDialog, LegendFlames } from '../ui/Popups';
import { Avatar, Coin, Toasts, useStage } from '../ui/kit';
import { AutoFitText } from '../ui/AutoFit';
import { Reel3D } from '../ui/Reel3D';
import { VoiceToggleButton } from '../ui/VoiceControl';
import { SettingsScreen } from './Settings';
import { PlacePhoto } from '../ui/PlacePhoto';
import { Engine } from '../game/engine';
import type { Settings } from '../game/engine';
import { GROUPS, LEGEND_COLORS, LEVEL_NAMES, LEGEND_CARDS, RARITY_META, charOf, fmt, rarityOf } from '../game/data';
import { cardFaceUrl } from '../reel3d/face';
import { byId } from '../reel3d/cards';
import { voice } from '../game/voice';
import { isMuted, setMuted, sfx } from '../game/sfx';

export interface MatchRemote {
  /** هذا الجهاز هو المضيف (بيشغّل المحرك ويبث اللقطات) */
  host: boolean;
  /** مقعد اللاعب على هذا الجهاز */
  seat: number;
  /** إرسال أكشن للمضيف (ضيف) */
  push: (a: RemoteAction) => void;
  /** بث لقطة حالة (مضيف) */
  pushState?: (s: EngineState) => void;
  /** استقبال أكشنات الضيوف (مضيف) */
  watchActions?: (cb: (seat: number, a: RemoteAction) => void) => () => void;
  /** آخر لقطة مستلمة (ضيف) */
  state: EngineState | null;
  /** مضيف: هل صاحب المقعد غايب (مفيش نبضة حضور)؟ المضيف بيلعب عنه رمية/رفض تلقائي */
  isAbsent?: (seat: number) => boolean;
  /** الخصم/المضيف خرج أو انقطع */
  opponentGone?: boolean;
}

/** شاشة انتظار دور لاعب آخر (أونلاين) */
function WaitTurn({ what, name }: { what: string; name: string }) {
  return (
    <div className="absolute inset-0 z-[42] grid place-items-center bg-black/45" dir="rtl">
      <div className="a-pop rounded-3xl bg-[var(--k-1d1826)] px-6 py-4 text-center ring-2 ring-white/25">
        <div className="text-[15px] font-black text-white/85">{what}</div>
        <div className="mt-1 font-display text-[24px] font-extrabold text-[var(--c-gold)]">⏳ {name} بيلعب…</div>
      </div>
    </div>
  );
}

export function Match({ settings, onExit, onRestart, onGameOver, remote }: { settings: Settings; onExit: () => void; onRestart: () => void; onGameOver?: (won: boolean) => void; remote?: MatchRemote }) {
  const overFired = useRef(false);
  const [engine, setEngine] = useState<Engine | null>(null);
  useEffect(() => {
    const e = remote && !remote.host ? new RemoteEngine(settings, remote) : new Engine(settings);
    setEngine(e);
    e.start();
    return () => e.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, remote?.host]);

  /* ضيف: تطبيق لقطات المضيف + أصوات من فروق الحالة */
  const prevSnap = useRef<EngineState | null>(null);
  useEffect(() => {
    if (!remote || remote.host || !remote.state || !engine) return;
    diffSfx(prevSnap.current, remote.state, sfx);
    prevSnap.current = remote.state;
    (engine as RemoteEngine).applySnapshot(remote.state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote?.state, engine]);

  /* مضيف: قفل مقعدي + استقبال أكشنات الضيوف وتنفيذها */
  useEffect(() => {
    if (!remote?.host || !engine) return;
    engine.lockSeat(remote.seat);
    if (!remote.watchActions) return;
    return remote.watchActions((seat, a) => { engine.applyRemote(seat, a); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote?.host, engine]);

  /* مضيف: لو صاحب الدور غايب، العب عنه تلقائي عشان المباراة ما تقفش */
  useEffect(() => {
    if (!remote?.host || !remote.isAbsent || !engine) return;
    const t = setInterval(() => {
      const st = engine.s; const seat = st.players[st.turn]?.idx;
      if (seat === undefined || seat === remote.seat || !remote.isAbsent!(seat)) return;
      if (st.phase === 'awaitRoll') { engine.applyRemote(seat, { type: 'roll' }); return; }
      const pt = st.popup?.type;
      if (pt === 'buy') engine.applyRemote(seat, { type: 'declineBuy' });
      else if (pt === 'build') engine.applyRemote(seat, { type: 'declineBuild' });
      else if (pt === 'jail') engine.applyRemote(seat, { type: 'jailRoll' });
      else if (st.card) engine.applyRemote(seat, { type: 'closeCard' });
    }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote?.host, engine]);

  /* مضيف: بث اللقطات بحد أقصى مرة كل 250ms (مع دفعة أخيرة لاحقة) */
  useEffect(() => {
    if (!remote?.host || !remote.pushState || !engine) return;
    let last = 0; let trailing: ReturnType<typeof setTimeout> | null = null;
    const un = engine.subscribe(() => {
      const now = Date.now();
      if (now - last >= 250) { last = now; remote.pushState!(engine.syncSnapshot()); }
      else if (!trailing) {
        trailing = setTimeout(() => { trailing = null; last = Date.now(); remote.pushState!(engine.syncSnapshot()); }, 250 - (now - last));
      }
    });
    return () => { un(); if (trailing) clearTimeout(trailing); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote?.host, engine]);
  useEffect(() => {
    if (engine && engine.s.phase === 'over' && !overFired.current) {
      overFired.current = true;
      onGameOver?.(engine.ranking()[0] === engine.human.idx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, engine?.s.phase]);
  if (!engine) return null;
  return <MatchView engine={engine} onExit={onExit} onRestart={onRestart} remote={remote} />;
}

/* لوحة منسدلة: لاعبك · عقاراتي · الأحداث، تُفتح عند الطلب فقط،
   فيأخذ اللوح كل المساحة المتاحة بدل أن تزاحمه لوحة جانبية ثابتة. */


/* مشعل نار متحرك للزينة */
function Torch() {
  return (
    <svg viewBox="0 0 40 90" className="h-[74px] w-[34px] shrink-0" aria-hidden>
      <defs>
        <radialGradient id="tg-glow" cx="50%" cy="38%" r="50%"><stop offset="0" stopColor="var(--k-ffb347)" stopOpacity=".85" /><stop offset="1" stopColor="var(--k-ff6a00)" stopOpacity="0" /></radialGradient>
        <linearGradient id="tg-stick" x1="0" x2="1"><stop offset="0" stopColor="var(--k-6b3d14)" /><stop offset="1" stopColor="var(--k-a8651f)" /></linearGradient>
      </defs>
      <circle cx="20" cy="26" r="22" fill="url(#tg-glow)" style={{ animation: 'flame-flick2 1.1s ease-in-out infinite', transformOrigin: '20px 40px' }} />
      <path d="M17 88 L15 46 L25 46 L23 88Z" fill="url(#tg-stick)" stroke="var(--c-dark2)" strokeWidth="1.4" />
      <path d="M11 44 L14 36 L26 36 L29 44Z" fill="var(--k-3a3a48)" stroke="var(--c-dark3)" strokeWidth="1.4" />
      <g style={{ animation: 'flame-flick .7s ease-in-out infinite', transformOrigin: '20px 38px' }}>
        <path d="M20 4 C26 14 33 20 29 30 C27 36 23 38 20 38 C16 38 12 35 11 30 C9 22 16 16 20 4Z" fill="var(--k-ff6a00)" />
        <path d="M20 12 C24 19 28 23 26 30 C25 34 22 36 20 36 C17 36 14 33 14 30 C13 24 18 20 20 12Z" fill="var(--k-ffb21e)" />
      </g>
      <g style={{ animation: 'flame-flick2 .55s ease-in-out infinite', transformOrigin: '20px 38px' }}>
        <path d="M20 22 C23 27 25 29 24 33 C23 36 21 37 20 37 C18 37 16 35 16 33 C16 29 19 27 20 22Z" fill="var(--k-fff3a8)" />
      </g>
    </svg>
  );
}

function GameDrawer({ engine, onTile, onClose, onTrade }: { engine: Engine; onTile: (i: number) => void; onClose: () => void; onTrade: () => void }) {
  const s = engine.s;
  const me = engine.human;
  const c = charOf(me.id);
  const rank = engine.ranking().indexOf(me.idx) + 1;
  const mine = engine.ownedTiles(me.idx);
  const mood = s.mood[me.idx] ?? 'idle';
  const [tab, setTab] = useState<'me' | 'props' | 'log' | 'cards'>('me');
  const [openCard, setOpenCard] = useState<string | null>(null);

  const tabs: { id: 'me' | 'props' | 'log' | 'cards'; label: string; badge?: number }[] = [
    { id: 'me', label: 'لاعبك' },
    { id: 'props', label: 'عقاراتي', badge: mine.length },
    { id: 'cards', label: 'الكروت الأسطورية' },
    { id: 'log', label: 'الأحداث' },
  ];

  return (
    <div dir="rtl" className="relative flex h-full flex-col bg-[var(--k-241a5e)]">
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <span className="font-display text-[17px] font-extrabold text-white">المعلومات</span>
        <button onClick={onClose} aria-label="إغلاق" className="grid h-7 w-7 place-items-center rounded-full bg-[var(--g-white-15)] text-[15px] font-black text-white">✕</button>
      </div>

      <div className="mx-2 flex gap-1 rounded-xl bg-black/25 p-1">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
            className="flex-1 rounded-lg px-1 py-1.5 text-[11.5px] font-black transition-colors"
            style={{ background: tab === t.id ? 'var(--c-white)' : 'transparent', color: tab === t.id ? 'var(--c-panel2)' : 'rgba(255,255,255,.72)' }}>
            {t.label}{t.badge ? <span className="ms-1 rounded-full bg-[var(--c-violet2)] px-1 text-[9px] text-white">{t.badge}</span> : null}
          </button>
        ))}
      </div>

      <div className="mt-2 min-h-0 flex-1 overflow-y-auto scroll-y px-2 pb-3">
        {tab === 'me' && (
          <div className="rounded-2xl p-2.5 shadow-[0_4px_0_rgba(0,0,0,.28)]" style={{ background: `linear-gradient(150deg, ${c.color}, ${c.dark})` }}>
            <div className="flex items-center gap-2">
              <div className="shrink-0"><Character id={me.id} mood={mood} size={72} /></div>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] font-bold text-white/80">{engine.mode === 'local' ? 'صاحب الدور' : engine.mode === 'online' ? 'لاعبك (أونلاين)' : 'لاعبك'}</div>
                <AutoFitText text={me.name} max={22} min={13} weight={800} className="font-display font-extrabold text-white" />
                {me.label && me.label !== 'أنت' && me.label !== me.name ? <AutoFitText text={`✏️ ${me.label}`} max={11} min={8} className="font-black text-white/85" /> : null}
                <div className="flex items-center gap-1 whitespace-nowrap text-[13px] font-black tabular-nums text-[var(--k-fff2a8)]"><Coin size={14} />{fmt(me.money)}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] font-black text-white">
                  <span className="rounded-full bg-black/25 px-1.5">المركز {rank} من {s.players.length}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-1.5">
                    <FlagBadge id={engine.country.id} size={14} title={`علم ${engine.country.nameAr}`} />{engine.country.nameAr}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5"><VoiceToggleButton />
              <button disabled={!engine.canManage} onClick={onTrade} className="rounded-full bg-white px-3 py-1 text-[12px] font-black text-[var(--c-panel)] shadow-[0_3px_0_rgba(0,0,0,.3)] disabled:opacity-40">🤝 تداول</button>
            </div>
          </div>
        )}

        {tab === 'props' && (
          mine.length === 0 ? (
            <div className="py-6 text-center text-[12px] font-bold text-white/50">لسه ما اشتريتش حاجة</div>
          ) : (
            <div className="flex flex-col gap-1">
              {mine.map((k) => {
                const col = GROUPS[engine.board[k].group!].color;
                return (
                  <button
                    key={k}
                    onClick={() => onTile(k)}
                    className="group flex items-center gap-2 rounded-xl bg-white px-1.5 py-1 text-right text-[var(--c-ink)] ring-1 ring-black/5 transition-transform active:translate-y-[1px]"
                    style={{ borderRight: `5px solid ${col}` }}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg" style={{ background: `${col}20` }}>
                      <PlacePhoto countryId={engine.country.id} tile={k} boxRatio={1} zoom={1} className="h-9 w-9" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-black leading-tight">{engine.board[k].name}</span>
                      <span className="block truncate text-[10px] font-bold text-[var(--c-violet)]">
                        {LEVEL_NAMES[s.props[k].level]} · إيجار {fmt(engine.rentOf(k))}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-black text-white" style={{ background: col }}>
                      {s.props[k].level > 0 ? '★'.repeat(Math.min(s.props[k].level, 5)) : '-'}
                    </span>
                  </button>
                );
              })}
            </div>
          )
        )}

        {tab === 'cards' && (
          <div className="overflow-hidden rounded-[24px] border-[3px] border-[var(--c-gold-deep)] bg-[var(--k-0c0a14)] shadow-[0_8px_0_rgba(10,5,50,.5)]">
            <div className="relative flex items-center justify-center px-3 py-2" style={{ background: 'linear-gradient(135deg,var(--k-3a2a08),var(--k-8a6200) 45%,var(--c-gold-deep))' }}>
              <span className="relative font-display text-[22px] font-extrabold text-[var(--c-dark3)]">الكروت الأسطورية</span>
            </div>
            <div className="flex items-end justify-between gap-2 px-3 pt-2">
              <Torch />
              <div className="pb-1 text-center text-[14px] font-extrabold leading-snug text-white" dir="rtl">
                الكروت الأسطورية بتظهر بنسبة 6% بدل أي كارت عادي، وكل كارت بأثر ضخم يقلب الماتش.
              </div>
              <Torch />
            </div>
            <div className="grid grid-cols-3 gap-2 p-2.5">
              {LEGEND_CARDS.map((c) => {
                const rmc = RARITY_META[rarityOf(c.id)].color;
                const face = cardFaceUrl(byId(c.id, 'legend') ?? { id: c.id, deck: 'legend', icon: c.icon, title: c.title, text: c.text, val: '', r: 'gold' }, 2, rmc);
                return (
                  <button key={c.id} onClick={() => setOpenCard(c.id)} aria-label={c.title} className="relative overflow-hidden rounded-xl bg-black text-start ring-1 transition active:scale-95" style={{ boxShadow: `inset 0 0 0 1px ${rmc}66` }}>
                    <img src={face} alt={c.title} className="h-auto w-full select-none" draggable={false} loading="lazy" />
                    <LegendFlames color={rmc} hueDeg={RARITY_META[rarityOf(c.id)].hue - 35} small />
                    <div className="pointer-events-none absolute inset-0" style={{ background: rmc, mixBlendMode: 'hue' }} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'log' && (
          s.log.length === 0 ? (
            <div className="py-6 text-center text-[12px] font-bold text-white/50">مفيش أحداث لسه</div>
          ) : (
            <div className="flex flex-col gap-1">
              {s.log.slice(0, 40).map((l) => (
                <div key={l.id} className="rounded-lg px-2 py-1 text-[11.5px] font-bold leading-snug text-white"
                  style={{ background: l.kind === 'good' ? 'rgba(46,200,100,.28)' : l.kind === 'bad' ? 'rgba(240,70,90,.3)' : l.kind === 'warn' ? 'rgba(250,170,30,.28)' : 'rgba(255,255,255,.12)' }}>{l.text}</div>
              ))}
            </div>
          )
        )}
      </div>
      {openCard && (() => {
        const lc = LEGEND_CARDS.find((x) => x.id === openCard);
        if (!lc) return null;
        const col = RARITY_META[rarityOf(lc.id)].color;
        const face = cardFaceUrl(byId(lc.id, 'legend') ?? { id: lc.id, deck: 'legend', icon: lc.icon, title: lc.title, text: lc.text, val: '', r: 'gold' }, 2, col);
        return (
          <div className="a-fade absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/90 p-3" onClick={() => setOpenCard(null)}>
            <div className="relative flex min-h-0 flex-1 rounded-2xl"><img src={face} alt={lc.title} className="min-h-0 w-auto max-w-full select-none rounded-2xl object-contain" style={{ boxShadow: `0 0 0 2px ${col}, 0 0 30px 6px ${col}66` }} draggable={false} /><LegendFlames color={col} hueDeg={RARITY_META[rarityOf(lc.id)].hue - 35} /><div className="pointer-events-none absolute inset-0 rounded-2xl" style={{ background: col, mixBlendMode: 'hue' }} /></div>
            <div className="max-w-full text-center text-[14px] font-bold leading-snug text-white" dir="rtl"><span className="font-display text-[18px] font-extrabold" style={{ color: col }}>{lc.title}</span>، {lc.text}</div>
            <button className="rounded-full bg-white px-5 py-1 text-[13px] font-black text-[var(--c-panel2)]">رجوع ✕</button>
          </div>
        );
      })()}
    </div>
  );
}

function MatchView({ engine, onExit, onRestart, remote }: { engine: Engine; onExit: () => void; onRestart: () => void; remote?: MatchRemote }) {
  useSyncExternalStore(engine.subscribe, engine.getVersion);
  const { w, h } = useStage();
  const s = engine.s;
  /* أونلاين: حوارات الدور تفاعلية بس في دور مقعدي، غير كده شاشة انتظار */
  const iAct = !remote || s.players[s.turn]?.idx === remote.seat;
  const turnName = s.players[s.turn]?.name ?? '';
  const [inspect, setInspect] = useState<number | null>(null);
  const [muted, setM] = useState(isMuted());
  useEffect(() => { if (isMuted()) voice.setMuted(true); }, []);
  const [confirmExit, setConfirmExit] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  /** هل فتح الإعدادات هو اللي وقّف اللعبة (عشان الرجوع يستأنف بس لو احنا اللي وقفنا) */
  const prefsPaused = useRef(false);
  const [jailHidden, setJailHidden] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);
  const [bank, setBank] = useState<{ open: boolean; tile: number | null }>({ open: false, tile: null });
  useEffect(() => { if (s.popup?.type !== 'jail') setJailHidden(false); }, [s.popup?.type]);
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* المتصفح قد يرفض، نتجاهل بهدوء */ }
  };

  /* اللوح يأخذ كل المساحة: لا لوحة جانبية ثابتة (صاحب الدور/عقاراتي/الأحداث
     انتقلت إلى لوحة منسدلة تُفتح بزر واحد)، والحشو صغير ليكبر اللوح. */
  const pad = 8;
  const tx = tileWidthFor(w, h);          // 120 على العريض · 100 على الضيق
  const { BW, BH } = boardSize(tx);
  const ratio = BW / BH;
  const availW = w - pad * 2;
  const availH = h - pad * 2;
  const bw = Math.min(availW, availH * ratio);
  const k = bw / BW;
  const bh = bw / ratio;

  const banner = s.banner ? s.players[s.banner.idx] : null;
  const jailMin = s.popup?.type === 'jail' && jailHidden;
  const [reelId, setReelId] = useState<number | null>(null);
  useEffect(() => {
    const c = s.card;
    setReelId(c ? c.id : null); /* الأسطورية كمان بتتكشف ثلاثية الأبعاد زي باقي الكروت */
  }, [s.card?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const modalOpen = (!!s.popup && !jailMin) || !!s.auction || !!s.card || s.showDice || s.phase === 'over';

  /* أي نافذة بيفتحها اللاعب (تداول قبل الإرسال، بنك/رهن، تفاصيل عقار، قائمة، خروج) توقّف اللعبة كلها وتكمّل عند الإغلاق.
     نوافذ سير اللعب (شراء، مزاد، كروت، نرد) والتفاوض الجاري مع البوت بتشتغل عادي. */
  const userWin = !modalOpen && !s.trade && (tradeOpen || cardsOpen || bank.open || inspect !== null || drawer || prefsOpen || confirmExit);
  const winPaused = useRef(false);
  useEffect(() => {
    if (userWin && !winPaused.current) winPaused.current = engine.quietPause();
    else if (!userWin && winPaused.current) { winPaused.current = false; engine.resume(); }
  }, [userWin]); // eslint-disable-line react-hooks/exhaustive-deps
  const hideBar = modalOpen || tradeOpen || cardsOpen || !!s.trade || drawer || prefsOpen || inspect !== null || confirmExit || bank.open;
  const toolbar = (() => {
    const base = 'relative after:absolute after:-inset-x-1 after:-inset-y-5 after:content-[\'\'] flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-[var(--k-d9cff2)] bg-[var(--k-f3f0ff)] px-3 text-[13px] font-black text-[var(--c-panel2)] shadow-[0_3px_0_var(--k-cdbff0)] transition-colors hover:bg-white active:translate-y-[1px] active:shadow-none disabled:opacity-45';
    const ic = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
    const mine = engine.ownedTiles(engine.human.idx).length;
    const heldN = (engine.human.held ?? []).length;
    return (
      <div dir="rtl" className={`flex flex-wrap items-center gap-2 ${hideBar ? 'pointer-events-none invisible' : ''}`}>
        <button disabled={!engine.canManage || tradeOpen || (!!remote && !remote.host)} onClick={() => setTradeOpen(true)} title="تداول مع لاعب (قبل رمي النرد)"
          className={`${base} !border-[var(--k-4a22c4)] !bg-gradient-to-b !from-[var(--k-8a63ff)] !to-[var(--c-violet2)] !text-white !shadow-[0_2px_0_var(--k-3b1ca0)]`}>
          <svg {...ic}><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></svg>تداول
        </button>
        <button onClick={() => setCardsOpen(true)} data-testid="my-cards-btn" title="كروتي: كروت اللاعب الحالي الأسطورية بس" className={base}>
          <svg {...ic}><rect x="5" y="3" width="12" height="17" rx="2.5" /><path d="M9 7h4M9 11h4" /><path d="M19 7v12a2 2 0 0 1-2 2" /></svg>كروتي
          {heldN > 0 && <span className="grid h-[15px] min-w-[15px] place-items-center rounded-full bg-[var(--c-gold)] px-0.5 text-[9px] font-black leading-none text-[var(--c-brown)]">{heldN}</span>}
        </button>
        <button onClick={() => setDrawer(true)} title="لاعبك · عقاراتي · الأحداث" className={base}>
          <svg {...ic}><path d="M4 6h16M4 12h16M4 18h16" /></svg>القائمة
          {mine > 0 && <span className="grid h-[15px] min-w-[15px] place-items-center rounded-full bg-[var(--c-violet2)] px-0.5 text-[9px] font-black leading-none text-white">{mine}</span>}
        </button>
        <button onClick={() => { setDrawer(false); prefsPaused.current = engine.quietPause(); setPrefsOpen(true); }} title="الإعدادات: الصوت · السرعة · الحركات" className={base}>
          <svg {...ic}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>الإعدادات
        </button>
        <button onClick={toggleFull} title={full ? 'خروج من ملء الشاشة' : 'ملء الشاشة: اللوح يكبر'} className={base}>
          {full ? <svg {...ic}><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg> : <svg {...ic}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>}{full ? 'تصغير' : 'ملء الشاشة'}
        </button>
      </div>
    );
  })();

  return (
    <div className={`bg-felt relative h-full w-full overflow-hidden ${s.paused && !userWin ? 'game-paused' : ''}`}>
      <div className="absolute inset-0 flex items-center justify-center" dir="rtl">
        <div style={{ width: bw, height: bh }} className="relative shrink-0">
          <div dir="ltr" style={{ position: 'absolute', left: 0, top: 0, width: BW, height: BH, transform: `scale(${k})`, transformOrigin: '0 0' }}>
            <Board
              engine={engine}
              muted={muted}
              onTile={(i) => { sfx.click(); if (engine.board[i]?.kind === 'club') { setBank({ open: true, tile: null }); return; } setInspect(i); }}
              onSound={() => { setMuted(!muted); voice.setMuted(!muted); setM(!muted); if (muted) sfx.click(); }}
              onExit={() => setConfirmExit(true)}
              tx={tx}
              k={k}
              toolbar={toolbar}
            onBank={() => setBank({ open: true, tile: null })}
            />
          </div>
        </div>
      </div>

      {/* شريط عائم: زر المعلومات + عدد عقاراتي */}
      {prefsOpen && (
        <div className="absolute inset-0 z-[60]">
          <SettingsScreen onBack={() => { setPrefsOpen(false); if (prefsPaused.current) { prefsPaused.current = false; engine.resume(); } }} />
        </div>
      )}

      {drawer && (
        <>
          <div className="absolute inset-0 z-40 bg-black/55" onClick={() => setDrawer(false)} aria-hidden />
          <div className="absolute inset-y-0 right-0 z-50 w-[min(540px,94%)] shadow-2xl">
            <GameDrawer engine={engine} onTile={(i) => { setInspect(i); setDrawer(false); }} onClose={() => setDrawer(false)} onTrade={() => { setTradeOpen(true); setDrawer(false); }} />
          </div>
        </>
      )}

      {/* مكان واحد ثابت لكل الإشعارات: وسط اللوحة الوسطى، فوق الرسمة، من غير ما يغطي أي بلاطة أو زرار */}
      <div className="pointer-events-none absolute left-[66.8%] top-[24%] z-[36] flex w-[min(43%,520px)] -translate-x-1/2 flex-col items-center gap-2" dir="rtl">
        {banner && !modalOpen && (
          <div key={s.banner!.id} className="a-slide-down th-keep flex items-center gap-2.5 rounded-2xl px-4 py-1.5 text-white shadow-xl ring-[3px] ring-white/80" style={{ background: `linear-gradient(135deg, ${skinOf(banner.color).dark}, ${skinOf(banner.color).deep})`, color: skinOf(banner.color).inkOnDeep }}>
            <Avatar id={banner.id} color={banner.color} size={34} />
            <span className="font-display text-[22px] font-extrabold leading-tight">
              {isMine(engine, banner) ? (banner.label && banner.label !== 'أنت' && banner.label !== banner.name ? `${banner.label}: ` : 'دورك يا ') : 'دور '}{banner.name}!
            </span>
          </div>
        )}
        {!s.showDice && !s.card && <Toasts items={s.toasts} compact={h < 500} />}
      </div>
      {s.showDice && <DiceOverlay engine={engine} />}
      {cardsOpen && !modalOpen && <MyCardsDialog engine={engine} onClose={() => setCardsOpen(false)} />}
      {s.popup?.type === 'buy' && (iAct ? <BuyDialog engine={engine} /> : <WaitTurn what="قرار شراء" name={turnName} />)}
      {s.popup?.type === 'trade' && <TradeOfferDialog engine={engine} />}
      {(tradeOpen || s.trade) && !s.popup && (!remote || remote.host) && <TradeDialog engine={engine} onClose={() => setTradeOpen(false)} />}
      {s.popup?.type === 'build' && (iAct ? <BuildDialog engine={engine} /> : <WaitTurn what="قرار بناء" name={turnName} />)}
      {s.popup?.type === 'jail' && !jailHidden && (iAct ? <JailDialog engine={engine} onManage={() => setJailHidden(true)} /> : <WaitTurn what="محبوس" name={turnName} />)}
      {jailMin && (
        <button onClick={() => setJailHidden(false)} className="absolute bottom-3 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--c-red)] px-5 py-2 text-[15px] font-black text-white shadow-[0_4px_0_var(--k-8a1424)] ring-2 ring-white" dir="rtl">⛓️ رجوع لقرار السجن</button>
      )}
      {s.auction && <AuctionDialog engine={engine} />}
      <Reel3D card={reelId !== null && s.card && reelId === s.card.id ? (s.card.card as import('../game/data').CardDef) : null} onDone={() => setReelId(null)} />
      {s.card && reelId !== s.card.id && <CardDialog engine={engine} spectator={!iAct || !engine.s.players[engine.s.turn]?.human} />}
      {inspect !== null && (!s.popup || jailMin) && !s.auction && !s.card && s.phase !== 'over' && <InspectDialog engine={engine} tile={inspect} onClose={() => setInspect(null)} onBank={(t) => setBank({ open: true, tile: t })} />}
      {bank.open && s.phase !== 'over' && <BankDialog engine={engine} focus={bank.tile} onClose={() => setBank({ open: false, tile: null })} />}
      {s.phase === 'over' && <ResultsDialog engine={engine} onExit={onExit} onRestart={onRestart} />}

      {confirmExit && (
        <div className="a-fade absolute inset-0 z-[70] grid place-items-center bg-black/70 p-4" dir="rtl">
          <div className="a-pop w-[min(380px,92%)] rounded-3xl border-4 border-[var(--c-panel)] bg-[var(--c-cream)] p-4 text-center text-[var(--c-ink)]">
            <div className="mb-2"><VoiceToggleButton /></div>
            <div className="text-[44px]">🚪</div>
            <h3 className="font-display text-2xl font-extrabold">تخرج من المباراة؟</h3>
            <p className="mt-1 text-sm font-bold text-[var(--c-violet)]">متقلقش، المباراة بتتحفظ وتقدر تكملها من نفس اللحظة.</p>
            <div className="mt-4 flex gap-3">
              <button onClick={onExit} className="btn-3d flex-1 rounded-2xl bg-gradient-to-b from-[var(--k-ff7a7a)] to-[var(--k-e03545)] py-2.5 font-black text-white shadow-[0_5px_0_var(--k-9c1626)]">اخرج</button>
              <button onClick={() => setConfirmExit(false)} className="btn-3d flex-1 rounded-2xl bg-gradient-to-b from-[var(--k-3acb6b)] to-[var(--k-1d9a45)] py-2.5 font-black text-white shadow-[0_5px_0_var(--k-0f6a2d)]">كمّل لعب</button>
            </div>
          </div>
        </div>
      )}

      {remote?.opponentGone && s.phase !== 'over' && (
        <div className="a-fade absolute inset-0 z-[95] grid place-items-center bg-[var(--k-0c0520)]/92" dir="rtl">
          <div className="a-pop flex w-[min(380px,90%)] flex-col items-center gap-3 rounded-[30px] border-[5px] border-[var(--c-gold2)] bg-gradient-to-b from-[var(--k-4a22c4)] to-[var(--k-2a1180)] p-6 text-center text-white">
            <div className="text-[56px] leading-none">🚪</div>
            <h3 className="font-display text-[28px] font-extrabold">الخصم خرج من المباراة</h3>
            <p className="text-[14px] font-bold text-white/80">لو رجع هتكملوا، ولو مرجعش تقدر تخرج.</p>
            <button onClick={onExit} className="btn-3d w-full rounded-2xl bg-gradient-to-b from-[var(--k-ff7a7a)] to-[var(--k-e03545)] py-3 text-[20px] font-black text-white">اخرج</button>
          </div>
        </div>
      )}

      {s.paused && !prefsOpen && !userWin && (
        <div className="pause-ui a-fade absolute inset-0 z-[90] grid place-items-center bg-[var(--k-0c0520)]/92" dir="rtl">
          <div className="a-pop flex w-[min(380px,90%)] flex-col items-center gap-3 rounded-[30px] border-[5px] border-[var(--c-gold2)] bg-gradient-to-b from-[var(--k-4a22c4)] to-[var(--k-2a1180)] p-6 text-center text-white shadow-[0_10px_0_rgba(0,0,0,.4)]">
            <div className="text-[56px] leading-none">⏸</div>
            <h3 className="font-display text-[30px] font-extrabold">اللعبة متوقفة</h3>
            <p className="text-[14px] font-bold text-white/80">العدّادات والمزاد والصوت واقفين مكانهم، وهيكملوا من نفس النقطة.</p>
            <button onClick={() => engine.resume()} className="btn-3d w-full rounded-2xl bg-gradient-to-b from-[var(--k-ffd45e)] to-[var(--k-e5a000)] py-3 text-[20px] font-black text-[var(--c-brown)] shadow-[0_5px_0_var(--k-9a6a00)]">▶ استئناف</button>
          </div>
        </div>
      )}
    </div>
  );
}
