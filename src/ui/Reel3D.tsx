import { useEffect, useRef, useState } from 'react';
import type { CardDef, LegendDef } from '../game/data';

/* كشف الكارت السينمائي (WebGL): شريط للفلوس والفواتير، كوم كروت للعيلة والبيت والصحة.
   لو الجهاز بطيء أو مفيش WebGL بنكمل على طول للكارت العادي.
   الكومبوننت بيفضل مركّب طول الماتش عشان الكانفاس يتسخّن قبل أول كشف. */
export function Reel3D({ card, onDone }: { card: CardDef | LegendDef | null; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stop = useRef<null | (() => void)>(null);
  const mod = useRef<null | { prewarm: Function; playReveal: Function; modeOf: Function }>(null);
  const [live, setLive] = useState(false);
  const [prep, setPrep] = useState(false);

  /* تسخين في وقت الـidle: مفيش حركة شغالة، والكانفاس مخفي */
  useEffect(() => {
    let alive = true;
    const cv = ref.current;
    if (!cv) return;
    const idle = (cb: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 2500 }) : setTimeout(cb, 500));
    idle(() => {
      import('../reel3d/run.js').then((m) => {
        if (!alive) return;
        mod.current = m as never;
        m.prewarm({ canvas: cv, width: cv.clientWidth || window.innerWidth, height: cv.clientHeight || window.innerHeight }).catch(() => {});
      }).catch(() => {});
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!card) { setLive(false); setPrep(false); return; }
    let alive = true;
    const cv = ref.current!;
    setPrep(true);
    const go = (m: { playReveal: Function; modeOf: Function }) => {
      if (!alive) return;
      const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
      m.playReveal({ canvas: cv, cardId: card.id, deck: card.deck, mode: card.deck === 'legend' ? 'deck' : m.modeOf((card as CardDef).cat), width: w, height: h,
        onEnd: () => { if (alive) { setLive(false); setPrep(false); onDone(); } },
        onFirstFrame: () => { if (alive) { setLive(true); setPrep(false); } } })
        .then((s: () => void) => { stop.current = s; if (!alive) s(); });
    };
    if (mod.current) go(mod.current as never);
    else import('../reel3d/run.js').then((m) => { mod.current = m as never; go(m as never); }).catch(() => onDone());
    return () => { alive = false; stop.current?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id, card?.deck]);

  return (
    <>
      <div className={`absolute inset-0 z-[35] transition-opacity duration-300 ${live ? 'bg-black opacity-100' : 'pointer-events-none bg-transparent opacity-0'}`} onClick={() => stop.current?.()}>
        <canvas ref={ref} className="h-full w-full" />
      </div>
      {/* تجهيز قصير: البرامج والشيدرات بتتعمل هنا، قبل ما الحركة تبدأ. مفيش شغل في نص الأنيميشن */}
      {prep && <div className="pointer-events-none absolute inset-0 z-[34] grid place-items-center">
        <div className="rounded-full bg-black/45 px-4 py-1.5 text-sm font-black text-white/85 ring-1 ring-white/20" dir="rtl">بنجهّز الكارت…</div>
      </div>}
    </>
  );
}
