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

/** يبدأ قراءة الكارت ويرجّع Promise بيكمّل لما القراءة تخلص تمامًا */
export function readCardAloud(title: string, text: string): Promise<void> {
  stopCardReading();
  const full = `${title}. ${text}`;
  let doneFn: () => void = () => undefined;
  const done = new Promise<void>((r) => { doneFn = r; });

  const canSpeak =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    !voiceMuted();

  if (!canSpeak) {
    const t = setTimeout(doneFn, fallbackMs(full));
    activeCancel = () => { clearTimeout(t); doneFn(); };
    activeDone = done;
    return done;
  }

  try {
    const u = new SpeechSynthesisUtterance(full);
    const v = pickArabicVoice();
    if (v) u.voice = v;
    u.lang = v?.lang || 'ar-EG';
    u.rate = 0.95;
    u.pitch = 1;
    u.volume = 1;
    let ended = false;
    const finish = () => { if (!ended) { ended = true; doneFn(); } };
    u.onend = finish;
    u.onerror = finish;
    // حارس أقصى: لو المتصفح ماولّدش onend
    const guard = setTimeout(finish, fallbackMs(full) + 4000);
    const origFinish = finish;
    const guarded = () => { clearTimeout(guard); origFinish(); };
    u.onend = guarded;
    u.onerror = guarded;
    window.speechSynthesis.cancel(); // يوقف أي قراءة سابقة فورًا
    window.speechSynthesis.speak(u);
    activeCancel = () => { clearTimeout(guard); try { window.speechSynthesis.cancel(); } catch { /* تجاهل */ } guarded(); };
    activeDone = done;
  } catch {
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
