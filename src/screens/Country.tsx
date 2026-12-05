/**
 * شاشة اختيار الطور — كروت متحركة + شرح قصير + خلفية بتتغيّر مع كل طور.
 * =====================================================================
 * · الأطوار من `TOURS` (مصر / الجيزة / القاهرة / إسكندرية) — كل طور كارت متحرك
 * · كل كارت فيه: رمز بلون الطور، الاسم، سطر تعريفي — والكارت المختار بيتكبّر وبيتوهّج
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
import { CityBackdrop, usePreloadCityImages } from '../ui/CityBackdrop';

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

export function CountryScreen({ currentId, onBack, onConfirm }: {
  currentId: string;
  onBack: () => void;
  onConfirm: (c: Country) => void;
}) {
  const [countryId, setCountryId] = useState(currentId);
  const [showRegions, setShowRegions] = useState(false);
  usePreloadCityImages();
  const tour = tourOf(countryId);
  const country = countryOf(tour.id);

  /* المعالم ليست وحدات إدارية — تُستبعد من قائمة المحافظات */
  const regions = [...country.places, ...country.extra].filter((p) => p.type !== 'landmark');

  return (
    <div dir="rtl" className="relative h-full w-full overflow-hidden bg-app">
      {/* خلفية الطور — طبقة جديدة بتتلاشى فوق اللي قبلها مع كل تبديل */}
      <CityBackdrop tour={tour} />

      <div className="relative mx-auto flex h-full w-full max-w-[560px] flex-col gap-[var(--sp-3)] overflow-y-auto px-[var(--sp-4)] py-[var(--sp-4)]">

        {/* العنوان */}
        <div className="flex shrink-0 items-center gap-[var(--sp-2)]">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <div className="flex min-w-0 flex-col">
            <h2 className="font-display text-[22px] font-extrabold leading-none text-[var(--c-gold)] sm:text-[28px]">
              اختار الطور
            </h2>
            <span className="mt-[var(--sp-1)] text-[11px] font-bold leading-tight text-white/65">
              كل طور خريطة وأسعاره — بص على الشرح قبل ما تبدأ
            </span>
          </div>
        </div>

        {/* كروت الأطوار */}
        <div className="grid shrink-0 grid-cols-2 gap-[var(--sp-2)]">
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
                  background: on
                    ? `linear-gradient(160deg, ${t.a}33, ${t.b}22), rgba(255,255,255,.10)`
                    : 'rgba(255,255,255,.07)',
                  boxShadow: on ? `0 0 0 2px ${t.glow}, 0 10px 26px -10px ${t.glow}` : '0 6px 16px -12px #000',
                  ['--tw-ring-color' as string]: on ? t.glow : 'rgba(255,255,255,.16)',
                }}
              >
                <span
                  className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-[16px] leading-none"
                  style={{ background: `linear-gradient(160deg, ${t.a}, ${t.b})`, boxShadow: on ? `0 0 12px ${t.glow}` : 'none' }}
                >
                  {t.icon}
                </span>
                <span className="w-full text-[13px] font-black leading-tight text-white">{t.nameAr}</span>
                <span className="w-full text-[length:var(--g-fs-9-5)] font-bold leading-[1.25] text-white/70">{t.tag}{t.id === 'eg' ? ` · ${regionCount(countryOf(t.id))} محافظة` : ''}</span>
                <span className="mt-[var(--sp-1)] h-[3px] w-full rounded-full" style={{ background: `linear-gradient(90deg, ${t.a}, ${t.b})`, opacity: on ? 1 : .45 }} />
              </button>
            );
          })}
        </div>

        {/* شرح الطور المختار */}
        <div
          key={`d-${tour.id}`}
          className="fade-in shrink-0 rounded-[var(--rad-md)] bg-[var(--g-white-08)] p-[var(--sp-3)] ring-1 ring-white/15"
          style={{ borderRight: `3px solid ${tour.glow}` }}
        >
          <div className="mb-[var(--sp-1)] flex items-center justify-between gap-[var(--sp-2)]">
            <span className="text-[12.5px] font-black" style={{ color: tour.glow }}>{tour.nameAr}</span>
            <span className="rounded-full bg-[var(--g-white-12)] px-[var(--sp-2)] py-0.5 text-[10px] font-black text-white/70">
              {regions.length} {country.adminUnit.many}
            </span>
          </div>
          <p className="text-[11px] font-bold leading-[1.55] text-white/85">{tour.desc}</p>
        </div>

        {/* معاينة المحافظات (مقفولة افتراضيًا) */}
        <button
          type="button"
          onClick={() => setShowRegions((v) => !v)}
          className="shrink-0 self-start rounded-full bg-[var(--g-white-10)] px-[var(--sp-3)] py-[var(--sp-1)] text-[11px] font-black text-white/80 ring-1 ring-white/15"
        >
          {showRegions ? '▲ اخفي المحافظات' : '▼ شوف المحافظات'}
        </button>

        {showRegions && (
          <div className="fade-in min-h-0 shrink-0">
            <div className="scroll-y max-h-[46vh] overflow-y-auto rounded-[var(--rad-md)] bg-[var(--g-white-08)] p-[var(--sp-2)] ring-1 ring-white/15">
              {country.id === 'eg' && EG_GROUPS.every((g) => g.names.every((n) => regions.some((r) => r.nameAr === n))) ? (
                <div className="flex flex-col gap-[var(--sp-3)]">
                  {EG_GROUPS.map((g) => (
                    <div key={g.title}>
                      <div className="mb-[var(--sp-1)] flex items-center gap-[var(--sp-1)] px-0.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 8px ${g.color}` }} />
                        <span className="text-[12px] font-black" style={{ color: g.color }}>{g.title}</span>
                        <span className="h-px flex-1" style={{ background: `${g.color}40` }} />
                        <span className="text-[10px] font-black text-white/55">{g.names.length}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-[var(--sp-1)]">
                        {g.names.map((n) => {
                          const t = thumbOf(n) ?? extraThumbUrl(n);
                          return (
                            <div key={n} className="flex min-w-0 flex-col items-center gap-0.5 rounded-[var(--rad-sm)] bg-[var(--g-white-10)] px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${g.color}` }}>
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
                            <span className="text-[10px] font-black text-white/55">{g.items.length}</span>
                          </div>
                          <div className="grid grid-cols-5 gap-[var(--sp-1)]">
                            {g.items.map((r) => {
                              const t = r.tile !== undefined ? placeImageUrl(country.id, r.tile, 'thumb') : extraThumbUrl(r.nameAr);
                              return (
                                <div key={r.id} className="flex min-w-0 flex-col items-center gap-0.5 rounded-[var(--rad-sm)] bg-[var(--g-white-10)] px-1 py-1.5 ring-1 ring-white/12" style={{ borderTop: `2px solid ${color}` }}>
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

        <div className="mt-auto shrink-0 pt-[var(--sp-1)]">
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
