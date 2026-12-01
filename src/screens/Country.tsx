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

export function CountryScreen({ currentId, onBack, onConfirm }: {
  currentId: string;
  onBack: () => void;
  onConfirm: (c: Country) => void;
}) {
  const [countryId, setCountryId] = useState(currentId);
  const country = countryOf(countryId);

  /* المعالم ليست وحدات إدارية — تُستبعد من قائمة المحافظات */
  const regions = country.places.filter((p) => p.type !== 'landmark');

  return (
    <div dir="rtl" className="bg-app h-full w-full overflow-hidden">
      <div className="mx-auto flex h-full w-full max-w-[520px] flex-col justify-center gap-3 overflow-y-auto px-4 py-4 sm:gap-3.5">

        {/* العنوان */}
        <div className="flex items-center gap-2">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <h2 className="font-display text-[24px] font-extrabold leading-none text-[#FFD23F] sm:text-[30px]">
            دولتك ومحافظتك
          </h2>
        </div>

        {/* 1) الدولة */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-black text-white/80 sm:text-[13.5px]">اختر الدولة</span>
          <CountrySelect value={country.id} onChange={(c) => setCountryId(c.id)} ariaLabel="اختر الدولة" />
        </div>

        {/* 2) المحافظات — عرض فقط، تتبدّل فورًا مع الدولة */}
        <div className="flex min-h-0 flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[12.5px] font-black text-white/80 sm:text-[13.5px]">{country.adminUnit.many}</span>
            <span className="rounded-full bg-white/12 px-2.5 py-px text-[10.5px] font-black text-white/70">
              {regions.length}
            </span>
          </div>
          <div className="scroll-y max-h-[38vh] overflow-y-auto rounded-2xl bg-white/8 p-2 ring-1 ring-white/15">
            <div className="flex flex-wrap gap-1.5">
              {regions.map((p) => (
                <span
                  key={p.id}
                  className="rounded-xl bg-white/14 px-2.5 py-1 text-[11.5px] font-bold leading-tight text-white ring-1 ring-white/15"
                >
                  {p.nameAr}
                </span>
              ))}
            </div>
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
