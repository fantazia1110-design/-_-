import { skinOf } from '../game/palette';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { Portrait } from '../art/Portrait';
import { Character } from '../art/Characters';
import { PropertyArt } from '../art/Landmarks';
import { CHARS, GROUPS, TILES, fmt } from '../game/data';
import { hasPlaceImage } from '../game/place-images';
import { DEFAULT_COUNTRY_ID } from '../game/countries';
import { PlacePhoto } from './PlacePhoto';
import type { CharId, Mood } from '../game/data';
import type { ToastItem } from '../game/engine';

/* ---------------- stage context (logical screen size) ---------------- */
export const StageCtx = createContext<{ w: number; h: number }>({ w: 800, h: 400 });
export const useStage = () => useContext(StageCtx);

/* ---------------- Buttons ---------------- */
const VARIANTS = {
  primary: 'bg-gradient-to-b from-[var(--th-light)] to-[var(--c-violet2)] text-white shadow-[0_5px_0_var(--th-deep)]',
  gold: 'bg-gradient-to-b from-[var(--k-ffdc5e)] to-[var(--k-ffb300)] text-[var(--c-brown)] shadow-[0_5px_0_var(--k-b27400)]',
  green: 'bg-gradient-to-b from-[var(--k-3acb6b)] to-[var(--k-1d9a45)] text-white shadow-[0_5px_0_var(--k-0f6a2d)]',
  red: 'bg-gradient-to-b from-[var(--k-ff7a7a)] to-[var(--k-e03545)] text-white shadow-[0_5px_0_var(--k-9c1626)]',
  white: 'bg-gradient-to-b from-white to-[var(--k-f0eaff)] text-[var(--c-panel2)] shadow-[0_5px_0_var(--k-c3b7e6)]',
  dark: 'bg-gradient-to-b from-[var(--k-4a3796)] to-[var(--k-2f2070)] text-white shadow-[0_5px_0_var(--k-150c36)]',
} as const;
const SIZES = {
  xs: 'px-2.5 py-1 text-xs rounded-lg',
  sm: 'px-3.5 py-1.5 text-sm rounded-xl',
  md: 'px-5 py-2.5 text-base rounded-2xl',
  lg: 'px-8 py-3.5 text-xl rounded-2xl',
  xl: 'px-10 py-4 text-2xl rounded-3xl',
} as const;

export function Button({
  variant = 'primary', size = 'md', glow, shine, className = '', children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; glow?: boolean; shine?: boolean }) {
  return (
    <button
      {...rest}
      className={`btn-3d relative overflow-hidden font-black leading-tight select-none ${VARIANTS[variant]} ${SIZES[size]} ${glow ? 'a-glow' : ''} ${shine ? 'shine' : ''} ${className}`}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}

export function IconButton({ children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className={`btn-3d grid h-10 w-10 place-items-center rounded-full bg-[#453c76] text-lg text-white ring-1 ring-white/25 hover:bg-[#5b5386] ${className}`}>
      {children}
    </button>
  );
}

/* ---------------- Cards / panels ---------------- */
export function Card({ children, className = '', tone = 'cream' }: { children: ReactNode; className?: string; tone?: 'cream' | 'glass' | 'dark' }) {
  const t = {
    cream: 'bg-[var(--c-cream)] text-[var(--c-ink)] border-[3px] border-[var(--c-panel)] shadow-[0_8px_0_rgba(15,10,60,.45),0_20px_40px_rgba(0,0,0,.35)]',
    glass: 'bg-[var(--g-white-10)] text-white border border-white/20 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,.3)]',
    dark: 'bg-[var(--k-241255)] text-white border-2 border-[var(--k-4b32a0)] shadow-[0_8px_0_rgba(10,5,40,.6)]',
  }[tone];
  return <div className={`rounded-3xl ${t} ${className}`}>{children}</div>;
}

export function Chip({ children, color = 'var(--c-panel)', className = '' }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-extrabold ${className}`} style={{ background: 'var(--c-white)', color, border: `1.5px solid ${color}33` }}>
      <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {children}
    </span>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[var(--g-white-10)] px-4 py-3 text-right ring-1 ring-white/15 transition hover:bg-[var(--g-white-15)]">
      <span>
        <span className="block text-base font-extrabold">{label}</span>
        {hint && <span className="block text-xs text-white/60">{hint}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-[var(--k-2fcb64)]' : 'bg-[var(--g-white-25)]'}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'right-0.5' : 'right-[1.375rem]'}`} />
      </span>
    </button>
  );
}

