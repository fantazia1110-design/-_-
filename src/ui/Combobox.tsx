/**
 * Combobox — القائمة المنسدلة العامة للعبة (قلب اختيار الدولة/المحافظة).
 * =====================================================================
 * · تُبنى بنفس هوية اللعبة: بنفسجي اللعبة + ذهبي var(--c-gold2) + نفس الظلال والزوايا والخط
 * · بحث عربي بسيط · تنقّل بلوحة المفاتيح · RTL كامل
 * · تموضع ثابت داخل الشاشة: قلب للأعلى + تقييد أفقي + تمرير داخلي
 * · لا تحتوي أي بيانات — تستقبل `options` جاهزة (لا تكرار بيانات في الواجهة)
 */
import { Glyph } from '../art/OnlineIcons';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { sfx } from '../game/sfx';

export interface ComboOption {
  id: string;
  /** الاسم الظاهر */
  label: string;
  /** سطر ثانٍ صغير (عملة / مجموعة / نوع) */
  sub?: string;
  /** كلمات إضافية للبحث فقط */
  keywords?: string;
  /** أيقونة صغيرة اختيارية (مثل العلم) */
  icon?: ReactNode;
}

export type ComboTone = 'light' | 'dark';

export interface ComboboxProps {
  value: string | null;
  options: ComboOption[];
  onChange: (id: string) => void;
  ariaLabel: string;
  listLabel: string;
  searchLabel: string;
  searchPlaceholder?: string;
  emptyText?: string;
  placeholder?: string;
  tone?: ComboTone;
  /** عرض مضغوط (للشاشات الضيقة) */
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}

