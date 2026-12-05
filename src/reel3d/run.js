// @ts-nocheck
import { loadFonts } from './common.js';
import { LIVE } from './cards.js';
import { sfx } from '../game/sfx';

const MODS = { strip: () => import('./strip.js'), deck: () => import('./deck.js') };
export const modeOf = (cat) => (cat === 'money' || cat === 'bills' || cat === 'move' ? 'strip' : 'deck');

/* يشغّل كشف الكارت ثلاثي الأبعاد. onEnd بتتنادى مرة واحدة (انتهى / تخطّي / فشل). */
export async function playReveal({ canvas, cardId, deck, mode, width, height, onEnd, onFirstFrame }) {
  let dead = false, raf = 0, st = null;
  let unTilt = () => {};
  const end = (ok) => { if (dead) return; dead = true; unTilt(); cancelAnimationFrame(raf); try { st && st.dispose && st.dispose(); } catch (e) {} onEnd(ok); };
  try {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) throw new Error('nogl');
    /* في كروت أسطورية بتشارك كروت عادية في نفس الـ id — الديك بيفرّق بينهم */
    const winner = (deck ? LIVE.find((c) => c.id === cardId && c.deck === deck) : null) ?? LIVE.find((c) => c.id === cardId);
    if (!winner) throw new Error('nocard');
    const pool = LIVE.filter((c) => c.deck === winner.deck && c.id !== winner.id);
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5);
    await loadFonts();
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
    await m.init({ winner, pool, stage: { canvas, width, height, dpr, lowEnd } });
    st = m.stage();
    try { if (st.renderer.compileAsync) await st.renderer.compileAsync(st.scene, st.camera); } catch (e) {} // كومبايل الشيدرات قبل أول فريم (اللوحة ظاهرة تحت، مفيش شاشة تجهيز)
    try { m.frame(0); } catch (e) {} // تسخين: أول رسمة قبل بدء التوقيت عشان الكشف ميتخطاش
    const SPEED = 1.15;
    const tEnd = m.T_REVEAL + 1.6; // ثبات أطول: الكارت يفضل مقروء ~4.5ث قبل ما يختفي
    let t0 = performance.now(), frames = 0, slow = 0, last = t0, adapted = lowEnd, fpsAcc = 0, fpsN = 0;
    const tick = () => {
      if (dead) return;
      const now = performance.now(); const dt = now - last; last = now;
      if (++frames > 8 && dt > 55) slow++;
      if (!adapted && frames > 10) { fpsAcc += dt; fpsN++; if (fpsN >= 35) { if (fpsAcc / fpsN > 22) { adapted = true; try { st && st.adapt && st.adapt(); } catch (e) {} } fpsAcc = 0; fpsN = 0; } } // وضع أداء تلقائي تحت ~45fps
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
