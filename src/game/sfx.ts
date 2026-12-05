// Tiny WebAudio sound-effect kit (no external assets)
let ctx: AudioContext | null = null;
const MUTE_KEY = 'bankelhaz.muted.v1';
let muted = (() => { try { return typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } })();
/** مستوى المؤثرات العام 0..1 (من الإعدادات) */
let master = 0.5;
let enabled = true;
/** لما تسجيل صوتي شغال، المؤثرات بتتخفض عشان متغطيش على الكلام */
let ducker: () => boolean = () => false;
export const setDucker = (f: () => boolean) => { ducker = f; };

let held = false;
/** مخرج رئيسي بوحدة تحكم في الصوت عشان نقدر نعمل تلاشي (fade) لكل المؤثرات مع بعض */
let masterGain: GainNode | null = null;
let fadeTimer: ReturnType<typeof setTimeout> | null = null;
function outNode(a: AudioContext): AudioNode {
  if (!masterGain) { masterGain = a.createGain(); masterGain.connect(a.destination); }
  return masterGain;
}
export const pause = () => { held = true; try { void ctx?.suspend(); } catch { /* تجاهل */ } };
export const resume = () => {
  held = false;
  if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
  try {
    if (ctx && masterGain) { masterGain.gain.cancelScheduledValues(ctx.currentTime); masterGain.gain.setValueAtTime(1, ctx.currentTime); }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch { /* تجاهل */ }
};
/** قطع تدريجي: المؤثرات الشغالة تتلاشى في ~350ms وبعدين الـ context بيتجمد */
export const fadePause = (ms = 350) => {
  held = true;
  const c = ctx;
  if (!c) return;
  try {
    if (masterGain) {
      masterGain.gain.cancelScheduledValues(c.currentTime);
      masterGain.gain.setValueAtTime(masterGain.gain.value, c.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
    }
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => { try { void c.suspend(); } catch { /* تجاهل */ } }, ms + 40);
  } catch { try { void c.suspend(); } catch { /* تجاهل */ } }
};
/** أول لمسة: نفتح الـAudioContext جوه الإيماءة (شرط الموبايل) + نبدأ الموسيقى */
export const unlock = () => { try { const a = ac(); if (a && a.state === 'suspended') void a.resume(); if (a) musicStartFn(); } catch { /* تجاهل */ } };
export const isMuted = () => muted;
export const setMuted = (m: boolean) => { muted = m; try { window.localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* تجاهل */ } };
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
  o.connect(g).connect(outNode(a));
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** ضجيج مفلتر (وشوشة نار/فرقعة) — بلا أصول خارجية */
function noise(dur = 0.5, from = 400, to = 2400, vol = 0.08, delay = 0, q = 1.1) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * master * (ducker() ? 0.25 : 1)), t + dur * 0.22);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(outNode(a));
  src.start(t);
  src.stop(t + dur + 0.02);
}

/* ============ الموسيقى الخلفية للعبة ============
   لحن توليدي هادئ على مقام حجاز (D حجاز) + إيقاع مقسوم خفيف.
   بلا أي ملفات خارجية، بيشتغل من أول إيماءة، بيهدى جدًا تحت كلام الشخصيات،
   وبيحترم الإيقاف المؤقت (الـ context بيتجمد فبيقف لوحده) وكتم الصوت. */
let musicOn = true;
let musicVol = 0.5;
let musicGain: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicNext = 0;
let musicBeat = 0;
const MUS_BPM = 0.62; // ثانية للنبضة ≈ 97 BPM
/* ترددات مقام حجاز على D */
const HIJAZ = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
/* جمل لحنية قصيرة (درجات المقام، -1 = سكوت) — كل جملة 4 ثُمن */
const PHRASES: number[][] = [
  [0, 1, 2, 1], [2, 3, 2, 1], [0, -1, 2, -1], [4, 3, 2, 1],
  [2, 4, 3, 2], [0, 2, 1, 0], [-1, 0, 1, 2], [3, 2, 1, -1],
  [4, -1, 3, 2], [5, 4, 3, 2], [0, 1, 0, -1], [2, 1, 2, 3],
];
const BASS = [146.83, 146.83, 110, 130.81]; // D3 D3 A2 C3 بالتناوب كل بار

export const setMusic = (on: boolean, vol?: number) => {
  musicOn = on;
  if (typeof vol === 'number') musicVol = Math.min(1, Math.max(0, vol));
  if (!on) musicStopFn();
  else musicStartFn();
};
export const isMusicOn = () => musicOn;

