import { useEffect, useState, useSyncExternalStore } from 'react';
import { Character } from '../art/Characters';
import { FlagBadge } from '../art/Flags';
import { Board, BH, BW } from '../ui/Board';
import { AuctionDialog, BuildDialog, BuyDialog, CardDialog, DiceOverlay, InspectDialog, ResultsDialog } from '../ui/Popups';
import { Avatar, Coin, Toasts, useStage } from '../ui/kit';
import { VoiceControl } from '../ui/VoiceControl';
import { Engine } from '../game/engine';
import type { Settings } from '../game/engine';
import { GROUPS, LEVEL_NAMES, charOf, fmt } from '../game/data';
import { isMuted, setMuted, sfx } from '../game/sfx';

export function Match({ settings, onExit, onRestart }: { settings: Settings; onExit: () => void; onRestart: () => void }) {
  const [engine, setEngine] = useState<Engine | null>(null);
  useEffect(() => {
    const e = new Engine(settings);
    setEngine(e);
    e.start();
    return () => e.stop();
  }, [settings]);
  if (!engine) return null;
  return <MatchView engine={engine} onExit={onExit} onRestart={onRestart} />;
}

function SidePanel({ engine, onTile }: { engine: Engine; onTile: (i: number) => void }) {
  const s = engine.s;
  const me = engine.human;
  const c = charOf(me.id);
  const rank = engine.ranking().indexOf(me.idx) + 1;
  const mine = engine.ownedTiles(me.idx);
  const mood = s.mood[me.idx] ?? 'idle';
  return (
    <div className="flex h-full min-h-0 flex-col gap-2" dir="rtl">
      <div className="relative overflow-hidden rounded-3xl p-3 shadow-[0_6px_0_rgba(0,0,0,.3)]" style={{ background: `linear-gradient(150deg, ${c.color}, ${c.dark})` }}>
        <span className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-white/15" />
        <div className="relative flex items-center gap-2">
          <div className="shrink-0"><Character id={me.id} mood={mood} size={84} /></div>
          <div className="min-w-0 leading-tight">
            <div className="text-xs font-bold text-white/80">{engine.mode === 'local' ? 'صاحب الدور' : engine.mode === 'online' ? 'لاعبك (أونلاين)' : 'لاعبك'}</div>
            <div className="font-display text-[26px] font-extrabold">{me.name}</div>
            <div className="flex items-center gap-1 text-sm font-black text-[#fff2a8]"><Coin size={16} />{fmt(me.money)}</div>
            <div className="mt-0.5 inline-block rounded-full bg-black/25 px-2 text-xs font-black">المركز {rank} من {s.players.length}</div>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-black">
              <FlagBadge id={engine.country.id} size={18} title={`علم ${engine.country.nameAr}`} />
              {engine.country.nameAr} · {engine.country.currency.symbol}
            </div>
            <div className="mt-1.5"><VoiceControl showPreview /></div>
          </div>
        </div>
      </div>
      <div className="min-h-0 shrink-0 rounded-2xl bg-white/10 p-2 ring-1 ring-white/15">
        <div className="mb-1 flex items-center justify-between text-xs font-black text-white/80"><span>عقاراتي</span><span>{mine.length}</span></div>
        {mine.length === 0 ? (
          <div className="py-1 text-center text-xs font-bold text-white/50">لسه ما اشتريتش حاجة</div>
        ) : (
          <div className="flex max-h-[92px] flex-wrap gap-1 overflow-y-auto scroll-y">
            {mine.map((k) => (
              <button key={k} onClick={() => onTile(k)} className="flex items-center gap-1 rounded-lg bg-white px-1.5 py-0.5 text-[11px] font-black text-[#1b1147]" style={{ borderRight: `5px solid ${GROUPS[engine.board[k].group!].color}` }}>
                {engine.board[k].name}{s.props[k].level > 0 && <span className="text-[10px] text-[#6a3df0]">{LEVEL_NAMES[s.props[k].level]}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-black/25 p-2 ring-1 ring-white/10">
        <div className="mb-1 text-xs font-black text-white/70">آخر الأحداث</div>
        <div className="flex h-[calc(100%-1.25rem)] flex-col gap-1 overflow-y-auto scroll-y pr-0.5">
          {s.log.slice(0, 14).map((l) => (
            <div key={l.id} className="rounded-lg px-2 py-1 text-[11px] font-bold leading-snug" style={{ background: l.kind === 'good' ? 'rgba(46,200,100,.25)' : l.kind === 'bad' ? 'rgba(240,70,90,.28)' : l.kind === 'warn' ? 'rgba(250,170,30,.25)' : 'rgba(255,255,255,.1)' }}>{l.text}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MatchView({ engine, onExit, onRestart }: { engine: Engine; onExit: () => void; onRestart: () => void }) {
  useSyncExternalStore(engine.subscribe, engine.getVersion);
  const { w, h } = useStage();
  const s = engine.s;
  const [inspect, setInspect] = useState<number | null>(null);
  const [muted, setM] = useState(isMuted());
  const [confirmExit, setConfirmExit] = useState(false);

  const pad = 10;
  const ratio = BW / BH;
  const availW = w - pad * 2;
  const availH = h - pad * 2;
  const sideTarget = Math.max(190, Math.min(270, w * 0.2));
  const noSide = Math.min(availW, availH * ratio);
  const withSide = Math.min(availW - sideTarget - pad, availH * ratio);
  const useSide = w >= 640 && withSide >= noSide * 0.88;
  const bw = useSide ? withSide : noSide;
  const k = bw / BW;
  const bh = bw / ratio;
  const sideW = useSide ? Math.min(sideTarget + 40, availW - bw - pad) : 0;

  const banner = s.banner ? s.players[s.banner.idx] : null;
  const modalOpen = !!s.popup || !!s.auction || !!s.card || s.showDice || s.phase === 'over';

  return (
    <div className="bg-felt relative h-full w-full overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center" dir="rtl" style={{ gap: pad }}>
        {useSide && (
          <div style={{ width: sideW, height: bh }} className="shrink-0">
            <SidePanel engine={engine} onTile={setInspect} />
          </div>
        )}
        <div style={{ width: bw, height: bh }} className="relative shrink-0">
          <div dir="ltr" style={{ position: 'absolute', left: 0, top: 0, width: BW, height: BH, transform: `scale(${k})`, transformOrigin: '0 0' }}>
            <Board
              engine={engine}
              muted={muted}
              onTile={(i) => { sfx.click(); setInspect(i); }}
              onSound={() => { setMuted(!muted); setM(!muted); if (muted) sfx.click(); }}
              onExit={() => setConfirmExit(true)}
            />
          </div>
        </div>
      </div>

      <Toasts items={s.toasts} />
      {banner && !modalOpen && (
        <div key={s.banner!.id} className="pointer-events-none absolute left-1/2 top-[44%] z-30 -translate-x-1/2" dir="rtl">
          <div className="a-slide-down flex items-center gap-3 rounded-full px-5 py-2 text-white shadow-2xl ring-4 ring-white/70" style={{ background: `linear-gradient(135deg, ${banner.color}, #3a1aa0)` }}>
            <Avatar id={banner.id} size={44} ring="#fff" />
            <span className="font-display text-[28px] font-extrabold">
              {banner.human ? (banner.label && banner.label !== 'أنت' ? `${banner.label}: ` : 'دورك يا ') : 'دور '}{banner.name}!
            </span>
          </div>
        </div>
      )}

      {s.showDice && <DiceOverlay engine={engine} />}
      {s.popup?.type === 'buy' && <BuyDialog engine={engine} />}
      {s.popup?.type === 'build' && <BuildDialog engine={engine} />}
      {s.auction && <AuctionDialog engine={engine} />}
      {s.card && <CardDialog engine={engine} />}
      {inspect !== null && !s.popup && !s.auction && !s.card && s.phase !== 'over' && <InspectDialog engine={engine} tile={inspect} onClose={() => setInspect(null)} />}
      {s.phase === 'over' && <ResultsDialog engine={engine} onExit={onExit} onRestart={onRestart} />}

      {confirmExit && (
        <div className="a-fade absolute inset-0 z-[70] grid place-items-center bg-black/70 p-4" dir="rtl">
          <div className="a-pop w-[min(380px,92%)] rounded-3xl border-4 border-[#1d2a8a] bg-[#FFF8E8] p-4 text-center text-[#1b1147]">
            <div className="mb-2"><VoiceControl tone="dark" /></div>
            <div className="text-[44px]">🚪</div>
            <h3 className="font-display text-2xl font-extrabold">تخرج من المباراة؟</h3>
            <p className="mt-1 text-sm font-bold text-[#6b5fa3]">التقدم الحالي هيضيع.</p>
            <div className="mt-4 flex gap-3">
              <button onClick={onExit} className="btn-3d flex-1 rounded-2xl bg-gradient-to-b from-[#ff7a7a] to-[#e03545] py-2.5 font-black text-white shadow-[0_5px_0_#9c1626]">اخرج</button>
              <button onClick={() => setConfirmExit(false)} className="btn-3d flex-1 rounded-2xl bg-gradient-to-b from-[#3acb6b] to-[#1d9a45] py-2.5 font-black text-white shadow-[0_5px_0_#0f6a2d]">كمّل لعب</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
