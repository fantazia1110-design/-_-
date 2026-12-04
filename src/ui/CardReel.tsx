/**
 * CardReel — شاشة سحب الكارت المستقلة.
 * شريط كروت كتير بيعدي بسرعة جدًا ومبلور، كارت ورا كارت،
 * وبيبطئ في الآخر لحد ما الكارت المسحوب يقف في النص ويلمع.
 */
import { useEffect, useMemo, useState } from 'react';
import { CARDS, CARD_CATS } from '../game/data';
import type { CardDef } from '../game/data';
import { useStage } from './kit';

const CW = 100, GAP = 14, N = 17, TARGET = 8;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function Mini({ c, glow }: { c: CardDef; glow?: boolean }) {
  const cat = CARD_CATS[c.cat];
  return (
    <div
      className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-[3px] px-1 text-center"
      style={{ width: CW, height: 136, background: 'linear-gradient(165deg,var(--k-1d1826),var(--k-0e0b16))', borderColor: cat.color, boxShadow: glow ? `0 8px 0 rgba(10,5,50,.5), 0 0 30px 6px ${cat.color}` : `0 6px 0 rgba(10,5,50,.45), 0 0 12px ${cat.color}55` }}
    >
      <span className="text-[32px] leading-none" style={{ filter: `drop-shadow(0 0 6px ${cat.color})` }}>{c.icon}</span>
      <span className="text-[10.5px] font-black leading-tight" style={{ color: cat.bright }} dir="rtl">{c.title}</span>
    </div>
  );
}

export function CardReel({ card, onDone }: { card: CardDef; onDone: () => void }) {
  const { w } = useStage();
  const chance = card.deck === 'chance';
  const accent = CARD_CATS[card.cat].color;
  const deep = CARD_CATS[card.cat].deep;
  const strip = useMemo(() => {
    const pool = shuffle(CARDS.filter((c) => c.deck === card.deck && c.id !== card.id));
    const arr: CardDef[] = [];
    for (let i = 0; i < N; i++) arr.push(pool[i % pool.length]);
    arr[TARGET] = card; // المسحوب في نص الشريط — كروت على يمينه وشماله
    return arr;
  }, [card]);
  const [go, setGo] = useState(false);
  const [land, setLand] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setGo(true), 60);
    const t2 = setTimeout(() => setLand(true), 1750);
    const t3 = setTimeout(onDone, 3050);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);
  const x0 = w + 40;                                  // الشريط كله بره يمين الشاشة
  const x1 = w / 2 - CW / 2 - TARGET * (CW + GAP);    // الكارت الأخير في النص
  return (
    <div className="a-fade absolute inset-0 z-[35] overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 55%, ${deep} 0%, color-mix(in srgb, ${deep} 45%, var(--c-black)) 55%, var(--k-0a0418) 100%)` }}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${accent}14 0deg 6deg, transparent 6deg 18deg)`, maskImage: 'radial-gradient(circle,var(--c-black) 0%,transparent 60%)', WebkitMaskImage: 'radial-gradient(circle,var(--c-black) 0%,transparent 60%)', animation: 'legend-rays 16s linear infinite' }} />
      <div className="absolute left-1/2 top-[12%] -translate-x-1/2 rounded-full bg-black/35 px-6 py-1.5 text-lg font-black text-white ring-1 ring-white/20 a-pop" dir="rtl">
        {chance ? '🃏 سحب إشعار…' : '⚖️ المحكمة بتلف…'}
      </div>
      {/* الشريط السريع المبلور — كروت كتير ورا بعض */}
      <div
        className="absolute left-0 top-1/2 flex"
        style={{
          gap: GAP,
          transform: `translate(${go ? x1 : x0}px, -50%)`,
          transition: go ? 'transform 1.65s cubic-bezier(.08,.72,.16,1)' : 'none',
          filter: land ? 'none' : 'blur(2.5px)',
          transitionProperty: 'transform, filter',
          transitionDuration: go ? '1.65s, .5s' : '0s, 0s',
          transitionTimingFunction: 'cubic-bezier(.08,.72,.16,1), ease',
          transitionDelay: '0s, 1.25s',
        }}
      >
        {strip.map((c, i) => (
          <div key={`${c.id}-${i}`} style={{
            ...(i === TARGET && land ? { animation: 'reel-land-pop .5s cubic-bezier(.18,.9,.3,1.25) both' } : {}),
            ...(i !== TARGET && land ? { opacity: 0.45, transition: 'opacity .4s ease' } : {}),
          }}>
            <Mini c={c} glow={i === TARGET && land} />
          </div>
        ))}
      </div>
      {/* إطار التوقف المضيء */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[20px]" style={{ width: CW + 16, height: 152, border: `3px solid ${accent}`, boxShadow: `0 0 24px 4px ${accent}88, inset 0 0 18px ${accent}44`, opacity: land ? 1 : 0, transition: 'opacity .35s ease' }} />
      {land && <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: `radial-gradient(circle at 50% 50%, ${accent}55, transparent 45%)`, animation: 'legend-strike .45s ease-out both' }} />}
      {land && (
        <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 rounded-full px-6 py-2 text-xl font-black a-pop" dir="rtl" style={{ background: accent, color: 'var(--k-0e0b16)', boxShadow: `0 4px 18px ${accent}88`, animationDelay: '.25s' }}>
          {card.icon} {card.title}
        </div>
      )}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[16%]" style={{ background: 'linear-gradient(to right, rgba(5,2,16,.9), transparent)' }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[16%]" style={{ background: 'linear-gradient(to left, rgba(5,2,16,.9), transparent)' }} />
    </div>
  );
}
