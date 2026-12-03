/* =========================================================================
   قراءة الكروت بصوت عالٍ — كل كارت (عادي أو أسطوري) يتقرا كاملًا بصوت
   واللاعب ميقدرش يكمّل قبل ما القراءة تخلص، عشان كل اللاعبين تعرف الكارت.
   - المتصفح بيقرا بالعربي (speechSynthesis) — بلا ملفات وبلا اتصال خارجي.
   - لو القراءة الصوتية مش متاحة أو المستخدم كاتم: مهلة محسوبة من طول النص
     (نفس فكرة الإجبار، بس صامتة) عشان الكارت يتقرا بصريًا كامل.
   - لحظة قفل الكارت القراءة بتتوقف فورًا — مفيش صوت بيفضل بعد الحدث.
   ========================================================================= */

const VOICE_STORAGE = 'bank-elhaz-voice-v1';

function voiceMuted(): boolean {
  try {
    const raw = localStorage.getItem(VOICE_STORAGE);
    if (raw) return !!(JSON.parse(raw).muted);
  } catch { /* تجاهل */ }
  return false;
}

let speechStarted = false;
export function hasSpeechStarted(): boolean { return speechStarted; }
export function hasArabicVoice(): boolean { try { return !!pickArabicVoice(); } catch { return false; } }
function pickArabicVoice(): SpeechSynthesisVoice | null {
  try {
    const vs = window.speechSynthesis.getVoices();
    return (
      vs.find((v) => /^ar([-_]|$)/i.test(v.lang) && /egypt|eg[-_]/i.test(v.lang + v.name)) ||
      vs.find((v) => /^ar([-_]|$)/i.test(v.lang)) ||
      null
    );
  } catch {
    return null;
  }
}

/** مهلة احتياطية متناسبة مع طول النص لو التشغيل الصوتي مش متاح */
function fallbackMs(text: string): number {
  return Math.min(9000, 1600 + text.length * 75);
}

let activeCancel: (() => void) | null = null;
let activeDone: Promise<void> | null = null;
let cardReadingActive = false;
/** هل قراءة كارت شغالة دلوقتي — موسيقى الأسطوري بتنزل تحتها */
export const isCardReading = () => cardReadingActive;

/* صيغة الأسطوري المعتمدة: المقدمة جوه نفس النص، من غير توقفات */
const legendFull = (title: string, text: string) => `كارت أسطوري! ${title}. ${text}`;

/** يبدأ قراءة الكارت ويرجّع Promise بيكمّل لما القراءة تخلص تمامًا.
 *  راوي واحد موحد: نفس الصوت لكل الكروت، العادي بحماس عالي،
 *  والأسطوري بتقديمة خاصة وبأداء أعمق وأفخم. */
let lastSrc: 'file' | 'tts' | 'timer' | null = null;
/** مصدر آخر قراءة: ملف مسجل ولا صوت المتصفح ولا مؤقت صامت */
export const cardVoiceSource = () => lastSrc;

/* تشغيل الملف المسجل للكارت (صوت الراوي النهائي). بينرفض لو الملف مش موجود أو التشغيل اتمنع */
function playCardFile(id: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    try {
      const a = new Audio(`${import.meta.env.BASE_URL}audio/cards/${id}.mp3`);
      let settled = false;
      const ok = () => { if (!settled) { settled = true; cardReadingActive = false; resolve(); } };
      const bad = () => { if (!settled) { settled = true; cardReadingActive = false; try { a.pause(); } catch { /* تجاهل */ } reject(new Error('noaudio')); } };
      a.onended = ok;
      a.onerror = bad;
      /* حارس أقصى: لو الملف علق */
      const guard = setTimeout(bad, 30000);
      const okG = () => { clearTimeout(guard); ok(); };
      a.onended = okG;
      activeCancel = () => { clearTimeout(guard); cardReadingActive = false; try { a.pause(); a.src = ''; } catch { /* تجاهل */ } if (!settled) { settled = true; resolve(); } };
      cardReadingActive = true;
      const pr = a.play();
      if (pr && pr.catch) pr.catch(bad);
    } catch (e) { reject(e); }
  });
}

