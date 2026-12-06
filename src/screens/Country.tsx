/**
 * شاشة اختيار الطور: كروت متحركة + شرح قصير + خلفية بتتغيّر مع كل طور.
 * =====================================================================
 * · الأطوار من `TOURS` (مصر / الجيزة / القاهرة / إسكندرية)، كل طور كارت متحرك
 * · كل كارت فيه: رمز بلون الطور، الاسم، سطر تعريفي، والكارت المختار بيتكبّر وبيتوهّج
 * · تحت الكروت: شرح الطور المختار + عدد الوحدات + زر البدء
 * · خلفية الشاشة كلها بتتبدّل بلون الطور المختار (طبقة بتتلاشى فوق القديمة)
 * · معاينة المحافظات موجودة زي ما هي لكن مقفولة افتراضيًا (زرار «شوف المحافظات»)
 */
import { useState } from 'react';
import { Button, IconButton } from '../ui/kit';
import { countryOf } from '../game/countries';
import type { Country } from '../game/countries';
import { sfx } from '../game/sfx';
import { EGYPT_IMAGES, placeImageUrl } from '../game/place-images';
import { GROUP_ORDER } from '../game/countries';
import { extraThumbUrl } from '../game/extra-images';
import { regionCount } from '../ui/RegionGroups';
import { TOURS, tourOf } from '../game/tours';
import { CartoonBackdrop } from '../ui/CartoonBackdrop';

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

const TOUR_LIST = Object.values(TOURS);
const TOUR_THUMB: Record<string, string> = { eg: 'thumbs/gov_luxor_island.webp', giza: 'thumbs/gov_giza_island.webp', cairo: 'thumbs/gov_cairo_island.webp', alex: 'thumbs/gov_alex_island.webp' };
const tourThumb = (id: string): string | null => (TOUR_THUMB[id] ? `${import.meta.env.BASE_URL}images/egypt/${TOUR_THUMB[id]}` : null);

