/**
 * CardReel — شاشة سحب الكارت (النسخة الفاخرة).
 * شريط بيجري بسرعة عالية ويبطئ تك-تك-تك زي ماكينة الحظ،
 * الكارت المسحوب يقف في النص بنعومة مع ارتداد خفيف، ويترفع ويلمع
 * مع شرارات ذهبية وإطار بيترسم حواليه. حركة rAF بستين فريم.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CARDS, CARD_CATS } from '../game/data';
import type { CardDef } from '../game/data';
import { useStage } from './kit';

const CW = 104, GAP = 18, N = 21, TARGET = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function Mini({ c, hot }: { c: CardDef; hot?: boolean }) {
  const cat = CARD_CATS[c.cat];
  return (
    <div
      className="flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-[20px] border-[3px] px-1 text-center"
      style={{
        width: CW, height: 142,
        background: 'linear-gradient(165deg,#221c2e,#0e0b16)',
        borderColor: hot ? cat.bright : `${cat.color}88`,
        boxShadow: hot
          ? `0 10px 0 rgba(8,4,40,.55), 0 0 34px 8px ${cat.color}, inset 0 0 18px ${cat.color}33`
          : `0 8px 0 rgba(8,4,40,.5), 0 0 14px ${cat.color}44`,
        transform: hot ? 'translateY(-12px) scale(1.14)' : undefined,
        transition: 'transform .45s cubic-bezier(.2,.9,.3,1.4), box-shadow .4s ease, border-color .4s ease',
      }}
    >
      <span className="text-[36px] leading-none" style={{ filter: `drop-shadow(0 0 8px ${cat.color})` }}>{c.icon}</span>
      <span className="text-[11px] font-black leading-tight" style={{ color: cat.bright }} dir="rtl">{c.title}</span>
    </div>
  );
}

/* تخفيفات الحركة */
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
const easeOutBack = (t: number) => { const c = 1.70158 * 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export function CardReel({ card, onDone }: { card: CardDef; onDone: () => void }) {
  const { w } = useStage();
  const chance = card.deck === 'chance';
  const accent = CARD_CATS[card.cat].color;
  const deep = CARD_CATS[card.cat].deep;
  const strip = useMemo(() => {
    const pool = shuffle(CARDS.filter((c) => c.deck === card.deck && c.id !== card.id));
    const arr: CardDef[] = [];
    for (let i = 0; i < N; i++) arr.push(pool[i % pool.length]);
    arr[TARGET] = card;
    return arr;
  }, [card]);
  const stripRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [phase, setPhase] = useState<'spin' | 'land' | 'glow'>('spin');
  const [tickIdx, setTickIdx] = useState(-1);

  const step = CW + GAP;
  const xStart = w + 60;
  const xEnd = w / 2 - CW / 2 - TARGET * step;
  const xOver = xEnd - step * 0.55; // يعدي الهدف شوية وبعدين يرتد

  useEffect(() => {
    let raf = 0; let dead = false;
    const t0 = performance.now();
    const T_SPIN = 2050;   // نهاية الجري السريع عند نقطة التجاوز
    const T_BACK = 380;    // الارتداد للهدف
    let lastTick = -1; let lastTickAt = 0;
    const frame = (now: number) => {
      if (dead) return;
      const el = stripRef.current;
      const t = now - t0;
      let x: number; let vel: number;
      if (t < T_SPIN) {
        const k = easeOutQuint(Math.min(1, t / T_SPIN));
        x = xStart + (xOver - xStart) * k;
        vel = (1 - k) * 5; // تقريب للبلور
      } else if (t < T_SPIN + T_BACK) {
        const k = easeOutBack((t - T_SPIN) / T_BACK);
        x = xOver + (xEnd - xOver) * k;
        vel = 0;
      } else {
        x = xEnd; vel = 0;
        setPhase((p) => (p === 'spin' ? 'land' : p));
      }
      if (el) {
        el.style.transform = `translate(${x}px, -50%)`;
        el.style.filter = vel > 0.4 ? `blur(${Math.min(5, vel * 1.6)}px)` : 'none';
      }
      /* نبضة "تك" على الكارت اللي في النص أثناء التباطؤ */
      if (vel < 1.2 && vel > 0) {
        const idx = Math.round((w / 2 - CW / 2 - x) / step);
        if (idx !== lastTick && now - lastTickAt > 110 && idx >= 0 && idx < N) {
          lastTick = idx; lastTickAt = now;
          setTickIdx(idx);
          setTimeout(() => setTickIdx((c) => (c === idx ? -1 : c)), 130);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const tGlow = setTimeout(() => setPhase('glow'), T_SPIN + T_BACK + 250);
    const tDone = setTimeout(onDone, T_SPIN + T_BACK + 1450);
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(tGlow); clearTimeout(tDone); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDone, w]);

  return (
    <div className="a-fade absolute inset-0 z-[35] overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 58%, ${deep} 0%, color-mix(in srgb, ${deep} 50%, #000) 52%, #07030f 100%)` }}>
      {/* أشعة هادية فاخرة */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[1000px] w-[1000px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${accent}12 0deg 4deg, transparent 4deg 14deg)`, maskImage: 'radial-gradient(circle,#000 0%,transparent 55%)', WebkitMaskImage: 'radial-gradient(circle,#000 0%,transparent 55%)', animation: 'legend-rays 24s linear infinite', opacity: phase === 'glow' ? 1 : 0.5, transition: 'opacity .8s ease' }} />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${accent}${phase === 'glow' ? '4d' : '26'}, transparent 62%)`, transition: 'all .8s ease' }} />
      {/* العنوان */}
      <div className="absolute left-1/2 top-[11%] -translate-x-1/2 rounded-full bg-black/40 px-7 py-1.5 text-lg font-black text-white ring-1 ring-white/15 a-pop" dir="rtl" style={{ letterSpacing: '.5px' }}>
        {chance ? '🃏 سحب إشعار' : '🦅 ختم النسر'}
      </div>
      {/* مؤشر المنتصف */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-[4] -translate-x-1/2 -translate-y-1/2" style={{ width: 2, height: 190, background: `linear-gradient(to bottom, transparent, ${accent}${phase === 'spin' ? '55' : '00'}, transparent)`, transition: 'all .4s ease' }} />
      {/* الشريط */}
      <div ref={stripRef} className="absolute left-0 top-1/2 flex will-change-transform" style={{ gap: GAP, transform: `translate(${xStart}px, -50%)` }}>
        {strip.map((c, i) => (
          <div
            key={`${c.id}-${i}`}
            ref={(el) => { cardRefs.current[i] = el; }}
            style={i === tickIdx ? { animation: 'reel-tick .13s ease-out both' } : undefined}
          >
            <Mini c={c} hot={i === TARGET && phase !== 'spin'} />
          </div>
        ))}
      </div>
      {/* إطار الفوز بيترسم حوالين الكارت */}
      {phase === 'glow' && (
        <svg className="pointer-events-none absolute left-1/2 top-1/2 z-[5] -translate-x-1/2 -translate-y-1/2" width={CW + 44} height={190} style={{ transform: 'translate(-50%,-56%)' }}>
          <rect x="4" y="4" width={CW + 36} height="182" rx="26" fill="none" stroke={accent} strokeWidth="3.5"
            strokeDasharray="620" strokeDashoffset="620"
            style={{ animation: 'reel-draw .8s ease-out forwards', filter: `drop-shadow(0 0 10px ${accent})` }} />
        </svg>
      )}
      {/* شرارات ذهبية */}
      {phase === 'glow' && Array.from({ length: 14 }).map((_, i) => (
        <span key={i} className="pointer-events-none absolute z-[4] rounded-full" style={{
          left: `calc(50% + ${(i - 6.5) * 22}px)`, top: '58%', width: i % 3 ? 5 : 8, height: i % 3 ? 5 : 8,
          background: i % 2 ? accent : '#FFF6C9', boxShadow: `0 0 8px ${accent}`,
          animation: `reel-spark ${1 + (i % 5) * 0.16}s ${(i % 7) * 0.07}s ease-out both`,
        }} />
      ))}
      {/* وميض الوصول */}
      {phase !== 'spin' && <div className="pointer-events-none absolute inset-0 z-[3]" style={{ background: `radial-gradient(circle at 50% 52%, ${accent}50, transparent 42%)`, animation: 'legend-strike .5s ease-out both' }} />}
      {/* اسم الكارت */}
      {phase === 'glow' && (
        <div className="absolute bottom-[11%] left-1/2 z-[6] -translate-x-1/2 rounded-full px-7 py-2 text-[22px] font-black" dir="rtl" style={{ background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 55%, #fff))`, color: '#0e0b16', boxShadow: `0 6px 24px ${accent}99`, animation: 'reel-title .5s cubic-bezier(.2,.9,.3,1.3) both' }}>
          {card.icon} {card.title}
        </div>
      )}
      {/* تظليل الأطراف */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-[3] w-[15%]" style={{ background: 'linear-gradient(to right, rgba(5,2,14,.92), transparent)' }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-[3] w-[15%]" style={{ background: 'linear-gradient(to left, rgba(5,2,14,.92), transparent)' }} />
    </div>
  );
}
