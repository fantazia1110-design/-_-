// @ts-nocheck
import { loadFonts } from './common.js';
import { LIVE } from './cards.js';
import { sfx } from '../game/sfx';

const MODS = { strip: () => import('./strip.js'), deck: () => import('./deck.js') };
export const modeOf = (cat) => (cat === 'money' || cat === 'bills' || cat === 'move' ? 'strip' : 'deck');

/* يشغّل كشف الكارت ثلاثي الأبعاد. onEnd بتتنادى مرة واحدة (انتهى / تخطّي / فشل). */
export async function playReveal({ canvas, cardId, mode, width, height, onEnd, onFirstFrame }) {
  let dead = false, raf = 0, st = null;
  let unTilt = () => {};
  const end = (ok) => { if (dead) return; dead = true; unTilt(); cancelAnimationFrame(raf); try { st && st.dispose && st.dispose(); } catch (e) {} onEnd(ok); };
  try {
    const T0=performance.now(); const TT={}; const mark=(k)=>{TT[k]=Math.round(performance.now()-T0); window.__tt=TT;}; mark('start');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) throw new Error('nogl');
    const winner = LIVE.find((c) => c.id === cardId);
    if (!winner) throw new Error('nocard');
    const pool = LIVE.filter((c) => c.deck === winner.deck && c.id !== winner.id);
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.5);
    mark('gl'); await loadFonts(); mark('fonts');
    const m = await MODS[mode](); mark('mod');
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
    mark('init'); st = m.stage();
    try { if (st.renderer.compileAsync) await st.renderer.compileAsync(st.scene, st.camera); } catch (e) {} // كومبايل الشيدرات قبل أول فريم (اللوحة ظاهرة تحت، مفيش شاشة تجهيز)
    try { m.frame(0); st.adapted0 = true; } catch (e) {} // تسخين: أول رسمة قبل بدء التوقيت عشان الكشف ميتخطاش
    mark('warm');
    const SPEED = parseFloat(localStorage.getItem('reel_speed') || '') || 1.15; // E2E-HOOK
    const tEnd = m.T_REVEAL + 4.0; // ثبات أطول: الكارت يفضل مقروء ~4.5ث قبل ما يختفي
    let t0 = performance.now(), frames = 0, slow = 0, last = t0, adapted = lowEnd, fpsAcc = 0, fpsN = 0;
    const meter = localStorage.getItem('reel_fps') ? (window.__fps = []) : null; // E2E-HOOK
    const tick = () => {
      if (dead) return;
      const now = performance.now(); const dt = now - last; last = now;
      if (++frames > 8 && dt > 55) slow++;
      if (meter && frames > 1) meter.push(dt); // E2E-HOOK
      if (!adapted && frames > 10) { fpsAcc += dt; fpsN++; if (fpsN >= 35) { if (fpsAcc / fpsN > 22) { adapted = true; try { st && st.adapt && st.adapt(); } catch (e) {} } fpsAcc = 0; fpsN = 0; } } // وضع أداء تلقائي تحت ~45fps
      if (frames === 40 && slow > 24 && !localStorage.getItem('reel_noslow')) return end(false);   // جهاز بطيء: نتخطى الكشف
      const t = ((now - t0) / 1000) * SPEED;
      m.frame(Math.min(t, m.DUR - .01));
      if(!TT.frame1) { mark('frame1'); try { onFirstFrame && onFirstFrame(); } catch (e) {} }
      if (localStorage.getItem('reel_shots')) { const w = window; w.__shots = w.__shots || {}; for (const tt of [0.5, 2, 4, 5.5, 6.3, 7.5, 8.5, 9.5]) if (t >= tt && !w.__shots[mode + '_' + tt]) w.__shots[mode + '_' + tt] = canvas.toDataURL('image/png'); } // E2E-HOOK
      if (t >= tEnd) return end(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  } catch (e) { console.error('REEL3D-ERR', e && (e.stack || e.message || e)); end(false); }
  return () => end(true);
}
