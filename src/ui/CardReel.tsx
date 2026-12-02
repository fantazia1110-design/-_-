/**
 * CardReel — شاشة سحب الكارت المستقلة.
 * كروت بتعدي بسرعة جدًا ومبلورة، داخلة من اليمين والشمال بالتبادل،
 * والكارت المسحوب بيثبت في النص لوحده — مفيش شريط بيعرض كل الكروت.
 */
import { useEffect, useMemo, useState } from 'react';
import { CARDS, CARD_CATS } from '../game/data';
import type { CardDef } from '../game/data';

const CW = 108, CH = 148;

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
      style={{ width: CW, height: CH, background: 'linear-gradient(165deg,#1d1826,#0e0b16)', borderColor: cat.color, boxShadow: glow ? `0 8px 0 rgba(10,5,50,.5), 0 0 30px 6px ${cat.color}` : `0 6px 0 rgba(10,5,50,.45), 0 0 12px ${cat.color}55` }}
    >
      <span className="text-[34px] leading-none" style={{ filter: `drop-shadow(0 0 6px ${cat.color})` }}>{c.icon}</span>
      <span className="text-[11px] font-black leading-tight" style={{ color: cat.bright }} dir="rtl">{c.title}</span>
    </div>
  );
}

/* كارت عدّة بسرعة: بيدخل من طرف واحد مبلور وبيوقف لحظة في النص */
function Flyer({ c, dir, k }: { c: CardDef; dir: 1 | -1; k: number }) {
  return (
    <div key={k} className="absolute left-1/2 top-1/2" style={{ animation: `reel-fly-${dir > 0 ? 'r' : 'l'} .38s cubic-bezier(.16,.6,.3,1) both` }}>
      <Mini c={c} />
    </div>
  );
}

export function CardReel({ card, onDone }: { card: CardDef; onDone: () => void }) {
  const chance = card.deck === 'chance';
  const accent = CARD_CATS[card.cat].color;
  const deep = CARD_CATS[card.cat].deep;
  /* كروت العدّة: عينة عشوائية صغيرة من نفس المجموعة — مش كل الكروت */
  const flyers = useMemo(() => shuffle(CARDS.filter((c) => c.deck === card.deck && c.id !== card.id)).slice(0, 9), [card]);
  const [step, setStep] = useState(0);       // أي كارت عدّة ظاهر دلوقتي
  const [land, setLand] = useState(false);   // الكارت المسحوب ثبت
  useEffect(() => {
    const iv = setInterval(() => setStep((x) => x + 1), 120);
    const stop = setTimeout(() => { clearInterval(iv); setLand(true); }, flyers.length * 120 + 90);
    const done = setTimeout(onDone, flyers.length * 120 + 1600);
    return () => { clearInterval(iv); clearTimeout(stop); clearTimeout(done); };
  }, [flyers.length, onDone]);
  return (
    <div className="a-fade absolute inset-0 z-[35] overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 55%, ${deep} 0%, color-mix(in srgb, ${deep} 45%, #000) 55%, #0a0418 100%)` }}>
      {/* أشعة دوارة خفيفة */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${accent}14 0deg 6deg, transparent 6deg 18deg)`, maskImage: 'radial-gradient(circle,#000 0%,transparent 60%)', WebkitMaskImage: 'radial-gradient(circle,#000 0%,transparent 60%)', animation: 'legend-rays 16s linear infinite' }} />
      {/* العنوان */}
      <div className="absolute left-1/2 top-[12%] -translate-x-1/2 rounded-full bg-black/35 px-6 py-1.5 text-lg font-black text-white ring-1 ring-white/20 a-pop" dir="rtl">
        {chance ? '🃏 سحب إشعار…' : '🦅 ختم النسر بيلف…'}
      </div>
      {/* كروت العدّة السريعة المبلورة — بالتبادل من اليمين والشمال */}
      {!land && step < flyers.length && <Flyer k={step} c={flyers[step]} dir={step % 2 ? -1 : 1} />}
      {!land && step > 0 && step <= flyers.length && (
        <div className="absolute left-1/2 top-1/2" style={{ animation: `reel-fly-${step % 2 ? 'r' : 'l'} .38s cubic-bezier(.16,.6,.3,1) both`, opacity: .35, filter: 'blur(6px)' }}>
          <Mini c={flyers[step - 1]} />
        </div>
      )}
      {/* الكارت المسحوب بيثبت في النص */}
      {land && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${accent}40, transparent 62%)`, animation: 'legend-glow 2.2s ease-in-out infinite' }} />
          <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: `radial-gradient(circle at 50% 50%, ${accent}55, transparent 45%)`, animation: 'legend-strike .45s ease-out both' }} />
          <div className="absolute left-1/2 top-1/2 z-[2]" style={{ animation: 'reel-land .55s cubic-bezier(.18,.9,.3,1.25) both' }}>
            <Mini c={card} glow />
          </div>
          <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 rounded-full px-6 py-2 text-xl font-black a-pop" dir="rtl" style={{ background: accent, color: '#0e0b16', boxShadow: `0 4px 18px ${accent}88`, animationDelay: '.3s' }}>
            {card.icon} {card.title}
          </div>
        </>
      )}
      {/* تعتيم الجوانب */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[16%]" style={{ background: 'linear-gradient(to right, rgba(5,2,16,.9), transparent)' }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[16%]" style={{ background: 'linear-gradient(to left, rgba(5,2,16,.9), transparent)' }} />
    </div>
  );
}