export function readCardAloud(title: string, text: string, opts?: { legend?: boolean; id?: string }): Promise<void> {
  stopCardReading();
  speechStarted = false;

  /* الأولوية للملف المسجل بصوت الراوي النهائي — نفس الصوت لكل الكروت */
  if (opts?.id && typeof window !== 'undefined' && !voiceMuted()) {
    lastSrc = null;
    return playCardFile(opts.id).then(() => { lastSrc = 'file'; }).catch(() => {
      lastSrc = null;
      return readCardAloudTts(title, text, opts);
    });
  }
  return readCardAloudTts(title, text, opts);
}

function readCardAloudTts(title: string, text: string, opts?: { legend?: boolean; id?: string }): Promise<void> {
  const legend = !!opts?.legend;
  const full = `${title}. ${text}`;
  let doneFn: () => void = () => undefined;
  const done = new Promise<void>((r) => { doneFn = r; });

  const canSpeak =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    !voiceMuted();

  if (!canSpeak) {
    lastSrc = 'timer';
    const t = setTimeout(doneFn, fallbackMs(legend ? legendFull(title, text) : full));
    activeCancel = () => { clearTimeout(t); doneFn(); };
    activeDone = done;
    return done;
  }

  try {
    const v = pickArabicVoice();
    const mk = (say: string, rate: number, pitch: number) => {
      const u = new SpeechSynthesisUtterance(say);
      if (v) u.voice = v;
      u.lang = v?.lang || 'ar-EG';
      u.rate = rate;
      u.pitch = pitch;
      u.volume = 1;
      u.onstart = () => { speechStarted = true; };
      return u;
    };
    let ended = false;
    const finish = () => { if (!ended) { ended = true; cardReadingActive = false; doneFn(); } };
    window.speechSynthesis.cancel(); // يوقف أي قراءة سابقة فورًا
    cardReadingActive = true;
    lastSrc = 'tts';
    if (legend) {
      /* الأسطوري (احتياطي صوت المتصفح): نفس صيغة الملف المعتمدة — مقدمة + كارت في نَفَس واحد بصوت أعمق */
      const say = legendFull(title, text);
      const u = mk(say, 0.92, 0.85);
      const guard = setTimeout(finish, fallbackMs(say) + 4000);
      const guarded = () => { clearTimeout(guard); finish(); };
      u.onend = guarded;
      u.onerror = guarded;
      window.speechSynthesis.speak(u);
      activeCancel = () => { clearTimeout(guard); cardReadingActive = false; try { window.speechSynthesis.cancel(); } catch { /* تجاهل */ } guarded(); };
    } else {
      /* العادي: راوي حماسي سريع شوية وبنبرة عالية */
      const u = mk(full, 1.07, 1.16);
      u.onend = finish;
      u.onerror = finish;
      // حارس أقصى: لو المتصفح ماولّدش onend
      const guard = setTimeout(finish, fallbackMs(full) + 4000);
      const guarded = () => { clearTimeout(guard); finish(); };
      u.onend = guarded;
      u.onerror = guarded;
      window.speechSynthesis.speak(u);
      activeCancel = () => { clearTimeout(guard); cardReadingActive = false; try { window.speechSynthesis.cancel(); } catch { /* تجاهل */ } guarded(); };
    }
    activeDone = done;
  } catch {
    cardReadingActive = false;
    const t = setTimeout(doneFn, fallbackMs(full));
    activeCancel = () => { clearTimeout(t); doneFn(); };
    activeDone = done;
  }
  return done;
}

/** إيقاف فوري لأي قراءة شغالة (قفل الكارت / حدث أهم) */
export function stopCardReading(): void {
  if (activeCancel) { const c = activeCancel; activeCancel = null; c(); }
}

/** Promise للقراءة الشغالة حاليًا (أو null) — يستعمله المحرك عشان البوت يستنى */
export function currentCardReading(): Promise<void> | null {
  return activeDone;
}
