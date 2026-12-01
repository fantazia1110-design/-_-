/* =========================================================================
   معاينة أصوات الشخصيات — Preview player (تجريبي، منفصل تمامًا)
   -------------------------------------------------------------------------
   يشغّل عيّنة كل شخصية من:
       public/audio/characters-preview/<charId>/sample.wav
   - **لا علاقة له بأحداث اللعب**: لا يقرأ voice-index.json ولا play() الإنتاجي،
     ولا تُستدعى أي جملة من الأحداث هنا. أزرار تجربة فقط.
   - صوت واحد في نفس اللحظة (عنصر Audio واحد) ⇒ لا تداخل بين العينات.
   - يحترم كتم الصوت ومستوى الصوت من نظام الصوت الإنتاجي (voice).
   - ملف ناقص/تالف ⇒ زر معطّل بصمت، بلا أي خطأ في الواجهة.
   - الإيقاف: إعادة الضغط على الزر نفسه، أو كتم الصوت، أو stop().
   ========================================================================= */

import { voice } from './voice';
import {
  SAMPLE_CHARS,
  SAMPLE_INDEX_PATH,
  SAMPLE_ROOT,
  parseSampleIndex,
  samplePath,
} from './voice-samples';

export const PREVIEW_ROOT = SAMPLE_ROOT;
export const PREVIEW_INDEX_PATH = SAMPLE_INDEX_PATH;
/** الشخصيات الأربع بترتيب العرض في لوحة التحكم */
export const PREVIEW_CHARS = SAMPLE_CHARS;
export type PreviewId = (typeof SAMPLE_CHARS)[number]['id'];
/** مسار عيّنة شخصية (نسبي داخل public) */
export const previewPath = samplePath;
/** يقرأ قائمة الشخصيات المتوفرة من preview-index.json (بلا أخطاء لو غاب) */
export const parsePreviewIndex = parseSampleIndex;

/** يبني رابطًا نسبيًا يعمل مع أي base path (dev أو GitHub Pages) */
function asset(relPath: string): string {
  const clean = relPath.replace(/^\/+/, '');
  if (typeof document !== 'undefined' && typeof document.baseURI === 'string' && document.baseURI) {
    try { return new URL(clean, document.baseURI).href; } catch { /* fallback */ }
  }
  return `/${clean}`;
}

const isBrowser = () => typeof window !== 'undefined' && typeof Audio !== 'undefined';

type Listener = () => void;

class VoicePreview {
  private el: HTMLAudioElement | null = null;
  private playingId: string | null = null;
  private available: Set<string> = new Set();
  private loaded = false;
  private loading: Promise<void> | null = null;
  private subs = new Set<Listener>();

  constructor() {
    // كتم الصوت العام يوقف المعاينة فورًا؛ تغيير المستوى ينتقل للعنصر الشغّال
    if (isBrowser()) {
      voice.subscribe(() => {
        if (voice.isMuted() || voice.getVolume() <= 0) this.stop();
        else if (this.el) this.el.volume = voice.getVolume();
        this.emit();
      });
    }
  }

  /* ------------------------------ الحالة ------------------------------ */
  subscribe(cb: Listener) {
    this.subs.add(cb);
    return () => { this.subs.delete(cb); };
  }
  private emit() { this.subs.forEach((f) => f()); }

  /** يحمّل فهرس المعاينة مرة واحدة (بلا شبكة زائدة) */
  load(): Promise<void> {
    if (this.loaded) return Promise.resolve();
    if (this.loading) return this.loading;
    if (!isBrowser() || typeof fetch !== 'function') { this.loaded = true; return Promise.resolve(); }
    this.loading = fetch(asset(PREVIEW_INDEX_PATH), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => { this.available = new Set(parsePreviewIndex(json)); })
      .catch(() => { this.available = new Set(); })
      .finally(() => { this.loaded = true; this.loading = null; this.emit(); });
    return this.loading;
  }

  isLoaded() { return this.loaded; }
  isAvailable(id: string) { return this.available.has(id); }
  availableCount() { return this.available.size; }
  current() { return this.playingId; }
  isPlaying(id: string) {
    return this.playingId === id && !!this.el && !this.el.paused && !this.el.ended;
  }

  /* ----------------------------- التشغيل ----------------------------- */
  stop() {
    if (this.el) {
      try { this.el.pause(); } catch { /* تجاهل */ }
      this.el = null;
    }
    this.playingId = null;
    this.emit();
  }

  /** يشغّل عينة شخصية؛ إعادة الضغط على نفس الزر توقفها (تبديل) */
  play(id: string): boolean {
    if (!isBrowser()) return false;
    if (!this.available.has(id)) return false;
    if (voice.isMuted() || voice.getVolume() <= 0) return false;

    if (voice.isBusy()) return false; // تسجيل لعبة شغال: المعاينة تستنى (ملف واحد بس)
    const wasSame = this.isPlaying(id);
    this.stop();                 // عينة واحدة فقط في اللحظة
    if (wasSame) return false;   // كان يعمل ⇒ أُوقف الآن

    const audio = new Audio(asset(previewPath(id)));
    audio.volume = voice.getVolume();
    audio.preload = 'auto';
    audio.onended = () => { if (this.el === audio) this.stop(); };
    audio.onerror = () => {
      // ملف مفقود/تالف ⇒ يخرج من المتاح بلا ضجيج ولا تعليق
      this.available.delete(id);
      if (this.el === audio) this.stop();
      this.emit();
    };
    this.el = audio;
    this.playingId = id;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => { if (this.el === audio) this.stop(); });
    this.emit();
    return true;
  }

  toggle(id: string) { this.play(id); }
}

export const voicePreview = new VoicePreview();
voice.beforeStart = () => { if (voicePreview.current()) voicePreview.stop(); };
