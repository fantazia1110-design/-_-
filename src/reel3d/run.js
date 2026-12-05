// @ts-nocheck
import { loadFonts } from './common.js';
import { LIVE } from './cards.js';
import { sfx } from '../game/sfx';

const MODS = { deck: () => import('./deck.js') };

/* طابور تفكيك المشاهد: واحد في المرة، وبعد ما العنصر يتشال من الشاشة */
/* قرار خفض الجودة بيتاخد بعد ما الكشف يخلص، مش في نص الحركة:
   تغيير حجم الرندر تارجت في نص الأنيميشن بيعمل هيتش مضمون. فالقرار بيتطبق من الكشف اللي بعده. */
let perfDowngrade = false;
/* استيج دافي بيتنقّل بين الكشوف على نفس الكانفاس: نفس الـcontext، فالبرامج مش بتتكومبايل تاني */
let warm = null;
/* تسخين واحد بس في المرة، وكل كشف بيستناه: لو الكشف جه والتسخين لسه شغال،
   الكشف بيقف يستنى بدل ما يعمل استيج تاني ويدفع التكلفة كلها من جديد. */
let warmJob = null;
const WARM_WAIT_MS = 2500; /* سقف انتظار التسخين: اللعبة تكمّل دايمًا */
export function warmState() { return warmJob ? (warmJob.done ? 'done' : 'running') : 'idle'; }
const disposeQueue = [];
let disposeTimer = null, disposeBusy = false, disposeHooked = false;
function drainDispose() {
  if (disposeBusy) return;
  disposeBusy = true;
  try {
    while (disposeQueue.length) {
      const s = disposeQueue.shift();
      try { s && typeof s.dispose === 'function' && s.dispose(); } catch (e) { /* مشهد اتفكك خلاص */ }
    }
  } finally { disposeBusy = false; }
}
function scheduleDispose() {
  if (!disposeHooked && typeof window !== 'undefined') {
    disposeHooked = true;
    /* لو الصفحة اتقفلت أو اتنقلت، نفضّي الطابور على طول */
    try { window.addEventListener('pagehide', drainDispose); } catch (e) {}
  }
  if (disposeTimer !== null) return;
  const ric = typeof requestIdleCallback === 'function' ? requestIdleCallback : null;
  const fire = () => { if (disposeTimer === null) return; disposeTimer = null; drainDispose(); };
  disposeTimer = ric ? ric(fire, { timeout: 300 }) : setTimeout(fire, 0);
  /* مهلة أمان: لو الـidle callback ما جاش، نفّذ بعد ٢٥٠ms على أي حال */
  setTimeout(() => {
    if (disposeTimer === null) return;
    if (ric) { try { cancelIdleCallback(disposeTimer); } catch (e) {} } else { clearTimeout(disposeTimer); }
    disposeTimer = null;
    drainDispose();
  }, 250);
}
/* الشريط اتشال بقرار المستخدم (١٢/٥): كل الكروت بتتفتح بالكومة */
export const modeOf = () => 'deck';

/* تسخين على الكانفاس الحقيقي وقت الـidle (قبل أي كشف):
   البرامج والشيدرات والـenv map بتتعمل هنا مرة واحدة، وأول فريم في الكشف بيبقى رسم مش تجهيز. */
export function prewarm({ canvas, width, height }) {
  if (warmJob && warmJob.canvas === canvas) return warmJob.promise;
  const job = { canvas, done: false, cancelled: false, promise: null };
  job.promise = doPrewarm({ canvas, width, height }, job).then((r) => { job.done = true; try { performance.mark('reel-prewarm-done'); } catch (e) {} try { if (!job.cancelled) window.__reelWarm = 'done'; } catch (e) {} return r; },
    (e) => { job.done = true; try { window.__reelWarm = 'failed'; } catch (e2) {} return false; });
  warmJob = job; try { window.__reelWarm = 'running'; } catch (e) {}
  return job.promise;
}

async function doPrewarm({ canvas, width, height }, job) {
  try {
    if (warm && warm.canvas === canvas && !warm.renderer.getContext().isContextLost()) return true;
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const lowEnd = perfDowngrade || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const dpr = perfDowngrade ? 1 : Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5);
    await loadFonts(LIVE.map((c) => c.icon).join(''));
    const m = await MODS.deck();
    const w = width || canvas.clientWidth || window.innerWidth, h = height || canvas.clientHeight || window.innerHeight;
    await m.init({ winner: LIVE[0], pool: LIVE.slice(1, 8), stage: { canvas, width: w, height: h, dpr, lowEnd, reuse: warm || { forceKeep: true } } });
    const st = m.stage();
    if (job && job.cancelled) { try { if (st && typeof st.dispose === 'function') st.dispose(); } catch (e) {} return false; }
    if (st && st.renderer) { if (!warm) warm = { canvas, renderer: st.renderer, env: st.env }; try { if (st.renderer.compileAsync) await st.renderer.compileAsync(st.scene, st.camera); } catch (e) {} }
    try { m.frame(0); } catch (e) {}
    /* المشهد التجريبي يتمسح، الـcontext بس هو اللي بيفضل */
    if (st && typeof st.dispose === 'function') st.dispose();
    return true;
  } catch (e) { return false; }
}

