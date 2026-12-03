/* =========================================================================
   نظام أصوات الشخصيات — Character voice playback (v2)
   -------------------------------------------------------------------------
   يشغّل ملفات WAV محلية فقط (بلا أي اتصال خارجي وقت اللعب):
       public/audio/characters/<charId>/<event>[-2|-3].wav
       public/audio/auctioneer/<event>[-2].wav        ← راجل المزاد (صوت مستقل)
       public/audio/places/<countryId>/<tile>.wav     ← التعليق على المكان
   - لو الملفات غير موجودة: سكوت تام بدون أي خطأ أو تعليق للعبة.
   - طابور تشغيل بأولويات: صوت واحد في نفس اللحظة، والأهم يقطع الأقل أهمية.
   - منع تكرار ناتج عن إعادة رسم React، مع تنويع الجمل (نسخ -2 و -3).
   - يحترم كتم الصوت ومستوى الصوت المحفوظين للمستخدم.
   ========================================================================= */

import type { CharId } from './data';
import {
  PRIORITY,
  auctionPath,
  charPath,
  hasAuction,
  hasChar,
  normalizeIndex,
  pickVariant,
  placePath,
  priorityOfAuction,
  priorityOfChar,
  resolveAuction,
  resolveChar,
  resolvePlace,
  variantsOf,
} from './voice-plan';
import type { AuctionEvent, VoiceEvent, VoiceIndex } from './voice-plan';
import { SAMPLE_INDEX_PATH, parseSampleIndex, samplePath } from './voice-samples';
import { placeTypeAt } from './countries';
import { setDucker } from './sfx';

export type { VoiceEvent, AuctionEvent, VoiceIndex } from './voice-plan';
export { VOICE_EVENTS, VOICE_EVENT_AR, AUCTION_EVENTS, AUCTION_EVENT_AR, STAGE1 } from './voice-plan';

/** الأحداث التي تقطع أي تسجيل شغّال */

const SILENT_EVENTS = new Set<string>(['dice-roll', 'installment', 'salary', 'refuse', 'owned-other', 'collect-rent']);
const ALWAYS_SPEAK = new Set<string>(['victory', 'bankruptcy']);

/** منع تكرار نفس الملف لنفس الشخصية خلال هذه المدة */
const REPEAT_COOLDOWN_MS = 5000;
/** نافذة كتم تكرار نفس الطلب (إعادة رسم React / حدث مكرر) */
const DEDUPE_MS = 1200;
/**
 * مهلة إضافية لعيّنة «بداية الدور» — تمنع أي تشغيل مزدوج (إعادة تركيب، استئناف سريع،
 * إعادة رسم) لنفس الشخصية، بينما لا تؤثر على جولة كاملة (‏4 لاعبين تستغرق أضعافها).
 */
const TURN_START_COOLDOWN_MS = 6000;
/** أقصى طول لطابور الانتظار */
/** ملفات تعليقها مش مناسب للوحة الجديدة (زحمة الدائري) فمش بتتشغل */
const BLOCKED_CLIPS = ['/youssef/jail-in.mp3'];

const STORAGE_KEY = 'bank-elhaz-voice-v1';

type Listener = () => void;

interface Queued { path: string; priority: number; key: string; file: string; at?: number; }

const isBrowser = () => typeof window !== 'undefined' && typeof Audio !== 'undefined';

/** يبني رابطًا نسبيًا لملف داخل public — يعمل مع أي base path (dev أو GitHub Pages) */
function asset(relPath: string): string {
  const clean = relPath.replace(/^\/+/, '');
  if (typeof document !== 'undefined' && typeof document.baseURI === 'string' && document.baseURI) {
    try { return new URL(clean, document.baseURI).href; } catch { /* fallback */ }
  }
  return `/${clean}`;
}