/* ---------------- Avatars & badges ---------------- */
export function Avatar({ id, size = 40, ring, color, mood = 'idle', still = true, className = '' }: { id: CharId; size?: number; ring?: string; /** لون اللاعب في المباراة (لو اتغيّر عن لون الشخصية) — بيحدد الخلفية والحلقة بنفس الشكل في كل مكان */ color?: string; mood?: Mood; still?: boolean; className?: string }) {
  const base = CHARS.find((x) => x.id === id)!;
  const c = color ? { ...base, color, light: skinOf(color).light } : base;
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size, background: `radial-gradient(circle at 30% 25%, var(--c-white) 0%, ${c.light} 60%, ${c.color}55 100%)`, boxShadow: `0 0 0 2px var(--c-white), 0 0 0 ${Math.max(4, size / 9)}px ${ring ?? c.color}, 0 3px 7px rgba(0,0,0,.4)` }}
    >
      <Portrait id={id} size={size} mood={mood} still={still} />
    </span>
  );
}

export function PlayerBadge({ id, name, money, active, sub }: { id: CharId; name: string; money?: number; active?: boolean; sub?: string }) {
  const c = CHARS.find((x) => x.id === id)!;
  return (
    <div className={`flex items-center gap-2 rounded-2xl px-2.5 py-1.5 ${active ? 'bg-white text-[var(--c-ink)]' : 'bg-[var(--g-white-10)] text-white'}`} style={active ? { boxShadow: `0 0 0 3px ${c.color}` } : undefined}>
      <Avatar id={id} size={34} />
      <div className="min-w-0 leading-tight">
        <div className="truncate text-sm font-black">{name}</div>
        {(money !== undefined || sub) && <div className="text-xs font-bold opacity-80">{sub ?? fmt(money!)}</div>}
      </div>
    </div>
  );
}

/* ---------------- Currency / progress / timer ---------------- */
export function Coin({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="inline-block shrink-0">
      <circle cx={12} cy={12} r={11} fill="var(--c-gold-deep2)" stroke="var(--k-9a6a00)" strokeWidth={1.6} />
      <circle cx={12} cy={12} r={7.6} fill="var(--k-ffd84d)" stroke="var(--k-c48a00)" strokeWidth={1} />
      <path d="M9 8.5 Q12 6 15 8.5 M9 15.5 Q12 18 15 15.5 M12 7.5 V16.5" stroke="var(--k-9a6a00)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </svg>
  );
}
export function Currency({ value, className = '', big, unit = true }: { value: number; className?: string; big?: boolean; unit?: boolean }) {
  const txt = fmt(value);
  return (
    <span className={`inline-flex items-center gap-1.5 font-black ${big ? 'text-2xl' : ''} ${className}`}>
      <Coin size={big ? 24 : 16} />
      <span dir="rtl">{unit ? txt : txt.replace(/ .*/, '')}</span>
    </span>
  );
}