function musicNote(t: number, f: number, dur: number, type: OscillatorType, vol: number) {
  const a = ctx; const g0 = musicGain;
  if (!a || !g0) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.setValueAtTime(Math.random() * 6 - 3, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(g0);
  o.start(t); o.stop(t + dur + 0.02);
}
function musicDum(t: number) {
  const a = ctx; const g0 = musicGain;
  if (!a || !g0) return;
  const o = a.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(105, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
  const g = a.createGain();
  g.gain.setValueAtTime(0.8, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(g0);
  o.start(t); o.stop(t + 0.18);
}
function musicTak(t: number) {
  const a = ctx; const g0 = musicGain;
  if (!a || !g0) return;
  const len = Math.floor(a.sampleRate * 0.05);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(3400, t);
  const g = a.createGain();
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(f).connect(g).connect(g0);
  src.start(t); src.stop(t + 0.06);
}

function musicSchedule() {
  const a = ctx; const g0 = musicGain;
  if (!a || !g0 || a.state !== 'running') return;
  const lvl = 0.5 * musicVol * (ducker() ? 0.14 : 1);
  g0.gain.setTargetAtTime(Math.max(0.0002, lvl), a.currentTime, 0.25);
  const eighth = MUS_BPM / 2;
  while (musicNext < a.currentTime + 0.45) {
    const t = Math.max(musicNext, a.currentTime + 0.02);
    const e = musicBeat % 8; // 8 ثُمن في البار
    const bar = Math.floor(musicBeat / 8);
    /* إيقاع مقسوم: دم 1 و3، تك على الرابع والسادس */
    if (e === 0 || e === 4) musicDum(t);
    if (e === 3 || e === 6) musicTak(t);
    /* باص هادئ كل نصف بار */
    if (e === 0) musicNote(t, BASS[bar % BASS.length], MUS_BPM * 1.6, 'sine', 0.5);
    if (e === 4) musicNote(t, BASS[bar % BASS.length] * 1.5, MUS_BPM * 0.9, 'sine', 0.22);
    /* اللحن: جملة جديدة كل بار، وبار سكوت كل 4 بارات للراحة */
    if (bar % 4 !== 3) {
      const ph = PHRASES[(bar * 7 + ((bar / 4) | 0)) % PHRASES.length];
      const deg = ph[e % 4];
      if (deg >= 0) musicNote(t, HIJAZ[deg], eighth * 1.8, 'triangle', 0.3);
    }
    musicNext += eighth;
    musicBeat++;
  }
}

function musicStartFn() {
  return; // مفيش موسيقى خلفية خالص — صوت الراوي بس (طلب حسام)
  if (!musicOn || musicTimer) return;
  const a = ac();
  if (!a) return;
  if (!musicGain) { musicGain = a.createGain(); musicGain.gain.setValueAtTime(0.0001, a.currentTime); musicGain.connect(outNode(a)); }
  musicNext = a.currentTime + 0.06;
  musicTimer = setInterval(musicSchedule, 110);
}
function musicStopFn() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  const a = ctx; const g = musicGain;
  musicGain = null;
  if (a && g) {
    const t = a.currentTime;
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0002, g.gain.value), t);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.4);
    } catch { /* تجاهل */ }
    setTimeout(() => { try { g.disconnect(); } catch { /* تجاهل */ } }, 500);
  }
}

/* ============ موسيقى الكارت الأسطوري الملحمية ============
   خلفية خافتة (كوردات + نبضة طبل) بتلف طول عرض الكارت الأسطوري بس،
   بتنزل جدًا تحت قراءة الراوي، وبتتوقف تمامًا لحظة قفل العرض. */
import { isCardReading } from './cardVoice';

let bedTimer: ReturnType<typeof setInterval> | null = null;
let bedGain: GainNode | null = null;
let bedNodes: (OscillatorNode | AudioBufferSourceNode)[] = [];
const BED_CHORDS: number[][] = [
  [110, 130.81, 164.81],  // A2 C3 E3
  [87.31, 110, 130.81],   // F2 A2 C3
  [98, 123.47, 146.83],   // G2 B2 D3
  [110, 138.59, 164.81],  // A2 C#3 E3
];

function legendBedStartFn() {
  return; // مفيش موسيقى خلفية خالص — صوت الراوي بس (طلب حسام)
  const a = ac();
  if (!a || bedTimer) return;
  bedGain = a.createGain();
  bedGain.gain.setValueAtTime(0.0001, a.currentTime);
  bedGain.connect(outNode(a));
  const lvl = () => 0.05 * master * (ducker() || isCardReading() ? 0.16 : 1);
  let step = 0;
  const playChord = () => {
    const g0 = bedGain;
    if (!g0) return;
    const t = a.currentTime;
    const chord = BED_CHORDS[step % BED_CHORDS.length]; step++;
    g0.gain.cancelScheduledValues(t);
    g0.gain.setValueAtTime(Math.max(0.0002, g0.gain.value), t);
    g0.gain.linearRampToValueAtTime(Math.max(0.0002, lvl()), t + 0.3);
    chord.forEach((f, i) => {
      const o = a.createOscillator();
      o.type = i === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      o.detune.setValueAtTime(i * 4 - 4, t);
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.5 : 0.34, t + 0.5);
      g.gain.setValueAtTime(i === 0 ? 0.5 : 0.34, t + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, t + 1.9);
      o.connect(g); g.connect(g0);
      o.start(t); o.stop(t + 1.95);
      bedNodes.push(o);
    });
    /* نبضة طبل عميقة */
    const d = a.createOscillator();
    d.type = 'sine';
    d.frequency.setValueAtTime(58, t);
    d.frequency.exponentialRampToValueAtTime(38, t + 0.18);
    const dg = a.createGain();
    dg.gain.setValueAtTime(0.9, t);
    dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    d.connect(dg); dg.connect(g0);
    d.start(t); d.stop(t + 0.26);
    bedNodes.push(d);
  };
  playChord();
  bedTimer = setInterval(playChord, 1900);
}

