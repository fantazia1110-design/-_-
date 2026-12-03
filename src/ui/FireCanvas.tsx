import { useEffect, useRef } from 'react';

/* نار حقيقية للكروت الأسطورية: لقطة نار فيديو حقيقية على خلفية سوداء (فيديو واحد مشترك) بتترسم screen على كانفس لكل كارت ظاهر (أقصى 4)،
   شعلة من تحت + شعلتين على جناب الميدالية + شرار حاد. لو الفيديو ما اشتغلش: جسيمات 2D ناعمة. */
const GW = 420, GH = 630;
type Inst = { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; vis: boolean; seed: number };
const insts = new Set<Inst>();
let raf = 0;
/* احتياطي 2D: نفخات نار ناعمة additive حوالين الميدالية ومن تحت */
function draw2D(i: Inst, t: number) {
  const c = i.ctx, W = i.cv.width, H = i.cv.height; c.clearRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  const puff = (x: number, y: number, r: number, a: number, hot: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,${200 + hot * 50},${100 + hot * 120},${a})`); g.addColorStop(.4, `rgba(255,${110 + hot * 40},20,${a * .6})`); g.addColorStop(1, 'rgba(160,20,0,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let k = 0; k < 34; k++) {
    const ph = ((t * (.5 + (k % 5) * .12) + k * .37 + i.seed) % 1);
    const ang = -Math.PI * (0.05 + 0.9 * ((k * 0.618) % 1));
    const rr = (0.19 + ph * 0.15) * H, cx = W / 2 + Math.cos(ang) * rr * 0.9 + Math.sin(t * 3 + k) * 4, cy = H * 0.41 + Math.sin(ang) * rr;
    puff(cx, cy, (0.07 + (1 - ph) * 0.05) * H, (1 - ph) * .55, 1 - ph);
  }
  for (let k = 0; k < 12; k++) {
    const ph = ((t * .7 + k * .29 + i.seed) % 1);
    puff(W * (0.05 + 0.9 * ((k * 0.381) % 1)), H * (1 - 0.0) - ph * H * 0.16, W * .09, (1 - ph) * .4, 1 - ph);
  }
  c.globalCompositeOperation = 'source-over';
}

let vid: HTMLVideoElement | null = null; let vidOK = false;
function getVid() {
  if (vid || typeof document === 'undefined') return vid;
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  v.src = `${import.meta.env.BASE_URL}fire/flame.mp4`;
  v.addEventListener('loadeddata', () => { vidOK = true; kick(); });
  v.addEventListener('error', () => { vidOK = false; });
  document.body.appendChild(v); vid = v; v.play().catch(() => {});
  return v;
}
(window as any).__fireSeek = (t: number) => new Promise<void>((res) => {
  const v = getVid(); if (!v) return res();
  const go = () => { v.pause(); const tt = t % (v.duration || 9); if (Math.abs(v.currentTime - tt) < 0.001) return res(); v.addEventListener('seeked', () => res(), { once: true }); v.currentTime = tt; };
  if (v.readyState >= 2) go(); else v.addEventListener('loadeddata', go, { once: true });
});
const tmp = typeof document !== 'undefined' ? document.createElement('canvas') : null;
/* الفيديو (560x480) بيتقص ويتماسك: رِكَب تحت + عمودين جنب الميدالية + شرار */
function drawVideo(i: Inst, T: number) {
  const c = i.ctx, W = i.cv.width, H = i.cv.height, v = vid!;
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  if (!tmp) return;
  c.globalCompositeOperation = 'lighter';
  const off = (i.seed * 0.37) % 1;       // كل كارت بيبص على جزء مختلف من الفيديو
  // طوق شعل حوالين الميدالية (النص العلوي + الجناب)، كل شعلة متجهة للخارج
  const cx = W / 2, cy = H * 0.41, R = H * 0.19;
  const pw = W * 0.26, ph = W * 0.225;
  const N = 13;
  for (let k = 0; k < N; k++) {
    const ang = -Math.PI * (0.02 + 0.96 * (k / (N - 1)));          // من اليمين لفوق لحد الشمال
    const side = Math.abs(Math.cos(ang));
    c.save(); c.translate(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); c.rotate(ang + Math.PI / 2);
    const sx = 30 + ((off * 200 + k * 97) % 240);
    const scale = 0.85 + 0.35 * Math.sin(T * 1.7 + k * 1.9) * 0.3 + (1 - side) * 0.15;
    tmp.width = Math.ceil(pw); tmp.height = Math.ceil(ph); const t = tmp.getContext('2d')!;
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, pw, ph);
    t.drawImage(v, sx, 40, 260, 400, 0, 0, pw, ph);
    t.globalCompositeOperation = 'destination-in';
    const gy = t.createLinearGradient(0, 0, 0, ph); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(.35, 'rgba(0,0,0,1)'); gy.addColorStop(.85, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = gy; t.fillRect(0, 0, pw, ph);
    const gx = t.createLinearGradient(0, 0, pw, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(.3, 'rgba(0,0,0,1)'); gx.addColorStop(.7, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = gx; t.fillRect(0, 0, pw, ph);
    c.scale(scale, scale); c.globalAlpha = 0.92;
    c.drawImage(tmp, -pw / 2, -ph * 0.88);
    c.restore(); c.globalAlpha = 1;
  }
  // رِكَب تحت: واطي وعريض (تحت الوصف)
  const bh = H * 0.10;
  tmp.width = W; tmp.height = Math.ceil(bh); { const t = tmp.getContext('2d')!;
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, bh); t.drawImage(v, 0, 110, 560, 370, 0, 0, W, bh * 1.0);
    t.globalCompositeOperation = 'destination-in'; const g = t.createLinearGradient(0, 0, 0, bh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,1)'); t.fillStyle = g; t.fillRect(0, 0, W, bh); }
  c.drawImage(tmp, 0, H - bh);
  // تدرّج ألوان: نميل الأزرق/السيان لبرتقالي
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,120,20,.34)'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  // شرار حاد
  for (let k = 0; k < 26; k++) {
    const ph = (T * (0.18 + (k % 6) * 0.05) + k * 0.173 + i.seed) % 1;
    const x = W * (0.08 + 0.84 * ((k * 0.6180339) % 1)) + Math.sin(T * 2 + k * 2.1) * W * 0.025;
    const y = H * (0.98 - ph * 0.78); const a = Math.sin(Math.PI * Math.min(1, ph * 1.15)) * (0.5 + (k % 3) * 0.2);
    const r = (0.8 + (k % 4) * 0.55) * (W / 256);
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, `rgba(255,240,190,${a})`); g.addColorStop(.35, `rgba(255,160,50,${a * .8})`); g.addColorStop(1, 'rgba(255,80,0,0)');
    c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  // النص (مرسوم في الصورة): النار "ورا" النص، بنقص منها مناطق العنوان والوصف والزر والشارة بحواف ناعمة
  c.globalCompositeOperation = 'destination-out';
  const band = (y0: number, y1: number, x0 = 0.05, x1 = 0.95, f = 0.022) => {
    const g = c.createLinearGradient(0, H * (y0 - f), 0, H * (y1 + f));
    const a = f / (y1 - y0 + 2 * f);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(a, 'rgba(0,0,0,1)'); g.addColorStop(1 - a, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(W * x0, H * (y0 - f), W * (x1 - x0), H * (y1 - y0 + 2 * f));
  };
  band(0.595, 0.80, 0.0, 1.0); band(0.815, 0.895, 0.1, 0.9); band(0.065, 0.125, 0.22, 0.78, 0.015);
  c.globalCompositeOperation = 'lighter';
  c.globalCompositeOperation = 'source-over';
}

function loop() {
  raf = 0;
  const act = [...insts].filter((i) => i.vis).slice(0, 4);
  if (!act.length) return;
  const v = getVid();
  const T = (window as any).__fireT ?? performance.now() / 1000;
  const live = vidOK && v && v.readyState >= 2;
  if (live && v!.paused && (window as any).__fireT == null) v!.play().catch(() => {});
  for (const i of act) { if (live) drawVideo(i, T); else draw2D(i, T); }
  raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

export function LegendFlames({ hueDeg = 0, small = false, text }: { color?: string; hueDeg?: number; small?: boolean; text?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext('2d')!;
    const inst: Inst = { cv, ctx, vis: true, seed: Math.random() };
    insts.add(inst); kick();
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { inst.vis = es[es.length - 1].isIntersecting; if (inst.vis) kick(); }) : null;
    io?.observe(cv);
    return () => { insts.delete(inst); io?.disconnect(); };
  }, []);
  return (<>
    {text && (
      <div className="pointer-events-none absolute" style={{ zIndex: 4, left: '9%', right: '9%', top: '72.4%', height: '11%', containerType: 'inline-size', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div dir="rtl" style={{ fontSize: '4.35cqw', lineHeight: 1.45, fontWeight: 600, color: '#e3dfd2', textAlign: 'center', textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>{text}</div>
      </div>
    )}
    <div aria-hidden className="pointer-events-none absolute" style={{ zIndex: 5, inset: '3.2% 3.4% 3.2% 3.4%', borderRadius: small ? 9 : 14, overflow: 'hidden' }}>
      <canvas ref={ref} width={small ? 210 : GW} height={small ? 315 : GH} className="h-full w-full" style={hueDeg ? { mixBlendMode: 'screen', filter: `hue-rotate(${hueDeg}deg)` } : { mixBlendMode: 'screen' }} />
    </div>
  </>);
}
