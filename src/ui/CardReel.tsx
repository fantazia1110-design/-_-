/**
 * CardReel — شاشة سحب الكارت المستقلة (زي شاشة النرد بالظبط).
 * شريط كروت بيلف أفقيًا ويقف ببطء على الكارت المسحوب، وسط إضاءة وأشعة.
 * يظهر لكروت الأحداث/الأختام فقط — الأسطورية ليها سينمائها الخاص.
 */
import { useEffect, useMemo, useState } from 'react';
import { CARDS, CARD_CATS } from '../game/data';
import type { CardDef } from '../game/data';
import { useStage } from './kit';

const CW = 96, GAP = 12, N = 26, TARGET = N - 3;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function Mini({ c, dim }: { c: CardDef; dim: boolean }) {
  const cat = CARD_CATS[c.cat];
  return (
    <div
      className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-[3px] px-1 text-center"
      style={{ width: CW, height: 128, background: 'linear-gradient(165deg,#1d1826,#0e0b16)', borderColor: cat.color, opacity: dim ? 0.55 : 1, boxShadow: `0 6px 0 rgba(10,5,50,.45), 0 0 ${dim ? 0 : 14}px ${cat.color}66` }}
    >
      <span className="text-[30px] leading-none" style={{ filter: `drop-shadow(0 0 6px ${cat.color})` }}>{c.icon}</span>
      <span className="text-[10.5px] font-black leading-tight" style={{ color: cat.bright }} dir="rtl">{c.title}</span>
    </div>
  );
}

export function CardReel({ card, onDone }: { card: CardDef; onDone: () => void }) {
  const { w } = useStage();
  const chance = card.deck === 'chance';
  const accent = CARD_CATS[card.cat].color;
  const deep = CARD_CATS[card.cat].deep;
  const deck = useMemo(() => shuffle(CARDS.filter((c) => c.deck === card.deck && c.id !== card.id)), [card]);
  const strip = useMemo(() => {
    const arr: CardDef[] = [];
    for (let i = 0; i < N; i++) arr.push(deck[i % deck.length]);
    arr[TARGET] = card;
    return arr;
  }, [deck, card]);
  const [go, setGo] = useState(false);
  const [land, setLand] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setGo(true), 70);
    const t2 = setTimeout(() => setLand(true), 2080);
    const t3 = setTimeout(onDone, 2650);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);
  const x0 = w / 2 - CW / 2;
  const x1 = w / 2 - CW / 2 - TARGET * (CW + GAP);
  return (
    <div className="a-fade absolute inset-0 z-[35] overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 55%, ${deep} 0%, color-mix(in srgb, ${deep} 45%, #000) 55%, #0a0418 100%)` }}>
      {/* أشعة دوارة خلف الشريط */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${accent}18 0deg 6deg, transparent 6deg 18deg)`, maskImage: 'radial-gradient(circle,#000 0%,transparent 60%)', WebkitMaskImage: 'radial-gradient(circle,#000 0%,transparent 60%)', animation: 'legend-rays 16s linear infinite' }} />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${accent}30, transparent 62%)` }} />
      {/* العنوان */}
      <div className="absolute left-1/2 top-[12%] -translate-x-1/2 rounded-full bg-black/35 px-6 py-1.5 text-lg font-black text-white ring-1 ring-white/20 a-pop" dir="rtl">
        {chance ? '🃏 سحب إشعار…' : '🦅 ختم النسر بيلف…'}
      </div>
      {/* الشريط */}
      <div className="absolute left-0 top-1/2 flex" style={{ gap: GAP, transform: `translate(${go ? x1 : x0}px, -50%)`, transition: go ? 'transform 2s cubic-bezier(.12,.8,.22,1)' : 'none' }}>
        {strip.map((c, i) => <Mini key={`${c.id}-${i}`} c={c} dim={i !== TARGET} />)}
      </div>
      {/* إطار التوقف المضيء */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[20px]" style={{ width: CW + 16, height: 144, border: `3px solid ${accent}`, boxShadow: `0 0 24px 4px ${accent}88, inset 0 0 18px ${accent}44`, opacity: land ? 1 : 0.35, transform: `translate(-50%,-50%) scale(${land ? 1.06 : 1})`, transition: 'all .45s cubic-bezier(.2,.9,.3,1.3)' }} />
      {/* وميض لحظة الوقوف */}
      {land && <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: `radial-gradient(circle at 50% 50%, ${accent}55, transparent 45%)`, animation: 'legend-strike .45s ease-out both' }} />}
      {/* اسم الكارت الموقوف */}
      {land && (
        <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2 rounded-full px-6 py-2 text-xl font-black a-pop" dir="rtl" style={{ background: accent, color: '#0e0b16', boxShadow: `0 4px 18px ${accent}88` }}>
          {card.icon} {card.title}
        </div>
      )}
      {/* تعتيم الجوانب عشان التركيز في النص */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[18%]" style={{ background: 'linear-gradient(to right, rgba(5,2,16,.9), transparent)' }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[18%]" style={{ background: 'linear-gradient(to left, rgba(5,2,16,.9), transparent)' }} />
    </div>
  );
}
