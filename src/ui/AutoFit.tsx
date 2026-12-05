import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

/* نص يصغّر خطه تلقائيًا بقياس حقيقي (canvas) عشان يبان كامل في سطر واحد،
   ولو وصل لأصغر حجم ولسه أطول من المساحة بيلفّ على سطرين بدل ما يتقصّ. */
export function AutoFitText({ text, max = 20, min = 11, weight = 900, className, style, title, lines }: {
  text: string; max?: number; min?: number; weight?: number; className?: string; style?: CSSProperties; title?: string; lines?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<{ fs: number; wrap: boolean }>({ fs: max, wrap: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    /* القياس من الـDOM نفسه (مش canvas): نفس الخط المحمّل ونفس عرض الصندوق بالظبط،
       فالنتيجة مطابقة لللي بيترسم ومفيش نص بيخرج برة الصندوق */
    const compute = () => {
      const w = el.clientWidth;
      if (!w) return;
      const prevWS = el.style.whiteSpace, prevFS = el.style.fontSize;
      el.style.whiteSpace = 'nowrap';
      let fs = max;
      el.style.fontSize = `${fs}px`;
      let guard = 0;
      while (fs > min && el.scrollWidth > w + 0.5 && guard++ < 120) {
        fs = Math.max(min, fs - 0.5);
        el.style.fontSize = `${fs}px`;
      }
      const wrap = el.scrollWidth > w + 0.5;
      el.style.whiteSpace = prevWS;
      el.style.fontSize = prevFS;
      setFit((prev) => (prev.fs === fs && prev.wrap === wrap ? prev : { fs, wrap }));
    };
    compute();
    /* إعادة قياس بعد ما الخطوط والليّاوت يستقروا — القياس الأول بييجي أحيانًا قبل تحميل الخط فيطلع أكبر من اللازم */
    const raf = requestAnimationFrame(compute);
    const t1 = setTimeout(compute, 120);
    let alive = true;
    (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready?.then(() => { if (alive) compute(); });
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(t1); ro.disconnect(); };
  }, [text, max, min, weight]);
  return (
    <span
      ref={ref}
      dir="rtl"
      title={title ?? text}
      className={className}
      style={{
        display: fit.wrap && lines ? '-webkit-box' : 'block',
        minWidth: 0,
        maxWidth: '100%',
        ...style,
        fontSize: fit.fs,
        whiteSpace: fit.wrap ? 'normal' : 'nowrap',
        overflowWrap: fit.wrap ? 'anywhere' : undefined,
        lineHeight: fit.wrap ? 1.12 : undefined,
        ...(fit.wrap && lines ? { WebkitLineClamp: lines, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' } : {}),
      }}
    >
      {text}
    </span>
  );
}
