import { paletteGrid, sameColor, inkFor } from '../game/palette';
import { sfx } from '../game/sfx';

/** اختيار لون اللاعب: نفس المكوّن في كل الأنماط. الألوان اللي واخدها لاعب تاني مقفولة. */
export function ColorSwatches({ value, onChange, taken = [], disabled, label = 'لونك' }: { value?: string; onChange: (hex: string) => void; taken?: (string | undefined)[]; disabled?: boolean; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <span className="text-[11.5px] font-black text-white/80">{label}</span>
      <div className="mx-auto grid w-full max-w-[204px] grid-cols-6 gap-1.5" role="radiogroup" aria-label={label} data-testid="color-grid">
        {paletteGrid().map((c) => {
          const on = sameColor(value, c.hex);
          const used = !on && taken.some((t) => sameColor(t, c.hex));
          return (
            <button key={c.hex} type="button" role="radio" aria-checked={on} aria-label={c.name} data-testid={`swatch-${c.hex.replace('#', '').toLowerCase()}`} title={used ? `${c.name} (واخده لاعب تاني)` : c.name}
              disabled={disabled || used} onClick={(e) => { e.stopPropagation(); sfx.click(); onChange(c.hex); }}
              className="relative aspect-square w-full min-w-0 rounded-lg transition disabled:cursor-not-allowed"
              style={{ background: c.hex, boxShadow: on ? '0 0 0 2px #fff, 0 0 0 4px rgba(0,0,0,.45)' : 'inset 0 0 0 2px rgba(255,255,255,.4)', opacity: used ? 0.25 : 1 }}>
              {on && <span className="absolute inset-0 grid place-items-center text-[13px] font-black leading-none" style={{ color: inkFor(c.hex), textShadow: '0 1px 2px rgba(0,0,0,.35)' }}>✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
