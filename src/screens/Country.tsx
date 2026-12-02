/**
 * شاشة اختيار الدولة — قائمة منسدلة واحدة + عرض محافظات الدولة المختارة.
 * =====================================================================
 * · «اختر الدولة»: 22 دولة عربية، علم SVG + الاسم + العملة (بلا أكواد)
 * · بعد الاختيار تظهر محافظات/ولايات/إمارات الدولة **للعرض فقط** (بدون اختيار)
 * · المسمّى الإداري من بيانات الدولة (`country.adminUnit`) — لا افتراض «محافظة»
 * · كل البيانات من `COUNTRIES` — ولا تكرار لأي بيانات داخل الواجهة
 */
import { useState } from 'react';
import { Button, IconButton } from '../ui/kit';
import { CountrySelect } from '../ui/CountrySelect';
import { countryOf } from '../game/countries';
import type { Country } from '../game/countries';
import { sfx } from '../game/sfx';
import { EGYPT_IMAGES, placeImageUrl } from '../game/place-images';
import { GROUP_ORDER } from '../game/countries';
import { extraThumbUrl } from '../game/extra-images';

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
const thumbOf = (name: string): string | null => {
  const f = EGYPT_IMAGES.find((i) => i.name === name)?.file;
  return f ? `${import.meta.env.BASE_URL}images/egypt/thumbs/${f.replace(/\.png$/, '.webp')}` : null;
};

export function CountryScreen({ currentId, onBack, onConfirm }: {
  currentId: string;
  onBack: () => void;
  onConfirm: (c: Country) => void;
}) {
  const [countryId, setCountryId] = useState(currentId);
  const country = countryOf(countryId);

  /* المعالم ليست وحدات إدارية — تُستبعد من قائمة المحافظات */
  const regions = [...country.places, ...country.extra].filter((p) => p.type !== 'landmark');

  return (
    <div dir="rtl" className="bg-app h-full w-full overflow-hidden">
      <div className="mx-auto flex h-full w-full max-w-[520px] flex-col justify-center gap-5 overflow-y-auto px-5 py-6">

        {/* العنوان */}
        <div className="flex items-center gap-2">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <h2 className="font-display text-[24px] font-extrabold leading-none text-[var(--c-gold)] sm:text-[30px]">
            دولتك ومحافظتك
          </h2>
        </div>

        {/* 1) الدولة */}
        <div className="flex flex-col gap-2">
          <span className="text-[12.5px] font-black text-white/80 sm:text-[13.5px]">اختر الدولة</span>
          <CountrySelect value={country.id} onChange={(c) => setCountryId(c.id)} ariaLabel="اختر الدولة" />
        </div>

        {/* 2) المحافظات — عرض فقط، تتبدّل فورًا مع الدولة */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[12.5px] font-black text-white/80 sm:text-[13.5px]">{country.adminUnit.many}</span>
            <span className="rounded-full bg-white/12 px-2.5 py-px text-[10.5px] font-black text-white/70">
              {regions.length}
            </span>
          </div>
          <div className="scroll-y max-h-[56vh] overflow-y-auto rounded-2xl bg-white/8 p-3 ring-1 ring-white/15">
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
                        const t = thumbOf(n) ?? extraThumbUrl(n);
                        return (
                          <div key={n} className="flex min-w-0 flex-col items-center gap-0.5 rounded-xl bg-white/10 px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${g.color}` }}>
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
                            const t = r.tile !== undefined ? placeImageUrl(country.id, r.tile, 'thumb') : extraThumbUrl(r.nameAr);
                            return (
                              <div key={r.id} className="flex min-w-0 flex-col items-center gap-0.5 rounded-xl bg-white/10 px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${color}` }}>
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
        </div>

        <Button
          variant="gold" size="lg" glow className="w-full"
          onClick={() => { sfx.win(); onConfirm(country); }}
        >
          ابدأ بـ {country.nameAr}
        </Button>
      </div>
    </div>
  );
}
