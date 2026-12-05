import { useEffect, useState } from 'react';
import { THEMES, getTheme, setTheme, subscribeTheme } from './themes';
import type { ThemeId } from './themes';
import { sfx } from '../game/sfx';

/** قسم «شكل اللعبة» في الإعدادات — بنفس ستايل باقي الأقسام */
export function ThemeSection() {
  const [cur, setCur] = useState<ThemeId>(getTheme);
  useEffect(() => subscribeTheme(() => setCur(getTheme())), []);
  return (
    <section className="relative overflow-hidden rounded-[24px] border-[3px] border-white/65 bg-[#FFF8E8] shadow-[0_5px_0_rgba(43,38,112,.16),0_12px_22px_rgba(20,10,60,.18)]">
      <div className="relative flex items-center gap-2 px-3 py-1.5" style={{ background: 'linear-gradient(160deg,#e0509a,#9c1f6a)' }}>
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-[var(--g-white-20)]" aria-hidden />
        <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-[var(--g-white-22)] text-[15px] ring-1 ring-white/45" aria-hidden>🎨</span>
        <h2 className="relative text-[14px] font-black text-white drop-shadow-[0_1px_0_rgba(0,0,0,.25)]">شكل اللعبة</h2>
        <span className="relative mr-auto text-[10px] font-bold text-white/80">يتغيّر فورًا</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-4">
        {THEMES.map((t) => {
          const on = cur === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => { sfx.click(); setTheme(t.id); }}
              className="flex flex-col items-stretch gap-1 rounded-2xl p-1.5 text-right transition-transform active:translate-y-[1px]"
              style={{
                background: on ? 'linear-gradient(180deg,#FFD23F33,#FF9A1F22)' : 'rgba(43,38,112,.06)',
                boxShadow: on ? 'inset 0 0 0 2.5px #FF9A1F' : 'inset 0 0 0 1.5px rgba(43,38,112,.12)',
              }}
            >
              {/* معاينة بألوان الثيم النهائية (th-keep بيلغي فلتر الثيم الحالي) */}
              <div className="th-keep relative h-[44px] overflow-hidden rounded-xl" style={{ background: `linear-gradient(150deg,${t.swatch[1]},${t.swatch[0]})`, boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.35)' }}>
                <span className="absolute right-1.5 top-1.5 h-2 w-9 rounded-full" style={{ background: t.swatch[2] }} />
                <span className="absolute right-1.5 top-5 h-1.5 w-6 rounded-full bg-[var(--g-light-50)]" />
                <span className="absolute bottom-1.5 left-1.5 text-[16px]">{t.emoji}</span>
              </div>
              <div className="text-[11.5px] font-black leading-tight text-[#2b2670]">{t.name}</div>
              <div className="text-[9px] font-bold leading-tight" style={{ color: on ? '#C46A06' : '#2b267080' }}>{on ? '✓ شغّال' : t.note}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
