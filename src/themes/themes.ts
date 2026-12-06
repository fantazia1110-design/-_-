/* =========================================================================
   themes.ts — نظام الثيمات (ألوان + أشكال خلفية) — ملف مستقل
   -------------------------------------------------------------------------
   • الثيم الأساسي «base» = الشكل الحالي بالضبط (من غير أي فلتر).
   • باقي الثيمات: تدوير لوني (hue) + تشبّع + سطوع على #root، مع «عكس» الفلتر
     على الرسومات (الشخصيات والأعلام والصور) فتفضل بألوانها الأصلية،
     وطبقة نقشة خفيفة مختلفة لكل ثيم (themes.css).
   • الاختيار محفوظ في localStorage، ويتطبق قبل أول رسم (من غير وميض).
   • للمعاينة/الاختبار: ?theme=nile في الرابط.
   ========================================================================= */

export type ThemeId = 'base' | 'desert' | 'nile' | 'sky' | 'rose' | 'neon' | 'noir' | 'black';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  emoji: string;
  note: string;
  /** تدوير اللون بالدرجات (0 = الأساسي) */
  hue: number;
  sat: number;
  bright: number;
  /** ألوان المعاينة النهائية: خلفية ١ · خلفية ٢ · لون مميّز */
  swatch: [string, string, string];
}

export const THEMES: ThemeDef[] = [
  { id: 'base',   name: 'ليل بنفسجي',   emoji: '🌙', note: 'الشكل الأساسي',        hue: 0,    sat: 1,    bright: 1,    swatch: ['#2a0a47', '#1d0b4a', '#ffd23f'] },
  { id: 'desert', name: 'ذهب الصحرا',   emoji: '🏜️', note: 'دافي زي الرمل',        hue: 118,  sat: 1.05, bright: 1,    swatch: ['#5a1d0c', '#7a3a10', '#ffb347'] },
  { id: 'nile',   name: 'زمرد النيل',   emoji: '🌿', note: 'أخضر هادي ومريح',      hue: -105, sat: 1.05, bright: 1,    swatch: ['#06382f', '#0b5a49', '#7be3b0'] },
  { id: 'sky',    name: 'سما زرقا',     emoji: '☁️', note: 'أزرق صافي ومنعش',      hue: -55,  sat: 1.1,  bright: 1.03, swatch: ['#0a2f6b', '#1556b8', '#9fd4ff'] },
  { id: 'rose',   name: 'ورد وجوهر',    emoji: '🌸', note: 'وردي ناعم ولامع',      hue: 52,   sat: 1.08, bright: 1.03, swatch: ['#6b0f45', '#b3226f', '#ffc0dc'] },
  { id: 'neon',   name: 'نيون ليلي',    emoji: '⚡', note: 'ألوان فاقعة بنبض ستايل', hue: -78,  sat: 1.45, bright: 1.02, swatch: ['#03213d', '#05445e', '#35f0ff'] },
  { id: 'black',  name: 'أسود بلاك',    emoji: '🖤', note: 'أسود غامق وذهبي',        hue: 0,    sat: 1,    bright: 1,    swatch: ['#000000', '#0c0c0c', '#ffd23f'] },
  { id: 'noir',   name: 'رمادي أنيق',   emoji: '🖤', note: 'هادي ومحايد',          hue: 0,    sat: 0.5, bright: 0.96, swatch: ['#1a1a22', '#2c2c38', '#d9c27a'] },
];

const KEY = 'bank-elhaz-theme';
const listeners = new Set<() => void>();
let current: ThemeId = 'base';

const find = (id: string | null | undefined) => THEMES.find((t) => t.id === id);

export function getTheme(): ThemeId { return current; }

export function applyTheme(id: ThemeId) {
  const t = find(id) ?? THEMES[0];
  current = t.id;
  const r = document.documentElement;
  r.setAttribute('data-theme', t.id);
  r.style.setProperty('--th-filter', (t.hue === 0 && t.sat === 1 && t.bright === 1) ? 'none' : `hue-rotate(${t.hue}deg) saturate(${t.sat}) brightness(${t.bright})`);
  r.style.setProperty('--th-counter', (t.hue === 0 && t.sat === 1 && t.bright === 1) ? 'none' : `brightness(${(1 / t.bright).toFixed(4)}) saturate(${(1 / t.sat).toFixed(4)}) hue-rotate(${-t.hue}deg)`);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.swatch[0]);
  listeners.forEach((l) => l());
}

export function setTheme(id: ThemeId) {
  try { localStorage.setItem(KEY, id); } catch { /* التخزين مقفول */ }
  applyTheme(id);
}

export function subscribeTheme(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** يقرا من الرابط ثم من التخزين، ويطبّق — بيتنادى مرة واحدة قبل أول رسم */
export function initTheme() {
  let id: string | null = null;
  try { id = new URLSearchParams(location.search).get('theme'); } catch { /* ignore */ }
  if (!find(id)) { try { id = localStorage.getItem(KEY); } catch { id = null; } }
  applyTheme((find(id)?.id ?? 'base') as ThemeId);
}
