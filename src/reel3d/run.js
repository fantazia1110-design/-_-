// @ts-nocheck
import { loadFonts } from './common.js';
import { LIVE } from './cards.js';

const MODS = { strip: () => import('./strip.js'), deck: () => import('./deck.js') };
export const modeOf = (cat) => (cat === 'money' || cat === 'bills' || cat === 'move' ? 'strip' : 'deck');

/* يشغّل كشف الكارت ثلاثي الأبعاد. onEnd بتتنادى مرة واحدة (انتهى / تخطّي / فشل). */
export async function playReveal({ canvas, cardId, mode, width, height, onEnd, onFirstFrame }) {
  let dead = false, raf = 0, st = null;
  const end = (ok) => { if (dead) return; dead = true; cancelAnimationFrame(raf); try { st && st.dispose && st.dispose(); } catch (e) {} onEnd(ok); };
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
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); // فرصة رسم لشاشة التحميل قبل التجهيز التقيل
    const m = await MODS[mode](); mark('mod');
    await m.init({ winner, pool, stage: { canvas, width, height, dpr, lowEnd } });
    mark('init'); st = m.stage();
    const SPEED = parseFloat(localStorage.getItem('reel_speed') || '') || 1.15; // E2E-HOOK
    const tEnd = m.T_REVEAL + 1.4;
    let t0 = performance.now(), frames = 0, slow = 0, last = t0;
    const tick = () => {
      if (dead) return;
      const now = performance.now(); const dt = now - last; last = now;
      if (++frames > 8 && dt > 55) slow++;
      if (frames === 40 && slow > 24 && !localStorage.getItem('reel_noslow')) return end(false);   // جهاز بطيء: نتخطى الكشف
      const t = ((now - t0) / 1000) * SPEED;
      m.frame(Math.min(t, m.DUR - .01));
      if(!TT.frame1) { mark('frame1'); try { onFirstFrame && onFirstFrame(); } catch (e) {} }
      if (localStorage.getItem('reel_shots')) { const w = window; w.__shots = w.__shots || {}; for (const tt of [0.5, 2, 4, 5.5, 6.3, 7.5]) if (t >= tt && !w.__shots[mode + '_' + tt]) w.__shots[mode + '_' + tt] = canvas.toDataURL('image/png'); } // E2E-HOOK
      if (t >= tEnd) return end(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  } catch (e) { console.error('REEL3D-ERR', e && (e.stack || e.message || e)); end(false); }
  return () => end(true);
}