/* يشغّل كشف الكارت ثلاثي الأبعاد. onEnd بتتنادى مرة واحدة (انتهى / تخطّي / فشل). */
export async function playReveal({ canvas, cardId, deck, mode, width, height, onEnd, onFirstFrame }) {
  let dead = false, raf = 0, st = null;
  let unTilt = () => {};
  /* التفكيك بيتأجل لبعد الإزالة: st.dispose() كان بياخد ٠.٨–١.٣ ثانية واقف قبل onEnd،
     فالكارت كان بيتأخر في الظهور بعد ما الحركة تخلص. onEnd الأول، والتفكيك في طابور واحد. */
  const end = (ok) => {
    if (dead) return; dead = true; unTilt(); cancelAnimationFrame(raf);
    const stage = st;
    onEnd(ok);
    if (!stage || typeof stage.dispose !== 'function') return;
    disposeQueue.push(stage);
    scheduleDispose();
  };
  try {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) throw new Error('nogl');
    /* في كروت أسطورية بتشارك كروت عادية في نفس الـ id، الديك بيفرّق بينهم */
    const winner = (deck ? LIVE.find((c) => c.id === cardId && c.deck === deck) : null) ?? LIVE.find((c) => c.id === cardId);
    if (!winner) throw new Error('nocard');
    const pool = LIVE.filter((c) => c.deck === winner.deck && c.id !== winner.id);
    const lowEnd = perfDowngrade || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const dpr = perfDowngrade ? 1 : Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5);
    await loadFonts(LIVE.map((c) => c.icon).join(''));
    const m = await MODS[mode]();
    /* ميلان الكارت مع اللمس/السحب بعد الكشف + وشوشة خفيفة (مقيّدة بزمن) */
    let lastSw = 0;
    const onTilt = (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - .5) * 2, ny = ((e.clientY - r.top) / r.height - .5) * 2;
      if (m.setTilt) m.setTilt(nx, ny);
      const now = performance.now();
      if (now - lastSw > 320 && (Math.abs(nx) > .12 || Math.abs(ny) > .12)) { lastSw = now; try { sfx.swipe(); } catch (e2) {} }
    };
    const offTilt = () => { if (m.setTilt) m.setTilt(0, 0); };
    canvas.addEventListener('pointermove', onTilt);
    canvas.addEventListener('pointerleave', offTilt);
    unTilt = () => { canvas.removeEventListener('pointermove', onTilt); canvas.removeEventListener('pointerleave', offTilt); };
    /* لو التسخين لسه شغال: نستناه بدل ما نبني استيج تاني على نفس الكانفاس */
    /* مفيش استنى للأبد: لو التسخين ما خلصش في WARM_WAIT_MS بنكمّل من غيره */
    if (warmJob && warmJob.canvas === canvas) {
      try { await Promise.race([warmJob.promise, new Promise((r) => setTimeout(r, WARM_WAIT_MS))]); } catch (e) {}
      if (!warmJob.done) { warmJob.cancelled = true; warmJob = null; try { window.__reelWarm = 'cancelled'; } catch (e) {} }
    }
    let reuse = null;
    try { if (warm && warm.canvas === canvas && !warm.renderer.getContext().isContextLost()) reuse = warm; } catch (e) { reuse = null; }
    await m.init({ winner, pool, stage: { canvas, width, height, dpr, lowEnd, reuse } });
    st = m.stage();
    if (!reuse && st && st.renderer) { warm = { canvas, renderer: st.renderer, env: st.env }; }
    try { if (st.renderer.compileAsync) await st.renderer.compileAsync(st.scene, st.camera); } catch (e) {} // كومبايل الشيدرات قبل أول فريم (اللوحة ظاهرة تحت، مفيش شاشة تجهيز)
    try { m.frame(0); } catch (e) {} // تسخين: أول رسمة قبل بدء التوقيت عشان الكشف ميتخطاش
    const SPEED = 1.15;
    const tEnd = m.T_REVEAL + 1.6; // ثبات أطول: الكارت يفضل مقروء ~4.5ث قبل ما يختفي
    let t0 = performance.now(), frames = 0, slow = 0, last = t0, adapted = lowEnd, fpsAcc = 0, fpsN = 0;
    const tick = () => {
      if (dead) return;
      const now = performance.now(); const dt = now - last; last = now;
      if (++frames > 8 && dt > 55) slow++;
      if (!adapted && frames > 10) { fpsAcc += dt; fpsN++; if (fpsN >= 35) { if (fpsAcc / fpsN > 22) { adapted = true; perfDowngrade = true; } fpsAcc = 0; fpsN = 0; } } // وضع أداء تلقائي تحت ~45fps
      if (frames === 40 && slow > 24 && !localStorage.getItem('reel_noslow')) return end(false);   // جهاز بطيء: نتخطى الكشف
      const t = ((now - t0) / 1000) * SPEED;
      m.frame(Math.min(t, m.DUR - .01));
      if (frames === 1) { try { onFirstFrame && onFirstFrame(); } catch (e) {} }
      if (t >= tEnd) return end(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  } catch (e) { console.error('REEL3D-ERR', e && (e.stack || e.message || e)); end(false); }
  return () => end(true);
}
