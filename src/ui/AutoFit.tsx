import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

/* نص يصغّر خطه تلقائيًا بقياس حقيقي (canvas) عشان يبان كامل في سطر واحد،
   ولو وصل لأصغر حجم ولسه أطول من المساحة بيلفّ على سطرين بدل ما يتقصّ. */
export function AutoFitText({ text, max = 20, min = 11, weight = 900, className, style, title }: {
  text: string; max?: number; min?: number; weight?: number; className?: string; style?: CSSProperties; title?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<{ fs: number; wrap: boolean }>({ fs: max, wrap: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cv = document.createElement('canvas').getContext('2d');
    const compute = () => {
      const w = el.clientWidth;
      if (!w || !cv) return;
      const family = getComputedStyle(el).fontFamily || 'sans-serif';
      let fs = max;
      cv.font = `${weight} ${fs}px ${family}`;
      while (fs > min && cv.measureText(text).width > w) {
        fs = Math.max(min, fs - 0.5);
        cv.font = `${weight} ${fs}px ${family}`;
      }
      const wrap = cv.measureText(text).width > w;
      setFit((prev) => (prev.fs === fs && prev.wrap === wrap ? prev : { fs, wrap }));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, max, min, weight]);
  return (
    <span
      ref={ref}
      dir="rtl"
      title={title ?? text}
      className={className}
      style={{
        display: 'block',
        minWidth: 0,
        maxWidth: '100%',
        ...style,
        fontSize: fit.fs,
        whiteSpace: fit.wrap ? 'normal' : 'nowrap',
        overflowWrap: fit.wrap ? 'anywhere' : undefined,
        lineHeight: fit.wrap ? 1.15 : undefined,
      }}
    >
      {text}
    </span>
  );
}