export function CountryScreen({ currentId, onBack, onConfirm }: {
  currentId: string;
  onBack: () => void;
  onConfirm: (c: Country) => void;
}) {
  const [countryId, setCountryId] = useState(currentId);
  const [showRegions, setShowRegions] = useState(false);
  const tour = tourOf(countryId);
  const country = countryOf(tour.id);

  /* المعالم ليست وحدات إدارية، تُستبعد من قائمة المحافظات */
  const regions = [...country.places, ...country.extra].filter((p) => p.type !== 'landmark');

  return (
    <div dir="rtl" className="relative h-full w-full overflow-hidden" style={{ background: '#1c0733' }}>
      {/* خلفية الطور: طبقة جديدة بتتلاشى فوق اللي قبلها مع كل تبديل */}
      <CartoonBackdrop pyramids="side" />

      <div className="relative mx-auto flex h-full w-full max-w-[560px] flex-col gap-[var(--sp-3)] overflow-y-auto px-[var(--sp-4)] py-[var(--sp-4)] md:max-w-[880px] md:justify-center">

        {/* العنوان */}
        <div className="flex shrink-0 items-center gap-[var(--sp-2)]">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="font-display text-[26px] font-extrabold leading-none text-white sm:text-[34px]" style={{ textShadow: '0 3px 0 #2a1470, 2px 0 0 #2a1470, -2px 0 0 #2a1470, 0 -2px 0 #2a1470' }}>
              اختار الطور
            </h2>
            <span className="mt-[var(--sp-1)] text-[12px] font-extrabold leading-tight text-[#e6d9ff]">
              كل طور وأسعاره. بص قبل ما تبدأ
            </span>
          </div>
        </div>

        {/* كروت الأطوار */}
        <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-[var(--sp-2)] md:flex-none md:grid-cols-4">
          {TOUR_LIST.map((t, i) => {
            const on = t.id === tour.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { if (!on) sfx.click?.(); setCountryId(t.id); }}
                className="tour-card pop-in relative flex min-w-0 flex-col items-center gap-[var(--sp-1)] rounded-[var(--rad-md)] px-[var(--sp-2)] py-[var(--sp-2)] text-center ring-1 transition-all duration-300 ease-out"
                style={{
                  animationDelay: `${i * 70}ms`,
                  transform: on ? 'scale(1.035)' : 'scale(1)',
                  background: on ? '#3b2796' : '#2a1a66',
                  border: `4px solid ${on ? t.glow : '#ffffff'}`,
                  boxShadow: on ? `0 6px 0 #1b1340, 0 0 0 3px ${t.b}` : '0 6px 0 #1b1340',
                  ['--tw-ring-color' as string]: 'transparent',
                }}
              >
                <span className="flex min-h-[84px] w-full flex-1 items-center justify-center rounded-[var(--rad-sm)]" style={{ background: 'linear-gradient(180deg,#bfe9ff,#e8f8ff)', border: `3px solid ${t.b}` }}>
                  {tourThumb(t.id) ? <img src={tourThumb(t.id)!} alt="" draggable={false} className="h-full w-auto max-w-full select-none object-contain drop-shadow" /> : <span className="text-[34px] leading-none">{t.icon}</span>}
                </span>
                <span className="w-full text-[13px] font-black leading-tight text-white">{t.nameAr}</span>
                <span className="w-full text-[length:var(--g-fs-12)] font-bold leading-[1.25] text-white">{t.tag}{t.id === 'eg' ? ` · ${regionCount(countryOf(t.id))} محافظة` : ''}</span>
                <span className="mt-[var(--sp-1)] h-[3px] w-full rounded-full" style={{ background: `linear-gradient(90deg, ${t.a}, ${t.b})`, opacity: on ? 1 : .45 }} />
              </button>
            );
          })}
        </div>

        {/* شرح الطور المختار */}
        <div
          key={`d-${tour.id}`}
          className="fade-in shrink-0 rounded-[var(--rad-md)] p-[var(--sp-3)]"
          style={{ background: '#2a1a66', border: '4px solid #ffffff', boxShadow: '0 6px 0 #1b1340' }}
        >
          <div className="mb-[var(--sp-1)] flex items-center justify-between gap-[var(--sp-2)]">
            <span className="text-[12.5px] font-black" style={{ color: tour.glow }}>{tour.nameAr}</span>
            <span className="rounded-full px-[var(--sp-2)] py-0.5 text-[10px] font-black text-white" style={{ background: '#4a35b0' }}>
              {regions.length} {country.adminUnit.many}
            </span>
          </div>
          <p className="text-[12px] font-bold leading-[1.55] text-white">{tour.desc}</p>
        </div>

        {/* معاينة المحافظات (مقفولة افتراضيًا) */}
        <button
          type="button"
          onClick={() => setShowRegions((v) => !v)}
          className="shrink-0 self-start rounded-full px-[var(--sp-3)] py-[var(--sp-1)] text-[12px] font-black text-white" style={{ background: '#2a1a66', border: '3px solid #ffffff', boxShadow: '0 4px 0 #1b1340' }}
        >
          {showRegions ? '▲ اخفي المحافظات' : '▼ شوف المحافظات'}
        </button>

        {showRegions && (
          <div className="fade-in min-h-0 shrink-0">
            <div className="scroll-y max-h-[46vh] overflow-y-auto rounded-[var(--rad-md)] p-[var(--sp-2)]" style={{ background: '#2a1a66', border: '4px solid #ffffff', boxShadow: '0 6px 0 #1b1340' }}>
              {country.id === 'eg' && EG_GROUPS.every((g) => g.names.every((n) => regions.some((r) => r.nameAr === n))) ? (
                <div className="flex flex-col gap-[var(--sp-3)]">
                  {EG_GROUPS.map((g) => (
                    <div key={g.title}>
                      <div className="mb-[var(--sp-1)] flex items-center gap-[var(--sp-1)] px-0.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 8px ${g.color}` }} />
                        <span className="text-[12px] font-black" style={{ color: g.color }}>{g.title}</span>
                        <span className="h-px flex-1" style={{ background: `${g.color}40` }} />
                        <span className="text-[10px] font-black text-white">{g.names.length}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-[var(--sp-1)]">
                        {g.names.map((n) => {
                          const t = thumbOf(n) ?? extraThumbUrl(n);
                          return (
                            <div key={n} className="flex min-w-0 flex-col items-center gap-0.5 rounded-[var(--rad-sm)] bg-[#3b2796] px-1 py-1.5" style={{ borderTop: `2px solid ${g.color}` }}>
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
                <div className="flex flex-col gap-[var(--sp-3)]">
                  {[...GROUP_ORDER.map((gid) => ({ gid: gid as string, title: country.groupNames[gid], items: regions.filter((r) => r.group === gid && r.tile !== undefined) })),
                    { gid: 'extra', title: 'أماكن أخرى', items: regions.filter((r) => r.tile === undefined) }]
                    .filter((g) => g.items.length > 0)
                    .map((g) => {
                      const color = GROUP_COLORS[g.gid] ?? '#a78bfa';
                      return (
                        <div key={g.gid}>
                          <div className="mb-[var(--sp-1)] flex items-center gap-[var(--sp-1)] px-0.5">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                            <span className="text-[12px] font-black" style={{ color }}>{g.title}</span>
                            <span className="h-px flex-1" style={{ background: `${color}40` }} />
                            <span className="text-[10px] font-black text-white">{g.items.length}</span>
                          </div>
                          <div className="grid grid-cols-5 gap-[var(--sp-1)]">
                            {g.items.map((r) => {
                              const t = r.tile !== undefined ? placeImageUrl(country.id, r.tile, 'thumb') : extraThumbUrl(r.nameAr);
                              return (
                                <div key={r.id} className="flex min-w-0 flex-col items-center gap-0.5 rounded-[var(--rad-sm)] bg-[#3b2796] px-1 py-1.5" style={{ borderTop: `2px solid ${color}` }}>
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
        )}

        <div className="mt-auto shrink-0 pt-[var(--sp-1)] md:mt-0">
          <Button
            variant="gold" size="lg" glow className="w-full"
            onClick={() => { sfx.win(); onConfirm(country); }}
          >
            ابدأ بـ {tour.nameAr}
          </Button>
        </div>
      </div>
    </div>
  );
}