export function Combobox({
  value, options, onChange, ariaLabel, listLabel, searchLabel,
  searchPlaceholder = 'ابحث…', emptyText = 'مفيش نتيجة بالاسم ده',
  placeholder = 'اختر…', tone = 'dark', compact = false, disabled = false, className = '',
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxH: number; up: boolean } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const current = options.find((o) => o.id === value) ?? null;

  const shown = (() => {
    const s = q.trim();
    if (!s) return options;
    const low = s.toLowerCase();
    return options.filter((o) =>
      o.label.includes(s) || (o.sub ?? '').includes(s) || (o.keywords ?? '').toLowerCase().includes(low),
    );
  })();

  /* ---------- التموضع داخل حدود الشاشة ---------- */
  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const gap = 8;
    const spaceBelow = vh - r.bottom - gap;
    const spaceAbove = r.top - gap;
    const up = spaceBelow < 240 && spaceAbove > spaceBelow;
    const width = Math.min(Math.max(r.width, 280), vw - 16);
    const maxH = Math.max(160, Math.min(380, (up ? spaceAbove : spaceBelow) - 8));
    // RTL: نحاذي الحافة اليمنى للحقل ثم نقيّد داخل الشاشة
    let left = r.right - width;
    left = Math.max(8, Math.min(left, vw - width - 8));
    setPos({ top: up ? r.top - gap : r.bottom + gap, left, width, maxH, up });
  }, []);

  useEffect(() => {
    if (!open) return;
    measure();
    const onMove = () => measure();
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, measure]);

  /* ---------- إغلاق بالنقر خارجًا ---------- */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (wrapRef.current?.contains(t)) return;
      if (listRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);

  /* ---------- تهيئة عند الفتح ---------- */
  useEffect(() => {
    if (!open) return;
    setQ('');
    const i = options.findIndex((o) => o.id === value);
    setActive(i < 0 ? 0 : i);
    const t = setTimeout(() => searchRef.current?.focus(), 40);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const pick = (id: string) => {
    sfx.click();
    onChange(id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      setOpen(true);
    }
  };

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); triggerRef.current?.focus(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(shown.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(shown.length - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); const o = shown[active]; if (o) pick(o.id); }
    else if (e.key === 'Tab') { setOpen(false); }
  };

  const dark = tone === 'dark';

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`} dir="rtl">
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        onClick={() => { if (disabled) return; sfx.click(); setOpen((o) => !o); }}
        onKeyDown={onTriggerKey}
        className={`btn-3d flex w-full items-center gap-2 rounded-2xl px-2.5 py-1.5 text-right ${compact ? '' : 'min-h-[50px]'} ${disabled ? 'cursor-not-allowed opacity-55' : ''}`}
        style={dark
          ? { background: 'rgba(255,255,255,.14)', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.28)', color: 'var(--c-white)' }
          : { background: 'var(--c-cream)', boxShadow: '0 0 0 3px var(--c-panel), 0 4px 0 var(--k-b9a77a)', color: 'var(--c-ink)' }}
      >
        {current?.icon}
        <span className="min-w-0 flex-1 leading-tight">
          <span className={`block truncate text-[14.5px] font-black ${current ? '' : (dark ? 'text-white/60' : 'text-[var(--k-8d84b3)]')}`}>
            {current?.label ?? placeholder}
          </span>
          {current?.sub && (
            <span className={`block truncate text-[10.5px] font-bold ${dark ? 'text-white/70' : 'text-[var(--c-violet)]'}`}>{current.sub}</span>
          )}
        </span>
        <svg
          width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={dark ? 'var(--c-white)' : 'var(--c-panel)'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
          className="shrink-0" aria-hidden
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .18s ease', opacity: .85 }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && pos && (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={listLabel}
          tabIndex={-1}
          onKeyDown={onListKey}
          className="a-pop fixed z-[80] overflow-hidden rounded-3xl"
          style={{
            top: pos.up ? undefined : pos.top,
            bottom: pos.up ? window.innerHeight - pos.top : undefined,
            left: pos.left,
            width: pos.width,
            background: 'linear-gradient(180deg,var(--k-33207f),var(--k-241255))',
            boxShadow: '0 0 0 3px var(--c-gold2), 0 9px 0 rgba(10,5,40,.55), 0 18px 40px rgba(0,0,0,.45)',
            transformOrigin: pos.up ? 'bottom center' : 'top center',
          }}
        >
          <div className="flex items-center gap-2 border-b-2 border-white/15 bg-[var(--g-white-10)] px-2.5 py-2">
            <span className="text-[15px] opacity-55" aria-hidden><Glyph name="search" size={15} /></span>
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => { setQ(e.target.value); setActive(0); }}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
              className="min-w-0 flex-1 bg-transparent text-[14px] font-bold text-white placeholder:text-white/45 focus:outline-none"
            />
            <span className="rounded-full bg-[var(--c-gold2)] px-2 text-[10.5px] font-black text-[var(--c-brown)]">{shown.length}</span>
          </div>

          <div className="scroll-y overflow-y-auto p-1.5" style={{ maxHeight: pos.maxH }}>
            {shown.length === 0 && (
              <div className="px-3 py-4 text-center text-[13px] font-black text-white/55">{emptyText}</div>
            )}
            {shown.map((o, i) => {
              const on = o.id === value;
              const hovered = i === active;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  data-idx={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o.id)}
                  className="flex w-full items-center gap-2 rounded-2xl px-2 py-1.5 text-right transition-colors duration-100"
                  style={{
                    background: on ? 'linear-gradient(90deg,var(--k-ffe07a),var(--c-gold2))' : hovered ? 'rgba(255,255,255,.14)' : 'transparent',
                    color: on ? 'var(--k-2a1a00)' : 'var(--c-white)',
                    boxShadow: hovered && !on ? 'inset 0 0 0 1.5px rgba(255,255,255,.28)' : undefined,
                  }}
                >
                  {o.icon}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-black leading-tight">{o.label}</span>
                    {o.sub && (
                      <span className={`block truncate text-[10.5px] font-bold ${on ? 'text-[var(--k-5c4300)]' : 'text-white/60'}`}>{o.sub}</span>
                    )}
                  </span>
                  {on && <span className="shrink-0 text-[13px]">✔</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