export function ProgressBar({ value, max, color = 'var(--c-orange)', track = 'rgba(0,0,0,.12)', h = 8, className = '' }: { value: number; max: number; color?: string; track?: string; h?: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`overflow-hidden rounded-full ${className}`} style={{ height: h, background: track }} dir="rtl">
      <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)` }} />
    </div>
  );
}

export function TimerBar({ left, max, label = 'فاضل' }: { left: number; max: number; label?: string }) {
  const urgent = left <= 5;
  return (
    <div className="flex items-center gap-2" dir="rtl">
      <span className={`min-w-[3.4rem] text-xs font-black ${urgent ? 'text-[var(--k-e03545)]' : 'text-[var(--c-ink)]'}`}>{label} {Math.ceil(left)} ث</span>
      <ProgressBar value={left} max={max} color={urgent ? 'var(--k-e03545)' : 'var(--c-orange)'} className="flex-1" h={9} />
    </div>
  );
}

/* ---------------- Notifications ---------------- */
const TOAST_BG = { info: 'bg-[var(--k-3b2a8c)]', good: 'bg-[var(--c-green2)]', bad: 'bg-[var(--c-red)]', warn: 'bg-[var(--k-d98a0b)]' };
const CARD_TONE = {
  info: { a: 'var(--k-5b6cf0)', b: 'var(--k-2d2a9c)', fg: 'var(--k-2d2a9c)' },
  good: { a: 'var(--k-2fc468)', b: 'var(--k-12803a)', fg: 'var(--k-12803a)' },
  bad: { a: 'var(--k-ee4a5e)', b: 'var(--k-a81a2e)', fg: 'var(--k-c62840)' },
  warn: { a: 'var(--k-ffb02e)', b: 'var(--k-c76a08)', fg: 'var(--k-b45f06)' },
};
/** كارت إشعار موحّد: أيقونة · عنوان · سبب · مبلغ بارز */
export function NoticeCardView({ card, kind = 'info', animate = true }: { card: NonNullable<ToastItem['card']>; kind?: ToastItem['kind']; animate?: boolean }) {
  const tone = CARD_TONE[kind];
  const amt = card.amount !== undefined ? fmt(card.amount).split(' ') : null;
  return (
    <div dir="rtl" className={`${animate ? 'a-slide-down ' : ''}flex w-full items-stretch overflow-hidden rounded-2xl bg-[var(--k-fffbf0)] shadow-[0_6px_0_rgba(20,10,60,.28),0_10px_22px_rgba(20,10,60,.3)]`} style={{ border: `3px solid ${tone.b}` }}>
      <div className="grid w-[62px] shrink-0 place-items-center text-[32px] leading-none" style={{ background: `linear-gradient(160deg, ${tone.a}, ${tone.b})`, boxShadow: 'inset -3px 0 0 rgba(255,255,255,.28)' }}>
        <span className="drop-shadow">{card.icon}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1.5 leading-tight">
        <div className="flex items-center gap-1.5">
          <span className="font-display text-[19px] font-extrabold text-[var(--c-ink)]">{card.title}</span>
          {card.who && !card.reason.includes(card.who) && <span className="rounded-full px-2 text-[11px] font-black text-white" style={{ background: tone.b }}>{card.who}</span>}
        </div>
        <span className="text-[13px] font-bold leading-snug text-[var(--k-5c5189)]">{card.reason}</span>
      </div>
      {amt && (
        <div className="flex shrink-0 flex-col items-center justify-center px-3 text-center" style={{ background: `${tone.a}22`, borderRight: `2px dashed ${tone.b}55` }}>
          <span className="font-display text-[26px] font-extrabold leading-none tabular-nums" style={{ color: tone.fg }}>{card.sign === '-' ? '−' : card.sign === '+' ? '+' : ''}{amt[0]}</span>
          <span className="text-[12px] font-black" style={{ color: tone.fg }}>{amt.slice(1).join(' ')}</span>
        </div>
      )}
    </div>
  );
}
export function Toast0({ text, kind = 'info', card }: { text: string; kind?: ToastItem['kind']; card?: ToastItem['card'] }) {
  const on = useRafMounted();
  if (card) return <div style={{ opacity: on ? 1 : 0 }}><NoticeCardView card={card} kind={kind} animate={on} /></div>;
  return <div className={`${on ? 'a-slide-down ' : ''}w-full rounded-2xl px-4 py-1.5 text-center text-[14px] font-extrabold leading-snug text-white shadow-xl ring-[3px] ring-white/80 ${TOAST_BG[kind]}`} style={{ opacity: on ? 1 : 0 }}>{text}</div>;
}
export function Toasts({ items, compact }: { items: ToastItem[]; compact?: boolean }) {
  return (
    <div className="pointer-events-none flex w-full flex-col items-center gap-2" style={compact ? { transform: 'scale(.68)', transformOrigin: 'top center' } : undefined}>
      {items.map((t) => <Toast0 key={t.id} text={t.text} kind={t.kind} card={t.card} />)}
    </div>
  );
}

/* ---------------- Dice ---------------- */
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
function DieFace({ n, size, t }: { n: number; size: number; t: string }) {
  return (
    <div
      className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center"
      style={{
        transform: `${t} translateZ(${size / 2}px)`, padding: size * 0.14, borderRadius: size * 0.2, backfaceVisibility: 'hidden',
        background: 'linear-gradient(145deg,var(--c-white) 0%,var(--k-f2ecff) 70%,var(--k-ddd2f5) 100%)', boxShadow: 'inset 0 0 0 2px var(--k-d9cff2), inset 0 -6px 10px rgba(120,90,200,.25)',
      }}
    >
      {Array.from({ length: 9 }).map((_, i) => (
        <span key={i} className="rounded-full" style={{ width: size * 0.2, height: size * 0.2, background: PIPS[n].includes(i) ? (n === 1 ? 'var(--k-e8334a)' : 'var(--k-2b1a66)') : 'transparent', boxShadow: PIPS[n].includes(i) ? 'inset 0 -2px 3px rgba(0,0,0,.35)' : undefined }} />
      ))}
    </div>
  );
}
export function Die({ value, rollKey = 0, size = 64, animate = true }: { value: number; rollKey?: number; size?: number; animate?: boolean }) {
  const [rot, setRot] = useState<[number, number]>(() => (animate ? [-35, 40] : FACE[value]));
  const count = useRef(0);
  useEffect(() => {
    count.current += 1;
    const [x, y] = FACE[value];
    const spin = animate ? 360 * (2 + count.current * 2) : 0;
    const id = requestAnimationFrame(() => setRot([x + spin + (animate ? 360 : 0), y + spin]));
    return () => cancelAnimationFrame(id);
  }, [value, rollKey, animate]);
  return (
    <div style={{ width: size, height: size, perspective: size * 8 }}>
      <div
        style={{
          width: size, height: size, position: 'relative', transformStyle: 'preserve-3d',
          transform: `rotateX(${rot[0]}deg) rotateY(${rot[1]}deg)`,
          transition: animate ? 'transform 1.55s cubic-bezier(.15,.7,.2,1)' : 'transform .3s',
        }}
      >
        <DieFace n={1} size={size} t="rotateY(0deg)" />
        <DieFace n={6} size={size} t="rotateY(180deg)" />
        <DieFace n={3} size={size} t="rotateY(90deg)" />
        <DieFace n={4} size={size} t="rotateY(-90deg)" />
        <DieFace n={2} size={size} t="rotateX(90deg)" />
        <DieFace n={5} size={size} t="rotateX(-90deg)" />
      </div>
    </div>
  );
}
/* flat 2D die for compact HUD display */
export function MiniDie({ value, size = 30 }: { value: number; size?: number }) {
  return (
    <span className="inline-grid shrink-0 grid-cols-3 grid-rows-3 place-items-center bg-white" style={{ width: size, height: size, padding: size * 0.12, borderRadius: size * 0.24, boxShadow: '0 2px 0 var(--k-b9aee0)' }}>
      {Array.from({ length: 9 }).map((_, i) => (
        <i key={i} className="block rounded-full" style={{ width: size * 0.2, height: size * 0.2, background: PIPS[value].includes(i) ? 'var(--k-2b1a66)' : 'transparent' }} />
      ))}
    </span>
  );
}

/* ---------------- Property card ---------------- */
export function PropertyCard({ tile, owner, onClick, compact, countryId = DEFAULT_COUNTRY_ID }: {
  tile: number; owner?: string; onClick?: () => void; compact?: boolean; countryId?: string;
}) {
  const t = TILES[tile];
  const g = t.group ? GROUPS[t.group] : null;
  const color = g?.color ?? 'var(--c-panel)';
  const dark = g?.dark ?? 'var(--k-0c1457)';
  const hasPic = hasPlaceImage(countryId, tile);
  const w = compact ? 118 : 152;
  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col overflow-hidden rounded-[20px] bg-[var(--k-fffbf0)] text-[var(--c-ink)] transition-transform duration-150 hover:-translate-y-1 active:translate-y-0"
      style={{ width: w, border: `3px solid ${color}`, boxShadow: `0 5px 0 ${dark}, 0 10px 18px rgba(20,10,70,.26)` }}
    >
      {/* شريط علوي بلون المجموعة */}
      <span
        className="flex h-[22px] items-center justify-between gap-1 px-2 text-[length:var(--g-fs-9-5)] font-black text-white"
        style={{ background: `linear-gradient(180deg,${color},${dark})` }}
      >
        <span className="truncate">{g?.name ?? 'لوحة'}</span>
        {owner && <span className="shrink-0 rounded-full bg-[var(--g-white-30)] px-1.5 py-0.5 text-[length:var(--g-fs-8-5)]">{owner}</span>}
      </span>

      {/* الصورة كاملة بلا قص */}
      <span
        className="relative grid place-items-center py-1"
        style={{ background: `radial-gradient(circle at 50% 62%, ${color}26, transparent 72%)` }}
      >
        {hasPic ? (
          <PlacePhoto countryId={countryId} tile={tile} boxRatio={1} zoom={1} className={compact ? 'h-[70px] w-[70px]' : 'h-[92px] w-[92px]'} />
        ) : (
          <PropertyArt tile={tile} className={`${compact ? 'h-16 w-16' : 'h-20 w-20'} shrink-0`} />
        )}
      </span>

      <span className="px-1 text-center text-[12.5px] font-black leading-tight">{t.name}</span>
      <span
        className="mx-1.5 mb-1.5 mt-1 flex items-center justify-center gap-1 rounded-lg px-1 py-0 text-[11px] font-extrabold tabular-nums"
        style={{ background: `${color}1f`, color: dark }}
      >
        <Coin size={11} />{fmt(t.price)}
      </span>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]" style={{ background: `linear-gradient(90deg,${color},${dark})` }} aria-hidden />
    </button>
  );
}

/* ---------------- Confetti ---------------- */
export function Confetti({ count = 70 }: { count?: number }) {
  const { h } = useStage();
  const bits = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100, delay: Math.random() * 1.6, dur: 2.4 + Math.random() * 2.2, size: 6 + Math.random() * 8,
      color: ['var(--c-gold)', 'var(--k-ff5a8c)', 'var(--k-4cc9f0)', 'var(--k-7cff6b)', 'var(--k-b388ff)', 'var(--k-ff9f2e)'][i % 6], round: Math.random() > 0.5,
    })),
    [count],
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-[60] overflow-hidden" style={{ ['--sh' as string]: `${h}px` } as CSSProperties}>
      {bits.map((b, i) => (
        <i key={i} className="absolute top-0 block" style={{ left: `${b.left}%`, width: b.size, height: b.size * (b.round ? 1 : 0.5), background: b.color, borderRadius: b.round ? '50%' : 2, animation: `confetti ${b.dur}s ${b.delay}s linear infinite` }} />
      ))}
    </div>
  );
}

/* ---------------- Dialog (scaled to always fit) ---------------- */
/** يضمن إن أول فريم مرسوم للنوافذ/الإشعارات يكون بالفعل جوه أنيميشن الدخول —
 *  بدونه بتظهر فريم واحدة بالمحتوى بدون تحويل (جليتش لحظة فتح النافذة). */
function useRafMounted() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let id2 = 0;
    const id1 = requestAnimationFrame(() => { id2 = requestAnimationFrame(() => setOn(true)); });
    return () => { cancelAnimationFrame(id1); if (id2) cancelAnimationFrame(id2); };
  }, []);
  return on;
}

export function Dialog({ children, dw = 720, dh = 420, z = 40, dim = 0.72, fitMaxVh = 0 }: { children: ReactNode; dw?: number; dh?: number; z?: number; dim?: number; fitMaxVh?: number }) {
  const { w, h } = useStage();
  /* fitMaxVh > 0: الصندوق بياخد طول المحتوى، وبحد أقصى النسبة دي من الشاشة، والباقي بيسكرول جواه */
  const fit = fitMaxVh > 0;
  const k = (fit ? Math.min((w - 12) / dw, 1.6) : Math.min((w - 12) / dw, (h - 10) / dh, 1.6)) * 0.92; /* هامش حوالين النافذة */
  const maxH = fit ? Math.max(180, (fitMaxVh * h) / k) : dh;
  const box = useRef<HTMLDivElement | null>(null);
  const [natH, setNatH] = useState(0);
  useLayoutEffect(() => {
    if (!fit || !box.current) return;
    const el = box.current;
    const read = () => setNatH(el.offsetHeight);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, w, h, dw]);
  const on = useRafMounted();
  const H = fit ? Math.min(natH || maxH, maxH) : dh;
  return (
    <div className={`${on ? 'a-fade ' : ''}absolute inset-0 grid place-items-center`} style={{ zIndex: z, background: `rgba(14,5,38,${dim})`, backdropFilter: 'blur(3px)', opacity: on ? 1 : 0 }}>
      <div style={{ width: dw * k, height: H * k, position: 'relative' }}>
        <div ref={box} style={fit
          ? { position: 'absolute', left: 0, top: 0, width: dw, maxHeight: maxH, display: 'flex', flexDirection: 'column', transform: `scale(${k})`, transformOrigin: '0 0' }
          : { position: 'absolute', left: 0, top: 0, width: dw, height: dh, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          <div className={`${on ? 'a-pop ' : ''}${fit ? 'flex flex-col' : 'h-full w-full'}`} style={fit ? { flex: '1 1 auto', minHeight: 0 } : undefined}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Stat({ label, value, tone = 'neutral' }: { label: string; value: ReactNode; tone?: 'neutral' | 'good' | 'warn' }) {
  const col = tone === 'good' ? 'var(--c-green)' : tone === 'warn' ? 'var(--k-8a5200)' : 'var(--c-ink)';
  return (
    <div className="flex flex-col items-center rounded-xl bg-white px-2 py-1.5 text-center shadow-[inset_0_0_0_1.5px_var(--c-lav)]">
      <span className="text-[11px] font-bold text-[var(--c-violet)]">{label}</span>
      <span className="text-[15px] font-black leading-tight" style={{ color: col }}>{value}</span>
    </div>
  );
}
