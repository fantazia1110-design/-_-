import { CHARS } from './data';

/** ألوان اللاعبين (مشتركة بين كل الأنماط: غرف، أونلاين، ضد الكمبيوتر، نفس الجهاز). اللون فريد جوه المباراة. */
export const PALETTE: { hex: string; name: string }[] = [
  { hex: '#F5B700', name: 'ذهبي' }, { hex: '#22B455', name: 'أخضر' }, { hex: '#EF3E4A', name: 'أحمر' }, { hex: '#3B82F6', name: 'أزرق' },
  { hex: '#8A4BE0', name: 'بنفسجي' }, { hex: '#F08A3F', name: 'برتقالي' }, { hex: '#F063B8', name: 'وردي' }, { hex: '#20B8C4', name: 'تركواز' },
  { hex: '#9BD43A', name: 'ليموني' }, { hex: '#8B5A2B', name: 'بني' }, { hex: '#5B6B8C', name: 'رمادي' }, { hex: '#2B2B35', name: 'أسود' },
];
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
