import { useEffect, useRef } from 'react';
import type { CardDef } from '../game/data';

/* كشف الكارت السينمائي (WebGL): شريط للفلوس والفواتير، كوم كروت للعيلة والبيت والصحة.
   لو الجهاز بطيء أو مفيش WebGL بنكمل على طول للكارت العادي. */
export function Reel3D({ card, onDone }: { card: CardDef; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stop = useRef<null | (() => void)>(null);
  useEffect(() => {
    let alive = true;
    const cv = ref.current!;
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    import('../reel3d/run.js').then(({ playReveal, modeOf }) => {
      if (!alive) return;
      playReveal({ canvas: cv, cardId: card.id, mode: modeOf(card.cat), width: w, height: h, onEnd: () => { if (alive) onDone(); } })
        .then((s: () => void) => { stop.current = s; if (!alive) s(); });
    }).catch(() => onDone());
    return () => { alive = false; stop.current?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);
  return (
    <div className="absolute inset-0 z-[35] bg-black" onClick={() => stop.current?.()}>
      <canvas ref={ref} className="h-full w-full" />
    </div>
  );
}
