import { CHARS } from './data';

/** ألوان اللاعبين (مشتركة بين كل الأنماط: غرف، أونلاين، ضد الكمبيوتر، نفس الجهاز). اللون فريد جوه المباراة. */
export const PALETTE: { hex: string; name: string }[] = [
  { hex: '#FFD84D', name: 'ذهبي' },
  { hex: '#FFE9A3', name: 'ذهبي فاتح' },
  { hex: '#C81E78', name: 'ماجنتا' },
  { hex: '#A8145F', name: 'ماجنتا غامق' },
  { hex: '#FFA8D4', name: 'وردي فاتح' },
  { hex: '#1F7A8C', name: 'تركواز غامق' },
  { hex: '#2AA5B8', name: 'تركواز' },
  { hex: '#7FD6E0', name: 'تركواز فاتح' },
  { hex: '#D9BEFF', name: 'ليلكي فاتح' },
  { hex: '#2E1E6E', name: 'موف غامق' },
  { hex: '#241255', name: 'أرجواني' },
  { hex: '#3F6B2E', name: 'زيتوني' },
];
/** ترتيب عرض شبكة الألوان (4×3) بتدرّج من الأحمر للأسود، العرض بس، ومنطق الألوان نفسه ما اتغيرش */
export const PALETTE_GRID = ['#FFD84D', '#FFE9A3', '#C81E78', '#A8145F', '#FFA8D4', '#1F7A8C', '#2AA5B8', '#7FD6E0', '#D9BEFF', '#2E1E6E', '#241255', '#3F6B2E'];
export const paletteGrid = () => {
  const out = PALETTE_GRID.map((h) => PALETTE.find((p) => p.hex.toLowerCase() === h.toLowerCase())).filter(Boolean) as { hex: string; name: string }[];
  return out.length === PALETTE.length ? out : PALETTE;
};
const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
export const charColor = (id: string) => CHARS.find((c) => c.id === id)?.color ?? PALETTE[0].hex;
/** لون الشخصية الأصلي لو فاضي، وإلا أول لون فاضي في اللوحة. */
export function freeColor(used: (string | undefined)[], prefer?: string): string {
  if (prefer && !used.some((u) => same(u, prefer))) return prefer;
  return (PALETTE.find((p) => !used.some((u) => same(u, p.hex))) ?? PALETTE[0]).hex;
}
/** يوزّع ألوان على مقاعد: اللي اختار لون ياخده، والباقي ياخد لون شخصيته لو فاضي وإلا أول لون فاضي. */
export function assignColors(seats: { id: string; color?: string }[]): string[] {
  const out: (string | undefined)[] = seats.map((s) => s.color);
  seats.forEach((s, i) => { if (!out[i]) out[i] = freeColor(out, charColor(s.id)); });
  return out as string[];
}
export const sameColor = same;

/* ---------- ألوان اللاعب: مصدر واحد لكل الشاشات (الخلفية والحدود والنص) + حساب التباين ---------- */
const toRgb = (h: string): [number, number, number] => { const x = h.replace('#', ''); const f = x.length === 3 ? x.split('').map((d) => d + d).join('') : x; return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)]; };
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** مزج لونين: t=0 → a، t=1 → b */
export const mixColor = (a: string, b: string, t: number) => { const x = toRgb(a), y = toRgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lumOf = (hex: string) => { const [r, g, b] = toRgb(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrastOf = (a: string, b: string) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const INK = '#1B1340';
/** نسخة أغمق من لون سطح لحد ما النص الأبيض عليها يوصل تباين 4.5 */
export function darkSurface(color: string, min = 4.5): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  let c = color;
  for (let i = 0; i < 40 && contrastOf('#FFFFFF', c) < min; i++) c = mixColor(c, '#000000', 0.05);
  return c;
}
/** أنسب لون نص (أبيض أو داكن) فوق خلفية أو أكتر، بيختار الأعلى تباينًا في أسوأ نقطة */
export function inkFor(...bgs: string[]): string {
  const w = Math.min(...bgs.map((b) => contrastOf('#FFFFFF', b)));
  const d = Math.min(...bgs.map((b) => contrastOf(INK, b)));
  return w >= d ? '#FFFFFF' : INK;
}
/** لون نص مضمون 4.5 على خلفية ملونة: أبيض لو كفى، وإلا حبر غامق متدرّج */
export function textOn(bg: string, min = 4.5): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(bg)) return '#FFFFFF';
  if (contrastOf('#FFFFFF', bg) >= min) return '#FFFFFF';
  let c = INK;
  for (let i = 0; i < 40 && contrastOf(c, bg) < min; i++) c = mixColor(c, '#000000', 0.05);
  return c;
}
/** يقرّب لون نص من الأسود (أو الأبيض) لحد ما يوصل لتباين 4.5 على الخلفية دي */
export function legibleOn(fg: string, bg: string, min = 4.5): string {
  const toward = lumOf(bg) > 0.4 ? '#000000' : '#FFFFFF';
  let c = fg;
  for (let i = 0; i < 20 && contrastOf(c, bg) < min; i++) c = mixColor(c, toward, 0.12);
  return c;
}
/** «جلد» اللاعب: كل شاشة بتاخد منه نفس الألوان من لون اللاعب الحالي (اللي اختاره أو لون شخصيته) */
export function skinOf(color: string) {
  const dark = mixColor(color, '#000000', 0.32);
  const deep = mixColor(color, '#000000', 0.58);
  const light = mixColor(color, '#FFFFFF', 0.84);
  return { color, dark, deep, light, ink: inkFor(color), inkOnLight: legibleOn(mixColor(color, '#000000', 0.45), light), inkOnDeep: inkFor(deep) };
}
