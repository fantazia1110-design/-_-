import { useEffect, useRef, useState } from 'react';
import type { CardDef, LegendDef } from '../game/data';

/* كشف الكارت السينمائي (WebGL): شريط للفلوس والفواتير، كوم كروت للعيلة والبيت والصحة.
   لو الجهاز بطيء أو مفيش WebGL بنكمل على طول للكارت العادي. */
export function Reel3D({ card, onDone }: { card: CardDef | LegendDef; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stop = useRef<null | (() => void)>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    let alive = true;
    const cv = ref.current!;
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    import('../reel3d/run.js').then(({ playReveal, modeOf }) => {
      if (!alive) return;
      playReveal({ canvas: cv, cardId: card.id, deck: card.deck, mode: card.deck === 'legend' ? 'deck' : modeOf((card as CardDef).cat), width: w, height: h, onEnd: () => { if (alive) onDone(); }, onFirstFrame: () => { if (alive) setLive(true); } })
        .then((s: () => void) => { stop.current = s; if (!alive) s(); });
    }).catch(() => onDone());
    return () => { alive = false; stop.current?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, card.deck]);
  /* مفيش شاشة تجهيز خالص: اللوحة تفضل ظاهرة لحد أول فريم، وبعدين الكشف يظهر بتلاشي سريع */
  return (
    <div className={`absolute inset-0 z-[35] transition-opacity duration-300 ${live ? 'bg-black opacity-100' : 'pointer-events-none bg-transparent opacity-0'}`} onClick={() => stop.current?.()}>
      <canvas ref={ref} className="h-full w-full" />
    </div>
  );
}
