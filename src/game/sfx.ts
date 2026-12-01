// Tiny WebAudio sound-effect kit (no external assets)
let ctx: AudioContext | null = null;
let muted = false;
/** مستوى المؤثرات العام 0..1 (من الإعدادات) */
let master = 0.65;
let enabled = true;
/** لما تسجيل صوتي شغال، المؤثرات بتتخفض عشان متغطيش على الكلام */
let ducker: () => boolean = () => false;
export const setDucker = (f: () => boolean) => { ducker = f; };

let held = false;
export const pause = () => { held = true; try { void ctx?.suspend(); } catch { /* تجاهل */ } };
export const resume = () => { held = false; try { if (ctx && ctx.state === 'suspended') void ctx.resume(); } catch { /* تجاهل */ } };
export const isMuted = () => muted;
export const setMuted = (m: boolean) => { muted = m; };
export const setVolume = (v: number) => { master = Math.min(1, Math.max(0, v)); };
export const getVolume = () => master;
export const setEnabled = (b: boolean) => { enabled = b; };
export const isEnabled = () => enabled && !muted;

function ac(): AudioContext | null {
  if (muted || !enabled || master <= 0 || held) return null;
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur = 0.12, type: OscillatorType = 'sine', vol = 0.07, delay = 0, slide = 0) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * master * (ducker() ? 0.25 : 1)), t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  pause, resume,
  click: () => tone(520, 0.07, 'triangle', 0.06),
  step: () => tone(300 + Math.random() * 60, 0.06, 'square', 0.025),
  dice: () => { for (let i = 0; i < 7; i++) tone(160 + Math.random() * 200, 0.05, 'square', 0.04, i * 0.14); },
  coin: () => { tone(988, 0.08, 'square', 0.04); tone(1319, 0.18, 'square', 0.04, 0.08); },
  pay: () => { tone(440, 0.1, 'sawtooth', 0.04, 0, -120); tone(300, 0.18, 'sawtooth', 0.04, 0.09, -100); },
  buy: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.07)); },
  bang: () => { tone(120, 0.18, 'square', 0.12, 0, -60); tone(90, 0.25, 'sine', 0.12, 0.02, -40); },
  card: () => { tone(700, 0.08, 'triangle', 0.05); tone(920, 0.12, 'triangle', 0.05, 0.08); },
  win: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, i * 0.11)); },
  lose: () => { [400, 340, 280, 200].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.04, i * 0.16)); },
  tick: () => tone(880, 0.04, 'square', 0.03),
  bid: () => { tone(660, 0.08, 'triangle', 0.06); tone(880, 0.1, 'triangle', 0.06, 0.07); },
};
