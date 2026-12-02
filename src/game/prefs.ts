/* =========================================================================
   prefs.ts — تفضيلات اللاعب العامة (محفوظة في المتصفح)
   -------------------------------------------------------------------------
   كل ما يمكن التحكم فيه من شاشة «الإعدادات» يمرّ من هنا:
     • الصوت: أصوات الشخصيات · مستوى الصوت · المؤثرات · تعليق الأماكن
     • اللعب: التقسيط · المزاد
     • الحركة: سرعة اللعب · تشغيل الحركات
   التغيير يُطبَّق فورًا ويُحفظ، فلا يحتاج إعادة تشغيل.
   ========================================================================= */

import { voice } from './voice';
import { setEnabled as sfxSetEnabled, setVolume as sfxSetVolume, setMusic as sfxSetMusic } from './sfx';

export type Speed = 1 | 1.4 | 2;

export interface Prefs {
  /** أصوات الشخصيات وراجل المزاد */
  voiceOn: boolean;
  /** مستوى صوت الشخصيات 0..1 */
  voiceVol: number;
  /** تعليق Zephyr على الأماكن */
  placesOn: boolean;
  /** المؤثرات الصوتية */
  sfxOn: boolean;
  /** مستوى المؤثرات 0..1 */
  sfxVol: number;
  /** الموسيقى الخلفية */
  musicOn: boolean;
  /** مستوى الموسيقى 0..1 */
  musicVol: number;
  /** معامل سرعة اللعب (1 عادي · 2 سريع) */
  speed: Speed;
  /** تشغيل الحركات والانتقالات */
  anim: boolean;
  /** التقسيط مسموح في المباريات الجديدة */
  installments: boolean;
  /** المزاد مسموح في المباريات الجديدة */
  auctions: boolean;
  /** الأحداث الاقتصادية في المباريات الجديدة */
  events: boolean;
  /** ضريبة الإيجار المتغيرة في المباريات الجديدة */
  rentTax: boolean;
  /** القروض بضمان عقار في المباريات الجديدة */
  loans: boolean;
  /** التحالفات بين اللاعبين في المباريات الجديدة */
  alliances: boolean;
  /** شكل راجل المزاد — 'auto' = على حسب المنطقة */
  dallal: 'auto' | 'saeedi' | 'beach' | 'suit' | 'bahary';
}

export const DEFAULT_PREFS: Prefs = {
  voiceOn: true,
  voiceVol: 0.9,
  placesOn: true,
  sfxOn: true,
  sfxVol: 0.65,
  musicOn: true,
  musicVol: 0.5,
  speed: 1,
  anim: true,
  installments: true,
  auctions: true,
  events: true,
  rentTax: true,
  loans: false,
  alliances: false,
  dallal: 'auto',
};

const KEY = 'bank-elhaz-prefs';

const clamp01 = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

function read(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const j = JSON.parse(raw) as Record<string, unknown>;
    const speed = j.speed === 2 ? 2 : j.speed === 1.4 ? 1.4 : 1;
    return {
      voiceOn: bool(j.voiceOn, DEFAULT_PREFS.voiceOn),
      voiceVol: clamp01(j.voiceVol, DEFAULT_PREFS.voiceVol),
      placesOn: bool(j.placesOn, DEFAULT_PREFS.placesOn),
      sfxOn: bool(j.sfxOn, DEFAULT_PREFS.sfxOn),
      sfxVol: clamp01(j.sfxVol, DEFAULT_PREFS.sfxVol),
      musicOn: bool(j.musicOn, DEFAULT_PREFS.musicOn),
      musicVol: clamp01(j.musicVol, DEFAULT_PREFS.musicVol),
      speed: speed as Speed,
      anim: bool(j.anim, DEFAULT_PREFS.anim),
      installments: bool(j.installments, DEFAULT_PREFS.installments),
      auctions: bool(j.auctions, DEFAULT_PREFS.auctions),
      events: bool(j.events, DEFAULT_PREFS.events),
      rentTax: bool(j.rentTax, DEFAULT_PREFS.rentTax),
      loans: bool(j.loans, DEFAULT_PREFS.loans),
      alliances: bool(j.alliances, DEFAULT_PREFS.alliances),
      dallal: j.dallal === 'beach' || j.dallal === 'suit' || j.dallal === 'bahary' || j.dallal === 'saeedi' ? j.dallal : 'auto',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

let cur: Prefs = read();
const subs = new Set<() => void>();

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

/** يطبّق التفضيلات على الأنظمة الحيّة (صوت/مؤثرات/حركة) */
export function applyPrefs(): void {
  try {
    voice.setMuted(!cur.voiceOn);
    voice.setVolume(cur.voiceVol);
    voice.setPlaces(cur.placesOn);
  } catch { /* الصوت غير متاح */ }
  try {
    sfxSetEnabled(cur.sfxOn);
    sfxSetVolume(cur.sfxVol);
    sfxSetMusic(cur.musicOn, cur.musicVol);
  } catch { /* تجاهل */ }
  if (isBrowser()) document.documentElement.classList.toggle('no-anim', !cur.anim);
}

export const getPrefs = (): Prefs => cur;

export function setPrefs(patch: Partial<Prefs>): Prefs {
  cur = { ...cur, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* تخزين ممتلئ */ }
  applyPrefs();
  subs.forEach((fn) => { try { fn(); } catch { /* تجاهل */ } });
  return cur;
}

export function resetPrefs(): Prefs {
  cur = { ...DEFAULT_PREFS };
  try { localStorage.removeItem(KEY); } catch { /* تجاهل */ }
  applyPrefs();
  subs.forEach((fn) => { try { fn(); } catch { /* تجاهل */ } });
  return cur;
}

/** الاشتراك في التغييرات (للـUI) */
export function subscribePrefs(fn: () => void): () => void {
  subs.add(fn);
  return () => { subs.delete(fn); };
}

/** معامل سرعة اللعب — يستخدمه المحرك في كل انتظار */
export const speedFactor = (): number => cur.speed;

export const SPEED_LABEL: Record<string, string> = { '1': 'عادي', '1.4': 'سريع', '2': 'فائق' };

/** دلال كل منطقة (لما الاختيار 'auto'): القاهرة بدلة، الجيزة والصعيد صعيدي، إسكندرية بحري، مصر العامة قميص بحر */
export function dallalForCountry(countryId: string | undefined): 'saeedi' | 'beach' | 'suit' | 'bahary' {
  const pref = getPrefs().dallal;
  if (pref !== 'auto') return pref;
  switch (countryId) {
    case 'cairo': return 'suit';
    case 'alex': return 'bahary';
    case 'giza':
    case 'saeed': return 'saeedi';
    default: return 'beach';
  }
}
