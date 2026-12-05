/**
 * عرض محافظات/مناطق الدولة: مجموعات ملونة بعدد + كروت بصور مصغرة.
 * نفس شكل شاشة «دولتك ومحافظتك» في النسخة المحلية، ومشترك مع الأونلاين.
 */
import { EGYPT_IMAGES, placeImageUrl } from '../game/place-images';
import { GROUP_ORDER } from '../game/countries';
import type { Country } from '../game/countries';

const GROUP_COLORS: Record<string, string> = {
  sky: '#38bdf8', red: '#f87171', orange: '#fb923c', teal: '#2dd4bf',
  green: '#4ade80', pink: '#f472b6', gold: '#fbbf24', brown: '#c08457',
};

/* مصر: ترتيب المحافظات حسب الإقليم */
const EG_GROUPS: { title: string; color: string; names: string[] }[] = [
  { title: 'القاهرة الكبرى', color: '#fb923c', names: ['القاهرة', 'الجيزة', 'القليوبية'] },
  { title: 'الدلتا', color: '#4ade80', names: ['الغربية', 'المنوفية', 'الدقهلية', 'كفر الشيخ', 'دمياط', 'الشرقية', 'البحيرة'] },
  { title: 'القناة', color: '#38bdf8', names: ['بورسعيد', 'الإسماعيلية', 'السويس'] },
  { title: 'الساحل الشمالي', color: '#22d3ee', names: ['الإسكندرية', 'مطروح'] },
  { title: 'الصعيد', color: '#fbbf24', names: ['الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'الوادي الجديد'] },
  { title: 'البحر الأحمر وسيناء', color: '#f472b6', names: ['البحر الأحمر', 'جنوب سيناء', 'شمال سيناء'] },
];
export const thumbOf = (name: string): string | null => {
  const f = EGYPT_IMAGES.find((i) => i.name === name)?.file;
  return f ? `${import.meta.env.BASE_URL}images/egypt/thumbs/${f.replace(/\.png$/, '.webp')}` : null;
};


/** القائمة داخل الإطار الزجاجي (بدون العنوان) */
export function RegionGroups({ country }: { country: Country }) {
  const regions = [...country.places, ...country.extra].filter((p) => p.type !== 'landmark');
  return (
    <div className="scroll-y max-h-[56vh] overflow-y-auto rounded-2xl bg-[var(--g-white-08)] p-3 ring-1 ring-white/15">
      {country.id === 'eg' && EG_GROUPS.every((g) => g.names.every((n) => regions.some((r) => r.nameAr === n))) ? (
              <div className="flex flex-col gap-4">
                {EG_GROUPS.map((g) => (
                  <div key={g.title}>
                    <div className="mb-2 flex items-center gap-2 px-0.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 8px ${g.color}` }} />
                      <span className="text-[12px] font-black" style={{ color: g.color }}>{g.title}</span>
                      <span className="h-px flex-1" style={{ background: `${g.color}40` }} />
                      <span className="text-[10px] font-black text-white/55">{g.names.length}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {g.names.map((n) => {
                        const t = thumbOf(n);
                        return (
                          <div key={n} className="flex min-w-0 flex-col items-center gap-0.5 rounded-xl bg-[var(--g-white-10)] px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${g.color}` }}>
                            <div className="flex h-8 w-full items-center justify-center">
                              {t ? <img src={t} alt="" draggable={false} className="h-full w-auto max-w-full select-none object-contain" /> : <span className="text-[18px]">📍</span>}
                            </div>
                            <span className="w-full truncate text-center text-[10px] font-bold leading-tight text-white">{n}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {[...GROUP_ORDER.map((gid) => ({ gid: gid as string, title: country.groupNames[gid], items: regions.filter((r) => r.group === gid && r.tile !== undefined) })),
                  { gid: 'extra', title: 'أماكن أخرى', items: regions.filter((r) => r.tile === undefined) }]
                  .filter((g) => g.items.length > 0)
                  .map((g) => {
                    const color = GROUP_COLORS[g.gid] ?? '#a78bfa';
                    return (
                      <div key={g.gid}>
                        <div className="mb-2 flex items-center gap-2 px-0.5">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                          <span className="text-[12px] font-black" style={{ color }}>{g.title}</span>
                          <span className="h-px flex-1" style={{ background: `${color}40` }} />
                          <span className="text-[10px] font-black text-white/55">{g.items.length}</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {g.items.map((r) => {
                            const t = r.tile !== undefined ? placeImageUrl(country.id, r.tile, 'thumb') : null;
                            return (
                              <div key={r.id} className="flex min-w-0 flex-col items-center gap-0.5 rounded-xl bg-[var(--g-white-10)] px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${color}` }}>
                                <div className="flex h-8 w-full items-center justify-center">
                                  {t ? <img src={t} alt="" draggable={false} className="h-full w-auto max-w-full select-none object-contain" /> : <span className="text-[18px]">📍</span>}
                                </div>
                                <span className="w-full truncate text-center text-[10px] font-bold leading-tight text-white">{r.nameAr}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
    </div>
  );
}

export const regionCount = (country: Country) => [...country.places, ...country.extra].filter((p) => p.type !== 'landmark').length;