class VoiceManager {
  private volume = 0.9;
  private muted = false;
  /** تعليق Zephyr على الأماكن (يمكن إيقافه من الإعدادات) */
  private places = true;
  private index: VoiceIndex | null = null;
  private indexState: 'idle' | 'loading' | 'ready' | 'missing' = 'idle';
  private el: HTMLAudioElement | null = null;
  private playingKey = '';
  private queue: Queued[] = [];
  private lastAt = new Map<string, number>();   // مفتاح الحدث → آخر تشغيل
  private lastFileAt = new Map<string, number>(); // مسار الملف → آخر تشغيل
  private variantIdx = new Map<string, number>(); // مفتاح → آخر نسخة
  /** شخصيات لها عيّنة بداية دور فعلية (من preview-index.json) */
  private turnSamples = new Set<string>();
  private samplesState: 'idle' | 'loading' | 'ready' = 'idle';
  private lastTurnSampleAt = new Map<string, number>(); // شخصية → آخر تشغيل لعيّنة بدايتها
  private subs = new Set<Listener>();

  constructor() {
    if (isBrowser()) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const v = JSON.parse(raw) as { volume?: number; muted?: boolean };
          if (typeof v.volume === 'number') this.volume = Math.min(1, Math.max(0, v.volume));
          if (typeof v.muted === 'boolean') this.muted = v.muted;
        }
      } catch { /* تجاهل */ }
      void this.loadTurnSamples();
    }
  }

  /* ------------------------------ الحالة ------------------------------ */
  subscribe = (cb: Listener) => { this.subs.add(cb); return () => { this.subs.delete(cb); }; };
  private emit() { this.subs.forEach((f) => f()); }
  getVolume() { return this.volume; }
  isMuted() { return this.muted; }
  getVolumePercent() { return Math.round(this.volume * 100); }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.volume > 0 && this.muted) this.muted = false;
    if (this.el) this.el.volume = this.volume;
    this.persist();
    this.emit();
  }
  setPlaces(on: boolean) { this.places = on; }
  isPlacesOn() { return this.places; }
  setMuted(m: boolean) {
    this.muted = m;
    if (m) this.stop();
    this.persist();
    this.emit();
  }
  toggleMuted() { this.setMuted(!this.muted); }

  private persist() {
    if (!isBrowser()) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume: this.volume, muted: this.muted })); } catch { /* تجاهل */ }
  }

  /** حالة مكتبة الملفات للعرض في الواجهة */
  libraryState() {
    const i = this.index;
    const chars = i ? Object.values(i.clips).reduce((n, list) => n + list.length, 0) : 0;
    const auction = i ? i.auction.length : 0;
    const places = i ? Object.values(i.places).reduce((n, list) => n + list.length, 0) : 0;
    return { state: this.indexState, count: chars + auction + places, chars, auction, places };
  }

  /* ----------------------------- التحميل ----------------------------- */
  /** يقرأ فهرس الملفات المتاحة (مولَّد بواسطة scripts/voice-status.mjs) */
  /**
   * يحمّل فهرس عيّنات بداية الدور (صغير، مرة واحدة).
   * غيابه ⇒ لا عيّنات: كل شخصية تُسمع فقط إن كان لها ملف في الفهرس الإنتاجي.
   */
  loadTurnSamples(): Promise<void> {
    if (this.samplesState === 'ready') return Promise.resolve();
    if (this.samplesState === 'loading') return Promise.resolve();
    if (!isBrowser() || typeof fetch !== 'function') { this.samplesState = 'ready'; return Promise.resolve(); }
    this.samplesState = 'loading';
    return fetch(asset(SAMPLE_INDEX_PATH), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => { this.turnSamples = new Set(parseSampleIndex(json)); })
      .catch(() => { this.turnSamples = new Set(); })
      .finally(() => { this.samplesState = 'ready'; this.emit(); });
  }

  /** هل لهذه الشخصية عيّنة بداية دور؟ */
  hasTurnSample(charId: string) { return this.turnSamples.has(charId); }

  loadIndex(): Promise<void> {
    if (this.indexState === 'ready' || this.indexState === 'loading') return Promise.resolve();
    if (!isBrowser() || typeof fetch !== 'function') { this.indexState = 'missing'; return Promise.resolve(); }
    this.indexState = 'loading';
    this.emit();
    void this.loadTurnSamples();
    return fetch(asset('audio/characters/voice-index.json'), { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => {
        const clean = normalizeIndex(json);
        const any = Object.keys(clean.clips).length || clean.auction.length || Object.keys(clean.places).length;
        this.index = any ? clean : null;
        this.indexState = any ? 'ready' : 'missing';
        this.emit();
      })
      .catch(() => { this.index = null; this.indexState = 'missing'; this.emit(); });
  }

  /** هل يوجد ملف صوتي لهذه الشخصية/الحدث؟ */
  has(charId: CharId, event: VoiceEvent) {
    return !!this.index && hasChar(this.index, charId, event);
  }

  /* ------------------------------ التشغيل ------------------------------ */
  private fadeGen = 0;
  /** قطع تدريجي (فتح الإعدادات): السطر الشغال يتلاشى في ~350ms وبعدين كل حاجة بتقف والطابور بيتفضى */
  fadeStop(ms = 350) {
    const el = this.el;
    const gen = ++this.fadeGen;
    if (!el || el.paused) { this.stop(); return; }
    const startVol = el.volume;
    const steps = Math.max(3, Math.round(ms / 40));
    let i = 0;
    const timer = setInterval(() => {
      if (gen !== this.fadeGen) { clearInterval(timer); return; }
      i++;
      try { el.volume = Math.max(0, startVol * (1 - i / steps)); } catch { /* تجاهل */ }
      if (i >= steps) { clearInterval(timer); if (gen === this.fadeGen) this.stop(); }
    }, ms / steps);
  }

  stop() {
    this.fadeGen++;
    this.holding = false;
    this.queue = [];
    if (this.el) {
      try { this.el.pause(); } catch { /* تجاهل */ }
      this.el = null;
    }
    this.playingKey = '';
  }

  /** يشيل من الطابور (مش الشغال دلوقتي) كل جملة تخص حدث خلص. اللي بدأ يكمل للآخر. */
  purgeQueued(pred: (key: string) => boolean) { this.queue = this.queue.filter((q) => !pred(q.key)); }
  /** المزاد: keepResult=true بيسيب جمل النتيجة بس (بيع/ما اتباعش/فاز/خسر)، غير كده بيشيل كل جمل المزاد */
  endAuctionVoices(keepResult: boolean) {
    const isAuc = (k: string) => k.startsWith('auction:') || k.includes(':auction-');
    const isResult = (k: string) => /^auction:(sold|no-bids|passed-in)$/.test(k) || /:auction-(win|lose)$/.test(k);
    this.purgeQueued((k) => isAuc(k) && !(keepResult && isResult(k)));
  }

  /** يوقف التسجيل الحالي وينتقل للتالي في الطابور */
  private next() {
    this.el = null;
    this.playingKey = '';
    const item = this.queue.shift();
    if (item) this.start(item);
  }

  private busy() { return this.holding || (!!this.el && !this.el.paused && !this.el.ended); }
  /** مؤقتًا: الطابور واقف والسطر الشغال واقف مكانه */
  private holding = false;
  pause() {
    this.holding = true;
    try { if (this.el && !this.el.paused) this.el.pause(); } catch { /* تجاهل */ }
  }
  resume() {
    if (!this.holding) return;
    this.holding = false;
    if (this.el) { const a = this.el; const p = a.play(); if (p && typeof p.catch === 'function') p.catch(() => { if (this.el === a) this.next(); }); }
    else this.next();
  }
  /** هل في تسجيل شغال دلوقتي؟ (المؤثرات بتهدّي نفسها وقتها) */
  isBusy() { return this.busy(); }
  /** يتنفّذ قبل أي بداية تسجيل (المعاينة اليدوية بتقفل نفسها عشان ملف واحد بس يشتغل) */
  beforeStart: (() => void) | null = null;

  /** الصوت اللي بدأ يكمل للآخر: مفيش قطع ولا إسقاط. أي جملة جديدة بتستنى دورها في الطابور بالترتيب. */
  private enqueue(item: Queued) {
    if (this.muted || this.volume <= 0) return;
    item.at = Date.now();
    if (!this.busy()) { this.start(item); return; }
    this.queue.push(item);
  }

  private failCount = new Map<string, number>();
  private start(item: Queued) {
    if (this.muted || this.volume <= 0) return;
    /* ملف واحد بس في أي لحظة: لو في تسجيل شغال، ده يستنى دوره قدّام الطابور (من غير قطع) */
    if (this.busy()) { this.queue.unshift(item); return; }
    try { this.beforeStart?.(); } catch { /* تجاهل */ }
    const audio = new Audio(asset(item.path));
    audio.volume = this.volume;
    audio.preload = 'auto';
    audio.onended = () => { if (this.el === audio) this.next(); };
    audio.onerror = () => {
      // فشل تحميل مؤقت (شبكة موبايل) مايتشالش من الفهرس من أول مرة: بعد فشلين متتاليين بس
      const n = (this.failCount.get(item.path) ?? 0) + 1;
      this.failCount.set(item.path, n);
      if (n >= 2) this.dropFile(item.path);
      if (this.el === audio) this.next();
    };
    this.el = audio;
    this.playingKey = item.key;
    this.lastAt.set(item.key, Date.now());
    this.lastFileAt.set(item.path, Date.now());
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => { if (this.el === audio) this.next(); });
  }

  /** يحذف ملفًا فاشلًا من الفهرس حتى لا يُطلب مرة أخرى */
  private dropFile(path: string) {
    const i = this.index;
    if (!i) return;
    const strip = (f: string) => f === path.slice(path.lastIndexOf('/') + 1, -4);
    for (const k of Object.keys(i.clips)) i.clips[k] = i.clips[k].filter((f) => !strip(f));
    i.auction = i.auction.filter((f) => !strip(f));
    for (const k of Object.keys(i.places)) i.places[k] = i.places[k].filter((f) => !strip(f));
  }

  /** يختار نسخة غير آخر واحدة شُغّلت (تنويع الجمل) */
  private choose(candidates: string[], key: string): string | null {
    if (!candidates.length) return null;
    const lastIdx = this.variantIdx.get(key) ?? -1;
    let idx = pickVariant(candidates, lastIdx);
    // لو النسخة المختارة شُغّلت حديثًا جدًا، جرّب غيرها
    const now = Date.now();
    for (let tries = 0; tries < candidates.length; tries++) {
      const f = candidates[idx];
      const t = this.lastFileAt.get(f) ?? 0;
      if (now - t >= REPEAT_COOLDOWN_MS) { this.variantIdx.set(key, idx); return f; }
      idx = (idx + 1) % candidates.length;
    }
    return null; // كل النسخ شُغّلت قريبًا → لا نكرر
  }

  /**
   * يشغّل جملة الشخصية للحدث المطلوب.
   * يُرجع true لو بدأ التشغيل أو دخل الطابور.
   */
  play(charId: CharId, event: VoiceEvent): boolean {
    if (!isBrowser()) return false;
    if (this.muted || this.volume <= 0) return false;

    /* مطلوب من المستخدم: بدون صوت بداية الدور ولا خروج السجن ولا الرفض */
    if (event === 'turn-start' || event === 'jail-out' || event === 'refuse') return false;

    /* قرار حسام: أحداث اتلغت (رمي النرد، القسط، الراتب، رفض الشراء، عقار حد تاني، تحصيل الإيجار — اللي بيدفع بس هو اللي بيتكلم) */
    if (SILENT_EVENTS.has(event)) return false;
    /* الشخصية بتتكلم حوالي مرة من كل 3 (ماعدا الفوز والإفلاس) */
    if (!this.gateBypass && !ALWAYS_SPEAK.has(event) && Math.random() >= 1 / 3) return false;
    /* حظ حلو وحظ وحش اتدمجوا في حدث واحد "luck" لو ملفاته موجودة */
    if ((event === 'good-luck' || event === 'bad-luck') && this.index && hasChar(this.index, charId, 'luck')) event = 'luck';

    /* ---- بداية الدور: عيّنة الشخصية نفسها فقط (ولا شيء غيرها) ---- */
    if (event === 'turn-start') {
      if (this.samplesState === 'idle') void this.loadTurnSamples();
      if (this.turnSamples.has(charId)) {
        const key = `${charId}:turn-start`;
        const now = Date.now();
        if (now - (this.lastAt.get(key) ?? 0) < DEDUPE_MS) return false;
        if (now - (this.lastTurnSampleAt.get(charId) ?? 0) < TURN_START_COOLDOWN_MS) return false;
        this.lastTurnSampleAt.set(charId, now);
        this.enqueue({ path: samplePath(charId), priority: PRIORITY.normal, key, file: charId });
        return true;
      }
      // لا عيّنة لهذه الشخصية ⇒ المسار الإنتاجي العادي (فهرس voice-index.json)
    }

    if (this.indexState === 'idle') { void this.loadIndex(); return false; }
    if (!this.index || !hasChar(this.index, charId, event)) return false;

    const key = `${charId}:${event}`;
    const now = Date.now();
    // منع تكرار فوري بسبب إعادة رسم الواجهة
    if (now - (this.lastAt.get(key) ?? 0) < DEDUPE_MS) return false;
    const candidates = resolveChar(this.index, charId, event).filter((c) => !BLOCKED_CLIPS.some((b) => c.endsWith(b)));
    const file = this.choose(candidates, key);
    if (!file) return false;

    const priority = priorityOfChar(event);
    this.enqueue({ path: file, priority, key, file });
    return true;
  }

  /** يحاول عدة أحداث بالترتيب (توافق خلفي: حدث جديد ← حدث قديم) */
  private gateBypass = false;
  playAny(charId: CharId, events: VoiceEvent[]): boolean {
    if (events.length && !ALWAYS_SPEAK.has(events[0]) && !SILENT_EVENTS.has(events[0]) && Math.random() >= 1 / 3) return false;
    this.gateBypass = true;
    try { for (const e of events) if (this.play(charId, e)) return true; } finally { this.gateBypass = false; }
    return false;
  }

  /** راجل المزاد — صوت مستقل تمامًا عن اللاعبين */
  playAuction(event: AuctionEvent, region?: string): boolean {
    if (!isBrowser()) return false;
    if (this.muted || this.volume <= 0) return false;
    if (this.indexState === 'idle') { void this.loadIndex(); return false; }
    if (!this.index || !hasAuction(this.index, event, region)) return false;

    const key = `auction:${region ?? 'eg'}:${event}`;
    if (Date.now() - (this.lastAt.get(key) ?? 0) < DEDUPE_MS) return false;
    const file = this.choose(resolveAuction(this.index, event, region), key);
    if (!file) return false;
    this.enqueue({ path: file, priority: priorityOfAuction(event), key, file });
    return true;
  }

  /** التعليق على المكان عند التوقف عليه */
  playPlace(countryId: string, tile: number, audioTile: number = tile): boolean {
    if (!isBrowser()) return false;
    if (!this.places) return false;
    if (this.muted || this.volume <= 0) return false;
    if (this.indexState === 'idle') { void this.loadIndex(); return false; }
    if (!this.index) return false;

    const key = `place:${countryId}:${tile}`;
    if (Date.now() - (this.lastAt.get(key) ?? 0) < DEDUPE_MS) return false;
    const kind = placeTypeAt(countryId, tile) ?? 'default';
    const found = resolvePlace(this.index, countryId, audioTile, kind, Math.random);
    if (!found) return false;
    // الأولوية منخفضة: لا تقطع تعليقًا مهمًا
    this.enqueue({ path: found.path, priority: PRIORITY.place, key, file: found.path });
    return true;
  }

  /** تشخيص */
  currentKey() { return this.playingKey; }
  queueLength() { return this.queue.length; }
}

export const voice = new VoiceManager();
setDucker(() => voice.isBusy());

/* أدوات تصدير للاختبارات/السكربتات (بلا DOM) */
export { charPath, auctionPath, placePath, variantsOf };