function legendBedStopFn() {
  if (bedTimer) { clearInterval(bedTimer); bedTimer = null; }
  const a = ctx;
  const g = bedGain;
  bedGain = null;
  const nodes = bedNodes;
  bedNodes = [];
  if (a && g) {
    const t = a.currentTime;
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0002, g.gain.value), t);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.22);
    } catch { /* تجاهل */ }
    setTimeout(() => {
      nodes.forEach((n) => { try { n.stop(); } catch { /* تجاهل */ } });
      try { g.disconnect(); } catch { /* تجاهل */ }
    }, 320);
  }
}

export const sfx = {
  pause, resume, fadePause,
  musicStart: musicStartFn,
  musicStop: musicStopFn,
  legendBedStart: legendBedStartFn,
  legendBedStop: legendBedStopFn,
  click: () => tone(520, 0.07, 'triangle', 0.06),
  /* خطوة الطوكن: نغمة ماريمبا ناعمة بتطلع تدريجيًا على السلّم الخماسي — لطيفة ومش مزعجة */
  step: (k = 0) => {
    const SC = [392, 440, 523.25, 587.33, 659.25, 783.99];
    const f = SC[((k % SC.length) + SC.length) % SC.length];
    tone(f, 0.11, 'sine', 0.05);
    tone(f * 2, 0.07, 'triangle', 0.014, 0.004);
  },
  dice: () => { for (let i = 0; i < 7; i++) tone(160 + Math.random() * 200, 0.05, 'square', 0.06, i * 0.14); },
  coin: () => { tone(988, 0.08, 'square', 0.04); tone(1319, 0.18, 'square', 0.04, 0.08); },
  pay: () => { tone(440, 0.1, 'sawtooth', 0.04, 0, -120); tone(300, 0.18, 'sawtooth', 0.04, 0.09, -100); },
  buy: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.07)); },
  bang: () => { tone(120, 0.18, 'square', 0.12, 0, -60); tone(90, 0.25, 'sine', 0.12, 0.02, -40); },
  /* نقرة ورقة خفيفة + نغمتين دافيتين (جرس ناعم) بدل الصفّارتين القديمتين */
  card: () => {
    noise(0.07, 2600, 1400, 0.05, 0, 1.2);
    tone(587, 0.34, 'sine', 0.045, 0.05); tone(1174, 0.22, 'sine', 0.012, 0.05);
    tone(880, 0.5, 'sine', 0.04, 0.17); tone(1760, 0.3, 'sine', 0.01, 0.17);
  },
  win: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, i * 0.11)); },
  lose: () => { [400, 340, 280, 200].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.04, i * 0.16)); },
  tick: () => tone(880, 0.04, 'square', 0.03),
  /* رهن عقار: ختم تقيل + رنّة فلوس داخلة */
  mortgage: () => { tone(150, 0.16, 'sine', 0.09, 0, -70); noise(0.05, 700, 300, 0.06, 0.01, 1); tone(988, 0.08, 'square', 0.035, 0.16); tone(1319, 0.16, 'square', 0.035, 0.24); },
  /* فك الرهن: قفل بيتفتح ونغمة صاعدة */
  unmortgage: () => { tone(330, 0.06, 'square', 0.04); [660, 880, 1175].forEach((f, i) => tone(f, 0.14, 'triangle', 0.05, 0.08 + i * 0.07)); },
  /* إفلاس: نزلة تقيلة + دقّة نهاية */
  bankrupt: () => { [392, 330, 262, 196, 147].forEach((f, i) => tone(f, 0.26, 'sawtooth', 0.045, i * 0.15)); tone(70, 0.5, 'sine', 0.12, 0.7, -25); noise(0.2, 400, 120, 0.06, 0.7, 1); },
  /* ظهور الكارت الأسطوري: رايزر غامق ← رعد ← رنين ذهبي ← كورد انتصار */
  /* تحذير المحكمة: ضربة واطية + صافرة هابطة مزدوجة — يبان إنه إنذار مش مكافأة */
  courtWarn: () => {
    tone(64, 0.55, 'sine', 0.16, 0, -14);
    tone(96, 0.4, 'triangle', 0.1, 0.02, -22);
    noise(0.3, 300, 90, 0.1, 0.02, 1);
    tone(720, 0.34, 'sawtooth', 0.05, 0.24, -300);
    tone(560, 0.42, 'sawtooth', 0.045, 0.44, -240);
    tone(150, 0.5, 'sine', 0.09, 0.5, -30);
  },
  legend: () => {
    /* رايزر صاعد قصير */
    tone(70, 0.45, 'sawtooth', 0.069, 0, 240);
    tone(105, 0.45, 'sawtooth', 0.038, 0.02, 360);
    /* وشوشة اشتعال لحظة الوميض */
    noise(0.3, 260, 2800, 0.084, 0.12);
    /* رعد/انفجار عند الظهور */
    tone(130, 0.3, 'square', 0.107, 0.32, -85);
    tone(62, 0.5, 'sine', 0.13, 0.34, -28);
    tone(46, 0.6, 'sine', 0.092, 0.36, -16);
    /* فرقعة نار متتابعة */
    for (let i = 0; i < 6; i++) noise(0.06, 1900 - i * 160, 950, 0.027, 0.4 + i * 0.09, 2.2);
    /* رنين ذهبي متتابع */
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.2, 'triangle', 0.046, 0.5 + i * 0.07));
    /* كورد النهاية الفخم */
    [523, 659, 784, 1047].forEach((f) => tone(f, 0.6, 'triangle', 0.038, 0.76));
    tone(2093, 0.8, 'sine', 0.027, 0.83);
  },
  bid: () => { tone(660, 0.08, 'triangle', 0.06); tone(880, 0.1, 'triangle', 0.06, 0.07); },
  /* كشف الكروت العادية حسب الفئة — كل فئة ليها صوتها المميز */
  revealMoney: () => { tone(988, 0.07, 'square', 0.05); tone(1319, 0.09, 'square', 0.05, 0.07); tone(1760, 0.16, 'square', 0.05, 0.14); noise(0.12, 3000, 5200, 0.045, 0.13, 1.6); },
  revealBills: () => { tone(740, 0.16, 'triangle', 0.075, 0, -260); tone(540, 0.22, 'triangle', 0.075, 0.16, -200); tone(320, 0.3, 'sine', 0.055, 0.3, -80); },
  revealFamily: () => { [392, 494, 587].forEach((f, i) => tone(f, 0.3, 'sine', 0.05, i * 0.12)); tone(784, 0.5, 'sine', 0.04, 0.4); },
  revealHome: () => { for (let i = 0; i < 3; i++) { noise(0.05, 300, 140, 0.11, i * 0.17, 0.8); tone(150, 0.08, 'sine', 0.08, i * 0.17); } tone(520, 0.18, 'triangle', 0.05, 0.55); tone(660, 0.24, 'triangle', 0.05, 0.66); },
  revealMove: () => { noise(0.45, 380, 2100, 0.085); tone(500, 0.3, 'sine', 0.04, 0.05, 700); },
  revealHealth: () => { tone(62, 0.14, 'sine', 0.15, 0, -8); tone(58, 0.18, 'sine', 0.13, 0.22, -6); tone(660, 0.3, 'sine', 0.04, 0.55); },
  /* وشوشة خفيفة جدًا مع ميلان الكارت باللمس/السحب */
  swipe: () => { noise(0.09, 900, 2600, 0.04, 0, 1.3); },
  /* شريط النتيجة لحظة ظهوره: كسب = جرس صاعد مبتهج، خسارة = نغمة نازلة هادية، محايد = نغمتين وسط */
  stripGood: () => { [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.055, i * 0.07)); tone(2093, 0.22, 'sine', 0.02, 0.22); noise(0.1, 3200, 5600, 0.02, 0.2, 1.6); },
  stripBad: () => { [440, 349, 262].forEach((f, i) => tone(f, 0.2, 'triangle', 0.05, i * 0.1)); tone(196, 0.3, 'sine', 0.035, 0.3); },
  stripInfo: () => { tone(660, 0.12, 'sine', 0.045); tone(880, 0.16, 'sine', 0.04, 0.09); },
  /** صوت كشف كارت عادي حسب فئته */
  reveal: (cat: string) => {
    if (cat === 'money') sfx.revealMoney();
    else if (cat === 'bills') sfx.revealBills();
    else if (cat === 'family') sfx.revealFamily();
    else if (cat === 'home') sfx.revealHome();
    else if (cat === 'move') sfx.revealMove();
    else if (cat === 'health') sfx.revealHealth();
    else sfx.card();
  },
};
