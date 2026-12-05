import { isMine } from '../game/seat';
import { skinOf, mixColor } from '../game/palette';
import { Fragment, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { BankLogo, CityIllustration, CornerArt, PropertyArt, SpecialArt } from '../art/Landmarks';
import { Character } from '../art/Characters';
import { FlagBadge } from '../art/Flags';
import { Avatar, Coin, IconButton, MiniDie } from './kit';
import { AutoFitText } from './AutoFit';
import { GROUPS, LEGEND_CARDS, LEVEL_NAMES, RARITY_META, charOf, fmt, moneyParts, rarityOf } from '../game/data';
import { cardFaceUrl } from '../reel3d/face';
import { byId } from '../reel3d/cards';
import { placeImageUrl } from '../game/place-images';
import { PlacePhoto } from './PlacePhoto';
import type { Tile } from '../game/data';
import type { Engine } from '../game/engine';

/* حجم اللوح مرن: الشاشات العريضة تأخذ خانات 120 × 100 (نسبة 1.65 ⇒ يملأ الشاشة)،
   والشاشات الضيقة/الطولية تبقى 100 × 100 حتى لا يصغر اللوح. */
export const BOARD_COLS = 11;
export const BOARD_ROWS = 8;
export const TY = 100;

/** رقم كاش بيعدّ للقيمة الجديدة في 400ms (حركة بصرية بس؛ القيمة الحقيقية دايمًا من اللعبة) */
function CountMoney({ value, fmtFn }: { value: number; fmtFn: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (shown === value) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    const from = shown; const t0 = performance.now(); let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 400);
      setShown(k >= 1 ? value : Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{fmtFn(shown)}</>;
}
/** رقم الكارت في وضع 4 لاعبين: الرقم فوق والوحدة الكاملة تحت (مليون/ألف/مليار)، نفس الصيغة للتلاتة بدون قص أو لفّ */
function MoneyStack({ parts, big, dense }: { parts: { num: string; unit: string }; big: boolean; dense: boolean }) {
  /* 8 لاعبين: الكارت قصير (65 بكسل) فالتكديس الرأسي كان بيطلع برة الصندوق، سطر واحد بالكلمة الكاملة */
  if (dense) return (
    <div className="flex items-baseline justify-center gap-[2px] whitespace-nowrap font-black tabular-nums leading-none">
      <span className="text-[12.5px] leading-none">{parts.num}</span>
      <span className="text-[9px] leading-none opacity-95">{parts.unit || '\u00a0'}</span>
    </div>
  );
  return (
    <div className="flex flex-col items-center justify-center whitespace-nowrap font-black tabular-nums leading-none">
      <span className={`${big ? 'text-[18px]' : 'text-[16px]'} leading-none`}>{parts.num}</span>
      <span className={`${big ? 'text-[10.5px]' : 'text-[9.5px]'} mt-[2px] leading-none opacity-95`}>{parts.unit || '\u00a0'}</span>
    </div>
  );
}
/**
 * عرض الخانة يُختار بحيث تطابق نسبة اللوح نسبة الشاشة المتاحة تمامًا
 *   نسبة اللوح = (11 × tx) / 800  ⇒  tx = 800 × (عرض/ارتفاع المتاح) / 11
 * النتيجة: اللوح يملأ الشاشة في الاتجاهين، بحد أدنى 100 (شاشات ضيقة) وأقصى 140 (شاشات عريضة جدًا).
 */
export const tileWidthFor = (w: number, h: number) => {
  const aw = w - 16, ah = h - 16;
  if (!(aw > 0 && ah > 0)) return 120;
  const ideal = Math.round((800 * aw) / (11 * ah));
  return Math.max(100, Math.min(140, ideal));
};
export const boardSize = (tx: number) => ({ BW: BOARD_COLS * tx, BH: BOARD_ROWS * TY });

const CORNER: Record<string, { label: string; short?: string; bg: string; top: boolean; kind: 'start' | 'club' | 'monorail' | 'jail' }> = {
  start: { label: 'البداية', bg: 'var(--k-1fa855)', top: false, kind: 'start' },
  club: { label: 'البنك', bg: 'var(--c-panel)', top: true, kind: 'club' },
  monorail: { label: 'المترو', bg: 'var(--k-6b3fe0)', top: true, kind: 'monorail' },
  jail: { label: 'السجن', short: 'السجن', bg: 'var(--c-red)', top: false, kind: 'jail' },
};

const GROUP_SOLID: Record<string, string> = { sky: 'var(--k-1673b5)', red: 'var(--k-b52235)', orange: 'var(--k-c46a06)', teal: 'var(--k-0b8074)', green: 'var(--k-238a3c)', pink: 'var(--k-bc3a78)', gold: 'var(--k-b58300)', brown: 'var(--k-76491f)' };
function bandStyle(side: Tile['side'], color: string) {
  const th = 11;
  if (side === 'top') return { left: 0, right: 0, bottom: 0, height: th, background: color };
  if (side === 'bottom') return { left: 0, right: 0, top: 0, height: th, background: color };
  if (side === 'left') return { top: 0, bottom: 0, right: 0, width: th, background: color };
  return { top: 0, bottom: 0, left: 0, width: th, background: color };
}


/* حد وخواف موحّدة لكل الخانات (عقار · خاص · ركن) حتى تبدو اللوحة متناسقة */
const TILE_BORDER = '1.5px solid rgba(43,38,112,.16)';
const TILE_RADIUS = 9;
const TILE_INSET = 1;   // فاصل نظيف بين الخانات ⇒ «اللي بين الدول» يبان مرتّب

/** أكبر حجم خط يجعل النص يظهر كاملًا داخل العرض المتاح (بلا قص) */
function fitFont(text: string, usable: number, min = 9, max = 15): number {
  const raw = usable / Math.max(1, text.length * 0.7);
  return Math.round(Math.min(max, Math.max(min, raw)) * 2) / 2;
}
/** سعر العقار/الإيجار: يصغر تلقائيًا لو النص طويل */
const priceFont = (text: string) => (text.length > 16 ? 10.5 : text.length > 13 ? 11 : 12);

/** تغميق لون hex بنسبة k (0..1)، لتغميق خلفية اسم البلاطة عشان النص يعدي التباين */
function mixHex(hex: string, to: string, k: number): string {
  const p = (h: string) => {
    const t = h.replace('#', '');
    const v = t.length === 3 ? t.split('').map((c) => c + c).join('') : t;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  };
  const a = p(hex), b = p(to);
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * k));
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/* مباني ثلاثية الأبعاد (أيزومترك بمنظور 3/4) على الخانة، كل مبنى له واجهة وجانب وسقف بظلال،
   وبتتدرج مع المستوى: م1 بيت · م2 بيتين · م3 عمارة · م4 فندق بنجمة · م5 برج بتاج */

/* صندوق بمنظور 3/4: واجهة + جانب + سطح بثلاث درجات ظل */
function IsoBox({ x, y, w, h, d, c, ink }: { x: number; y: number; w: number; h: number; d: [number, number]; c: [string, string, string]; ink: string }) {
  const [dx, dy] = d;
  return (
    <g stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
      <polygon points={`${x},${y - h} ${x + dx},${y - h - dy} ${x + w + dx},${y - h - dy} ${x + w},${y - h}`} fill={c[2]} />
      <polygon points={`${x + w},${y - h} ${x + w + dx},${y - h - dy} ${x + w + dx},${y - dy} ${x + w},${y}`} fill={c[1]} />
      <rect x={x} y={y - h} width={w} height={h} fill={c[0]} />
    </g>
  );
}

/* نافذة على واجهة المبنى */
function Win({ x, y, w = 4, h = 3.4, lit, ink }: { x: number; y: number; w?: number; h?: number; lit?: boolean; ink: string }) {
  return <rect x={x} y={y} width={w} height={h} rx={0.5} fill={lit ? 'var(--k-ffe873)' : 'var(--k-9fdcf5)'} stroke={ink} strokeWidth={0.8} />;
}

/* بيت أيزومترك بسقف مائل (منشور) */
function IsoHouse({ x, y, w, h, d, roof, wall, door, ink }: { x: number; y: number; w: number; h: number; d: [number, number]; roof: string; wall: [string, string, string]; door: string; ink: string }) {
  const [dx, dy] = d;
  const ry = y - h;             /* خط السقف */
  const peak = ry - w * 0.42;   /* قمة الجملون */
  return (
    <g stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
      {/* جسم البيت */}
      <polygon points={`${x},${ry} ${x + dx},${ry - dy} ${x + w + dx},${ry - dy} ${x + w},${ry}`} fill={wall[2]} />
      <polygon points={`${x + w},${ry} ${x + w + dx},${ry - dy} ${x + w + dx},${y - dy} ${x + w},${y}`} fill={wall[1]} />
      <rect x={x} y={ry} width={w} height={h} fill={wall[0]} />
      {/* السقف: واجهة مثلثة + ميل جانبي */}
      <polygon points={`${x - 1.5},${ry} ${x + w / 2},${peak} ${x + w + 1.5},${ry}`} fill={roof} />
      <polygon points={`${x + w + 1.5},${ry} ${x + w / 2},${peak} ${x + w / 2 + dx},${peak - dy} ${x + w + 1.5 + dx},${ry - dy}`} fill={roof} opacity={0.72} />
      <polygon points={`${x - 1.5},${ry} ${x + w / 2},${peak} ${x + w / 2 + dx},${peak - dy} ${x - 1.5 + dx},${ry - dy}`} fill={roof} opacity={0.88} />
      {/* باب وشباك */}
      <rect x={x + w / 2 - 2.4} y={y - 7} width={4.8} height={7} rx={0.6} fill={door} stroke={ink} strokeWidth={1} />
      <Win x={x + 2} y={y - h + 3.4} ink={ink} />
      <Win x={x + w - 6} y={y - h + 3.4} ink={ink} lit />
    </g>
  );
}

export function Buildings({ level, color, dim }: { level: number; color: string; dim?: boolean }) {
  if (level <= 0) return null;
  const ink = 'var(--c-dark2)';
  const wall: [string, string, string] = ['var(--k-f7ebcb)', 'var(--k-d8c194)', 'var(--k-fff6dc)'];
  const roof = 'var(--k-e8453c)';
  const H = 31 + level * 6; /* كل مستوى أعلى وأفخم */
  return (
    <span className="pointer-events-none absolute z-[6]" style={{ left: -1, top: '52%', transform: 'translateY(-50%)', opacity: dim ? 0.45 : 1, filter: dim ? 'grayscale(.7)' : 'drop-shadow(0 3px 2px rgba(42,26,58,.45))' }}>
      <svg width={H * 1.28} height={H} viewBox="0 0 64 50" className="a-pop">
        {/* ظل أرضي */}
        <ellipse cx={30} cy={46.5} rx={26} ry={3} fill="var(--c-dark2)" opacity={0.16} stroke="none" />
        {level === 1 && (
          <IsoHouse x={16} y={44} w={22} h={15} d={[7, 6]} roof={roof} wall={wall} door={color} ink={ink} />
        )}
        {level === 2 && (
          <>
            <IsoHouse x={4} y={44} w={18} h={12} d={[6, 5]} roof={roof} wall={wall} door={color} ink={ink} />
            <IsoHouse x={30} y={45} w={21} h={14} d={[7, 6]} roof={roof} wall={wall} door={color} ink={ink} />
          </>
        )}
        {level === 3 && (
          <>
            <IsoBox x={15} y={45} w={24} h={28} d={[8, 7]} c={wall} ink={ink} />
            {/* كورنيش علوي بلون المالك */}
            <polygon points={`${15},${17} ${23},${10} ${47},${10} ${39},${17}`} fill={color} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            <polygon points={`${39},${17} ${47},${10} ${47},${38} ${39},${45}`} fill={color} opacity={0.72} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            {[22, 29, 36].map((y) => (
              <g key={y}>
                <Win x={18} y={y} ink={ink} lit={y === 29} />
                <Win x={24.5} y={y} ink={ink} />
                <Win x={31} y={y} ink={ink} lit={y === 22} />
              </g>
            ))}
            <rect x={24} y={40} width={6} height={5} fill={color} stroke={ink} strokeWidth={1} />
          </>
        )}
        {level === 4 && (
          <>
            <IsoBox x={9} y={45} w={32} h={32} d={[8, 7]} c={wall} ink={ink} />
            {/* شريط الفندق العلوي */}
            <polygon points={`${9},${13} ${17},${6} ${49},${6} ${41},${13}`} fill={color} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            <polygon points={`${41},${13} ${49},${6} ${49},${38} ${41},${45}`} fill={color} opacity={0.72} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            {/* نجمة على سارية */}
            <line x1={25} y1={13} x2={25} y2={4} stroke={ink} strokeWidth={1.2} />
            <path d="M25 -3 L26.8 0.6 L30.6 1 L28 3.4 L28.7 7.2 L25 5.4 L21.3 7.2 L22 3.4 L19.4 1 L23.2 0.6 Z" fill="var(--c-gold2)" stroke={ink} strokeWidth={1} strokeLinejoin="round" />
            {[17.5, 24, 30.5, 37].map((y, r) => (
              <g key={y}>
                {[12, 19, 26, 33].map((x, c2) => <Win key={x} x={x} y={y} ink={ink} lit={(r + c2) % 2 === 0} />)}
              </g>
            ))}
            <rect x={22.5} y={40.5} width={6} height={4.5} fill={color} stroke={ink} strokeWidth={1} />
          </>
        )}
        {level >= 5 && (
          <>
            {/* البرج الرئيسي */}
            <IsoBox x={20} y={45} w={20} h={38} d={[8, 7]} c={wall} ink={ink} />
            {/* قمة بلون المالك + هوائي */}
            <polygon points={`${20},${7} ${28},${0} ${48},${0} ${40},${7}`} fill={color} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            <polygon points={`${40},${7} ${48},${0} ${48},${38} ${40},${45}`} fill={color} opacity={0.72} stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
            <line x1={30} y1={3.5} x2={30} y2={-3} stroke={ink} strokeWidth={1.3} />
            <circle cx={30} cy={-3.6} r={1.6} fill="var(--k-e8453c)" stroke={ink} strokeWidth={0.8} />
            {/* تاج ذهبي */}
            <path d="M24 4 L26.5 0.5 L30 3 L33.5 0.5 L36 4 Z" fill="var(--c-gold2)" stroke={ink} strokeWidth={0.9} strokeLinejoin="round" transform="translate(0 3.5)" />
            {[11, 17, 23, 29, 35].map((y, r) => (
              <g key={y}>
                {[22.5, 27.5, 32.5].map((x, c2) => <Win key={x} x={x} y={y} w={3.6} h={3} ink={ink} lit={(r + c2) % 2 === 1} />)}
              </g>
            ))}
            <rect x={27.5} y={40.5} width={5} height={4.5} fill={color} stroke={ink} strokeWidth={1} />
            {/* ملحقين جانبيين */}
            <IsoHouse x={2} y={45} w={14} h={9} d={[5, 4]} roof={roof} wall={wall} door={color} ink={ink} />
            <IsoHouse x={46} y={45} w={13} h={8} d={[5, 4]} roof={roof} wall={wall} door={color} ink={ink} />
          </>
        )}
      </svg>
    </span>
  );
}

function TileView({ t, engine, onClick, tx, k = 1, focus }: { t: Tile; engine: Engine; onClick: () => void; tx: number; k?: number; focus: number | null }) {
  const s = engine.s;
  /* استهداف خانة لكارت أسطوري: الخانات المؤهلة تنبض بالذهبي */
  const targeted = engine.legendTileEligible(t.i);
  /* تركيز لاعب: بلاده تنور بحلقة قوية، والباقي يتطفى */
  const ownerIdx = t.kind === 'prop' ? s.props[t.i].owner : null;
  const mine = focus !== null && ownerIdx === focus;
  const dimmed = focus !== null && !mine;
  const focusStyle: CSSProperties = targeted
    ? { boxShadow: '0 0 0 3px var(--k-f5a300), 0 0 26px 8px #F5A30099', zIndex: 12, animation: 'target-pulse 1s ease-in-out infinite', cursor: 'pointer' }
    : dimmed
    ? { opacity: 0.32, filter: 'saturate(.4) brightness(.94)', boxShadow: 'inset 0 0 0 1px #fff8', transition: 'opacity .3s, filter .3s' }
    : mine && focus !== null
      ? { boxShadow: `0 0 0 3px ${s.players[focus].color}, 0 0 30px 9px ${s.players[focus].color}AA`, zIndex: 12 }
      : {};
  const base = {
    left: t.col * tx + TILE_INSET,
    top: t.row * TY + TILE_INSET,
    width: tx - TILE_INSET * 2,
    height: TY - TILE_INSET * 2,
    borderRadius: TILE_RADIUS,
    border: TILE_BORDER,
    animationDelay: `${t.i * 22}ms`,
  };
  const usable = tx - TILE_INSET * 2 - 10;   // عرض النص المتاح داخل الخانة

  if (t.side === 'corner') {
    const c = CORNER[t.kind === 'start' ? 'start' : t.kind];
    const cLabel = tx < 110 && c.short ? c.short : c.label;
    return (
      <button onClick={onClick} className="a-tile absolute overflow-hidden" style={{ ...base, ...focusStyle }} title={c.label}>
        <CornerArt kind={c.kind} className="h-full w-full" />
        <span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-black text-white shadow-[0_3px_0_rgba(0,0,0,.35)] ring-2 ring-white"
          style={{ background: c.bg, [c.top ? 'top' : 'bottom']: 5, fontSize: fitFont(cLabel, usable - 18, 10, 14), lineHeight: 1.5 }}
        >
          {cLabel}
        </span>
      </button>
    );
  }

  if (t.kind !== 'prop') {
    const art = t.kind === 'chance' ? 'chance' : t.kind === 'stamp' ? 'stamp' : t.kind === 'mixed' ? 'mixed' : 'disaster';
    const tint = t.kind === 'disaster' ? 'var(--k-ffe3e3)' : t.kind === 'stamp' ? 'var(--k-eef4e2)' : 'var(--k-eceaff)';
    const nameTop = true; /* توحيد الاتجاهات: الصف السفلي زي الباقي (طلب حسام 56566335) */
    return (
      <button onClick={onClick} className="a-tile absolute flex flex-col items-center justify-center overflow-hidden" style={{ ...base, background: `linear-gradient(180deg, ${tint}, var(--k-fbf8ff))`, flexDirection: nameTop ? 'column' : 'column-reverse', ...focusStyle }} title={t.name}>
        <span className="absolute inset-x-0 h-[9px]" style={{ [nameTop ? 'top' : 'bottom']: 0, background: 'repeating-linear-gradient(135deg,var(--k-e8453c) 0 8px,var(--c-white) 8px 14px,var(--k-3b82f6) 14px 22px,var(--c-white) 22px 28px)' }} />
        <span dir="rtl" className="z-10 max-w-full break-words px-1 text-center font-black text-[var(--c-panel2)]" style={{ marginTop: nameTop ? 10 : 0, marginBottom: nameTop ? 0 : 10, fontSize: fitFont(t.name, usable, 10, 16), lineHeight: 1.5 }}>{t.name}</span>
        <SpecialArt kind={art} className="h-[58px] w-[58px]" />
      </button>
    );
  }

  const st = s.props[t.i];
  const g = GROUPS[t.group!];
  const owner = st.owner !== null ? s.players[st.owner] : null;
  const price = owner ? fmt(engine.rentOf(t.i)) : fmt(t.price);
  const [priceNum, ...priceRest] = price.split(' ');
  const priceUnit = priceRest.join(' ') || 'مليون';
  /* طلب حسام 56639917: "م" بدل "مليون" و"أ" بدل "ألف" عشان السعر يكبر */
  const shortUnit = /^مليون/.test(priceUnit) ? 'م' : /^ألف/.test(priceUnit) ? 'أ' : priceUnit;
  const photo = placeImageUrl(engine.country.id, t.i);
  const lvl = Math.max(0, Math.min(5, st.level));
  /* العمود اليمين: من 80 بكسل عرض بلاطة وطالع يبقى فيه مكان لاسم المشتري؛ أقل من كده أفاتار + رقم المستوى */
  /* المقاسات محسوبة بالبكسل الظاهر على الشاشة (اللوح بيتصغّر بـscale) عشان 80 بكسل يبقى 80 اللي المستخدم شايفه */
  const kk = k || 1;
  const vs = (px: number) => px / kk;
  const wide = tx * kk >= 80;
  /* على البلاطة الكبيرة البانل بياخد 62% بدل النص عشان الاسم ياخد سطرين كاملين */
  const panelW = wide ? 0.62 : 0.5;
  const colW = tx * panelW;
  const txtW = colW - 2;
  /* مفيش صورة لاعب على البلاطة خالص: اسم المشتري نص، ولو المساحة ضيقة أول حرفين من الاسم */
  /* البلاطة الصغيرة: الاسم بياخد عرض العمود كله (مش أول حرفين)، والمستوى بقى شارة على رسمة المبني */
  const ownerName = owner?.name ?? '';
  /* عرض الاسم مقاس فعلًا: 0.5 em للحرف (أوسع حالة مقاسة «الأسطى جابر» 0.475) */
  const emW = Math.max(1, ownerName.length * 0.5);
  const oneFs = (txtW - 4) / emW;
  const twoFs = (2 * (txtW - 4)) / emW;
  /* سطرين في الحالتين: العمود فيه الارتفاع الكافي، والاسم كامل أهم من حجم أكبر بس مقصوص */
  const ownerFs0 = Math.min(Math.max(vs(5.5), Math.max(oneFs, Math.min(twoFs, vs(11.5)))), vs(11.5));
  /* أحجام نص البلاطة: أكبر ما يمكن مع سطرين للاسم وشريط سعر بعرض البلاطة */
  const nameH = Math.max(18, Math.min(24, Math.round(TY * 0.24)));
  /* شريط السعر: 28 بيسدّ رقم السعر بحجمه الكامل (16×1.5 + حشو) وبيسيب مساحة للاسم */
  const priceH = Math.max(16, Math.min(28, Math.round(TY * 0.28)));
  /* تباعد موحّد: نفس الحشو من حدود البلاطة ومن كل نص للتاني */
  const pad = Math.max(2, Math.round(nameH * 0.09));
  const LH = 1.5;

  const innerW = tx - TILE_INSET * 2;
  const perChar = 0.62;
  const fitW = (txt: string, lines: number, w: number) => (w - 6) / Math.max(3, Math.ceil(txt.length / lines)) / perChar;
  /* الاسم: بنجرب سطر واحد وسطرين وناخد الأكبر اللي بيدخل فعلًا (عرض + ارتفاع) */
  const oneLine = Math.min(fitW(t.name, 1, innerW), (nameH - 2 * pad) / LH, 15);
  const twoLine = Math.min(fitW(t.name, 2, innerW), (nameH - 2 * pad) / (2 * LH), 11);
  const nameFs = Math.max(5.5, Math.round(Math.max(oneLine, twoLine) * 2) / 2);
  /* وحدة السعر: كلمة كاملة على البلاطة الكبيرة، وحرف مختصر على الصغيرة */
  /* الوحدة كلمة كاملة لو دخلت، والحرف المختصر بس لما المساحة متسعش */
  /* رقم السعر بياخد ارتفاعه الكامل، والوحدة هي اللي تصغر لو المساحة ضاقت */
  const priceFs = Math.max(9, Math.round(Math.min(fitW(priceNum, 1, innerW), (priceH - 2 * pad) / LH, 16) * 2) / 2);
  const numW = priceNum.length * priceFs * 0.62;
  const unitRoom = Math.max(6, innerW - numW - 2);
  const unitFullFs = Math.min(priceFs * 0.6, unitRoom / Math.max(1, priceUnit.length * 0.62));
  const unitText = unitFullFs >= 6.5 ? priceUnit : shortUnit;
  const unitFs = Math.max(6, Math.round(Math.min(priceFs * 0.6, unitRoom / Math.max(1, unitText.length * 0.62)) * 2) / 2);
  /* ارتفاع عمود المشتري المتاح فعلًا (بعد شريط الاسم وشريط السعر والحشو) */
  const colH = TY - nameH - priceH - 6; /* 6 = حدود البلاطة + حشو البانل، مقاس من الـDOM */
  /* الاسم بياخد سطرين على البلاطة الكبيرة وسطر واحد على الصغيرة، وحجمه لازم يدخل في الاتنين:
     العرض (fitW) والارتفاع (colH / عدد السطور / line-height) */
  const nameLines = 2;
  const nameFsH = Math.max(vs(5), (colH - 2 * pad - 1) / (nameLines * LH));
  const ownerFs = Math.max(vs(5.5), Math.min(ownerFs0, nameFsH));
  /* تصميم 10 (اختيار حسام 56586542): صورة المكان كاملة على الشمال + بانيل قُطري بلون المجموعة
     على اليمين فيه الاسم والنوع والسعر، وأفاتار المشتري في دايرة فوق شمال (مكان الرقم). */
  return (
    <button
      onClick={onClick}
      className={`a-tile absolute overflow-hidden text-[var(--c-white)]${s.groupCele?.group === t.group ? ' a-cele' : ''}`}
      style={{
        ...base,
        containIntrinsicSize: `${base.width}px ${base.height}px`,
        background: 'var(--c-cream)',
        border: `2px solid ${owner ? owner.color : g.color}`,
        boxShadow: focusStyle.boxShadow ?? (owner ? '0 2px 4px rgba(0,0,0,.3)' : 'inset 0 0 0 1px #fff9'),
        ...focusStyle,
      }}
      title={`${t.name}${owner ? '، ' + owner.name : ''} · ${LEVEL_NAMES[lvl]} · ${price}`}
    >
      {/* شريط الاسم: أعرض مساحة ممكنة، سطرين لو احتاج، وخلفية غامقة من لون المجموعة عشان النص يبان */}
      <span dir="rtl" className="absolute inset-x-0 top-0 z-10 flex items-center justify-center" style={{ height: nameH, paddingTop: pad, paddingBottom: pad, overflow: 'hidden', background: `linear-gradient(90deg, ${mixHex(g.dark, '#000000', 0.55)}, ${mixHex(g.color, '#000000', 0.55)})`, boxShadow: `inset 0 -2px 0 ${g.color}` }}>
        <span className="w-full break-words px-[1px] text-center font-black" style={{ fontSize: nameFs, lineHeight: LH, textShadow: '0 1px 1px rgba(0,0,0,.75)' }}>{t.name}</span>
      </span>
      {/* الصورة كاملة (مش مقصوصة) على الشمال */}
      <span className="absolute bottom-0 left-0 block" style={{ top: nameH, bottom: priceH, width: `${(1 - panelW) * 100}%`, opacity: st.mortgaged ? 0.5 : 1, filter: st.mortgaged ? 'grayscale(.7)' : undefined }}>
        {photo ? (
          <PlacePhoto countryId={engine.country.id} tile={t.i} lazy boxRatio={((1 - panelW) * (tx - 2)) / Math.max(12, TY - nameH - priceH)} className="absolute inset-0 h-full w-full select-none" />
        ) : (
          <PropertyArt tile={t.i} className="absolute left-1/2 top-1/2 h-[26px] w-[26px] -translate-x-1/2 -translate-y-1/2" />
        )}
        {lvl > 0 && (
          <span aria-hidden className="pointer-events-none absolute z-10 grid place-items-center rounded-full font-black tabular-nums" style={{ right: 2, bottom: 2, width: 15, height: 15, fontSize: 9.5, lineHeight: 1, background: '#0b1020e0', color: '#fff', border: `1.5px solid ${g.color}`, boxShadow: '0 1px 2px rgba(0,0,0,.5)' }} title={LEVEL_NAMES[lvl]}>{lvl}</span>
        )}
        {owner && (
          <>
            <span aria-hidden className="pointer-events-none absolute" style={{ left: '50%', bottom: 0, width: 52, height: 34, transform: 'translateX(-50%)', background: `radial-gradient(ellipse at 50% 100%, ${owner.color}42, transparent 70%)` }} />
            {wide && <img key={lvl} src={`${import.meta.env.BASE_URL}images/bldg/l${lvl}.webp`} alt="" aria-hidden draggable={false} className="pointer-events-none absolute select-none" style={{ left: '50%', bottom: 0, height: Math.min(vs(34), TY - nameH - priceH), transform: 'translateX(-50%)', maxWidth: 'none', animation: 'bldg-float 4.2s ease-in-out infinite', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.4))' }} />}
          </>
        )}
      </span>
      {/* العمود في النص: المشتري + المستوى، بانل غامق زي شريط الاسم والسعر عشان التباين يعدي AA في كل الثيمات */}
      <span dir="rtl" className="absolute right-0 z-10 flex flex-col items-center justify-center" style={{ top: nameH, bottom: priceH, width: `${panelW * 100}%`, padding: pad, gap: pad, background: `linear-gradient(170deg, ${mixHex(g.dark, '#000000', 0.55)}, ${mixHex(g.color, '#000000', 0.55)})` }}>
        {owner && (
          <span className="w-full break-words px-[1px] text-center font-black text-white" style={{ fontSize: ownerFs, lineHeight: `${Math.round(ownerFs * LH)}px`, height: Math.round(ownerFs * LH) * nameLines, flex: '0 0 auto', display: '-webkit-box', WebkitLineClamp: nameLines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', textShadow: '0 1px 1px rgba(0,0,0,.6)' }}>{owner.name}</span>
        )}

      </span>
      {/* شريط السعر بعرض البلاطة كلها، أكبر وأوضح، وخلفية غامقة ثابتة عشان التباين يعدي في كل الثيمات */}
      <span dir="rtl" className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center" style={{ height: priceH, paddingTop: pad, paddingBottom: pad, background: `linear-gradient(90deg, ${mixHex(g.dark, '#000000', 0.55)}, ${mixHex(g.color, '#000000', 0.55)})`, boxShadow: `inset 0 2px 0 ${g.color}` }}>
        <span className="flex items-baseline justify-center whitespace-nowrap" style={{ gap: 1, lineHeight: LH }}>
          <span className="font-black" style={{ fontSize: priceFs, color: 'var(--c-gold-soft)', fontVariantNumeric: 'tabular-nums', textShadow: '0 1px 2px rgba(0,0,0,.8)' }}>{priceNum}</span>
          <span className="font-black" style={{ fontSize: unitFs, color: '#ffffff', textShadow: '0 1px 1px rgba(0,0,0,.75)' }}>{unitText}</span>
        </span>
      </span>
      {st.debt && <span className="absolute bottom-0.5 right-1 z-10 text-[11px]">⏳</span>}
      {st.mortgaged && <span className="absolute bottom-0.5 left-1 z-10 text-[11px]">🏦</span>}
    </button>
  );
}

const OFFS: [number, number][] = [[-17, -12], [17, -12], [-17, 14], [17, 14]];

function Tokens({ engine, tx }: { engine: Engine; tx: number }) {
  const s = engine.s;
  return (
    <>
      {s.players.map((p) => {
        if (p.bankrupt) return null;
        const t = engine.board[p.pos];
        const mates = s.players.filter((o) => !o.bankrupt && o.pos === p.pos);
        const k = mates.findIndex((o) => o.idx === p.idx);
        const [ox, oy] = mates.length > 1 ? OFFS[k % 4] : [0, 0];
        const active = s.turn === p.idx && s.phase !== 'over';
        const moving = s.moving === p.idx;
        return (
          <div
            key={p.idx}
            className="pointer-events-none absolute z-20"
            style={{
              /* الحركة بـtranslate بدل left/top: left/top بيعملوا layout للبورد كله كل فريم،
                 وtranslate بيتعمل في الكومبوزيتور. الأنيميشن بيفضل ماسك الـtransform (التوسيط) زي ما هو. */
              left: 0, top: 0,
              translate: `${t.col * tx + tx / 2 + ox}px ${t.row * TY + TY / 2 + oy + 10}px`,
              transition: 'translate .25s linear',
              transform: 'translate(-50%,-62%)',
              animation: moving ? 'token-hop .26s ease-in-out infinite' : active ? 'token-idle 1.2s ease-in-out infinite' : undefined,
              zIndex: active ? 25 : 20,
            }}
          >
            <div className="relative">
              {active && <span className="absolute -inset-2 rounded-full" style={{ background: `${p.color}66`, animation: 'ring-pulse 1.2s ease-in-out infinite' }} />}
              <Avatar id={p.id} color={p.color} size={42} mood={s.mood[p.idx] ?? 'idle'} still={(s.mood[p.idx] ?? 'idle') === 'idle'} />
              <span className="absolute left-1/2 top-full -mt-0.5 h-0 w-0 -translate-x-1/2" style={{ borderLeft: '7px solid transparent', borderRight: '7px solid transparent', borderTop: `10px solid ${p.color}` }} />
            </div>
          </div>
        );
      })}
    </>
  );
}

function Effects({ engine, tx }: { engine: Engine; tx: number }) {
  const s = engine.s;
  return (
    <>
      {s.fx.map((f) => {
        const t = engine.board[f.tile];
        return (
          <div key={f.id} className="pointer-events-none absolute z-30" style={{ left: t.col * tx + tx / 2, top: t.row * TY + TY / 2 }}>
            <span className="absolute -left-12 -top-12 block h-24 w-24 rounded-full" style={{ border: `6px solid ${f.color}`, animation: 'buy-burst .9s ease-out both' }} />
            <span className="absolute -left-12 -top-12 block h-24 w-24 rounded-full" style={{ background: `${f.color}55`, animation: 'buy-burst .9s .15s ease-out both' }} />
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return <span key={i} className="absolute text-[22px]" style={{ ['--dx' as string]: `${Math.cos(a) * 62}px`, ['--dy' as string]: `${Math.sin(a) * 62}px`, animation: 'star-out .9s ease-out both' }}>{i % 2 ? '⭐' : '🪙'}</span>;
            })}
          </div>
        );
      })}
      {s.pops.map((p) => {
        const t = engine.board[p.tile];
        const pl = s.players[p.pid];
        return (
          <Fragment key={p.id}>
          {p.amount < 0 && <div className="rent-hit pointer-events-none absolute z-30 rounded-xl" style={{ left: t.col * tx, top: t.row * TY, width: tx, height: TY }} aria-hidden />}
          <div className="pointer-events-none absolute z-40 -mt-6 whitespace-nowrap rounded-full px-3 py-1 text-[22px] font-black text-white shadow-lg ring-2 ring-white" dir="rtl"
            style={{ left: t.col * tx + tx / 2, top: t.row * TY + 22, background: p.amount > 0 ? 'var(--c-green2)' : 'var(--c-red)', animation: 'money-rise 2s ease-out both', borderColor: pl.color }}>
            {p.amount > 0 ? '+' : '−'}{fmt(Math.abs(p.amount))} <Coin size={20} />
          </div>
          </Fragment>
        );
      })}
    </>
  );
}

function HouseIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 11.5 12 4l8.5 7.5" />
      <path d="M6.5 10.8V19.5h11V10.8" />
      <path d="M10 19.5v-4.2h4v4.2" />
    </svg>
  );
}

function Standings({ engine, focus, onFocus }: { engine: Engine; focus: number | null; onFocus: (idx: number) => void }) {
  const s = engine.s;
  const rank = engine.ranking();
  const tg = s.targeting;
  return (
    <div data-testid="standings" className={rank.length >= 4 ? 'grid min-h-0 flex-1 grid-cols-2 gap-1.5 overflow-hidden' : `scroll-y flex min-h-0 flex-col overflow-y-auto ${rank.length >= 4 ? 'gap-0.5' : 'gap-1.5'}`} style={rank.length >= 4 ? { gridTemplateRows: `repeat(${Math.ceil(rank.length / 2)}, minmax(0, 1fr))` } : undefined}>
      {rank.map((idx, r) => {
        const p = s.players[idx];
        const active = s.turn === idx && s.phase !== 'over';
        const targetable = !!tg && tg.kind === 'opponent' && idx !== tg.who && !p.bankrupt;
        const owned = engine.ownedTiles(idx);
        const assets = engine.assets(idx);
        const c = { ...charOf(p.id), ...skinOf(p.color), color: p.color };
        const mood = s.mood[idx] ?? 'idle';
        const role = p.human ? (p.label ?? 'أنت') : (p.label ?? 'كمبيوتر');
        const focused = focus === idx;
        const many = rank.length >= 4;
        const dense = rank.length >= 4;
        /* 4 لاعبين: الخلايا واسعة فالكارت والنصوص بتتكبّر وتتوزع بالتساوي؛ من 5 لـ 8: مضغوط بس مقروء */
        const big = rank.length === 4;
        return (
          <button key={idx} dir="rtl" onClick={() => onFocus(idx)}
            title={targetable ? `🎯 اختار ${p.name} كهدف للكارت` : focused ? 'إلغاء التركيز على بلاده' : `نوّر بلاد ${p.name} بس على اللوحة`}
            className={`th-keep relative ${dense ? 'flex h-full min-h-0 flex-col justify-center overflow-hidden' : ''} rounded-[18px] ${big ? 'px-3 py-2.5' : dense ? 'px-2 py-0.5' : 'px-2.5 py-1.5'} text-right transition-transform active:scale-[.985] ${p.bankrupt ? 'opacity-45 grayscale' : ''}`}
            style={{ gap: big ? 7 : 2, background: 'var(--c-white)', border: `3px solid ${targetable ? 'var(--k-f5a300)' : c.color}`, boxShadow: targetable ? '0 0 0 3px #F5A30066, 0 6px 14px rgba(60,30,140,.25)' : focused ? `inset -7px 0 0 ${c.color}, 0 0 0 3px ${c.color}88, 0 0 22px 6px ${c.color}66, 0 6px 14px rgba(60,30,140,.25)` : active ? `inset -7px 0 0 ${c.color}, 0 0 0 4px ${c.color}66, 0 6px 14px rgba(60,30,140,.25)` : `inset -7px 0 0 ${c.color}, 0 3px 0 ${c.dark}`, animation: targetable ? 'target-pulse 1s ease-in-out infinite' : undefined }}>

            <div className={`grid grid-cols-[auto_auto_minmax(0,1fr)] items-center ${big ? 'gap-x-3' : 'gap-x-2'}`}>
              {/* دائرة المركز، بلون اللاعب */}
              <span
                title={`المركز ${r + 1}`}
                className={`grid ${big ? 'h-[30px] w-[30px] text-[17px]' : dense ? 'h-[22px] w-[22px] text-[12px]' : 'h-[28px] w-[28px] text-[14px]'} shrink-0 place-items-center rounded-full font-black leading-none`}
                style={{
                  background: c.deep, color: '#FFFFFF', border: `3px solid ${c.color}`,
                  boxShadow: r === 0 ? '0 0 0 2px var(--c-white), 0 0 0 4px #F5A30088, 0 2px 5px rgba(0,0,0,.3)' : '0 0 0 2px var(--c-white), 0 2px 5px rgba(0,0,0,.28)',
                  
                }}
              >{r + 1}</span>

              <Avatar id={p.id} color={p.color} size={big ? 46 : dense ? 30 : 36} mood={mood} still={mood === 'idle'} />

              <div className="flex min-w-0 items-center gap-1">
                {/* الاسم: صندوق بارتفاع ثابت (سطرين × 1.5) ومتوسّط رأسياً، فاللف على سطرين مش بيزق الشارات لتحت */}
                <span className="flex min-w-0 flex-1 shrink-0 items-center justify-center px-1" style={{ height: Math.round((big ? 13 : dense ? 11.5 : 12.5) * (dense ? 1.3 : 1.5) * 2) }}>
                  <span
                    className="w-full font-black text-[var(--c-ink)]"
                    title={p.name}
                    style={{
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                      overflowWrap: 'anywhere', wordBreak: 'break-word', textAlign: 'center',
                      fontSize: big ? 13 : dense ? 11.5 : 12.5, lineHeight: dense ? 1.3 : 1.5,
                    }}
                  >{p.name}</span>
                </span>
                {r === 0 && !p.bankrupt && <span title="المتصدّر" className={`shrink-0 ${big ? 'text-[18px]' : 'text-[13px]'} leading-none`}>👑</span>}
                {p.inJail && <span title="محبوس في السجن" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>⛓️</span>}
                {(p.jailFree ?? 0) > 0 && <span title="كارت خروج من السجن" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🗝️</span>}
                {p.skip > 0 && <span title="موقوف دور" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>⏳</span>}
                {(p.frozen ?? 0) > 0 && <span title="مجمّد: ممنوع شراء وبناء وتداول لحد نهاية الجولة" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🧊</span>}
                {(p.immune ?? 0) > 0 && <span title="حصانة ملكية: لا إيجارات ولا ضرائب عليه الجولة دي" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🛡️</span>}
                {(p.rentFreeze ?? 0) > 0 && <span title="تجميد إيجار: محدش يحصل إيجار منه الجولة دي" className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🧾</span>}
                {(p.held ?? []).length > 0 && isMine(engine, p) && <span title={`في جيبه ${(p.held ?? []).length} كارت أسطوري`} className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🃏</span>}
                {p.seizeTo && <span title={`إيجاراته مصادَرة لـ ${s.players[p.seizeTo.to]?.name} الجولة دي`} className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>🏴</span>}
                {p.court && <span title={`تحت المحكمة: دين ${fmt(p.court.amount)} · فاضل ${p.court.left} جولة`} className={`shrink-0 ${big ? 'text-[17px]' : 'text-[12px]'} leading-none`}>⚖️</span>}
              </div>

            </div>

            {/* صناديق الأرقام (طلب حسام 56520678): كاش (الأهم والأكبر) · ثروة · بلاد، في 4 لاعبين تتحول لسطر واحد مدمج عشان كل الكروت تدخل */}
            <div className={`grid ${big ? 'grid-cols-3 gap-2' : dense ? 'grid-cols-3 gap-1' : 'grid-cols-3 gap-1.5'}`}>
              <div title={`الكاش الحالي: ${fmt(p.money)}`} className={`flex items-center justify-center rounded-xl text-white ${big ? 'flex-col gap-1 px-2 py-1.5' : many ? 'flex-row gap-1.5 px-1.5 py-0.5' : 'flex-col gap-0.5 px-2 py-0.5'}`} style={{ background: '#0F6B3A', boxShadow: '0 2px 0 #08381e' }}>
                <div className={`flex items-center gap-1 font-bold leading-none ${big ? 'text-[13px]' : 'text-[10px]'}`}><Coin size={big ? 15 : 12} />{!dense && 'كاش'}</div>
                {many
                  ? <MoneyStack parts={moneyParts(p.money)} big={big} dense={dense} />
                  : <div className={`${big ? 'text-[19px]' : dense ? 'text-[15px]' : 'text-[17px]'} whitespace-nowrap font-black tabular-nums leading-none`}><CountMoney value={p.money} fmtFn={fmt} /></div>}
              </div>
              <div title={`الثروة الصافية: ${fmt(engine.net(idx))}`} className={`flex items-center justify-center rounded-xl text-white ${big ? 'flex-col gap-1 px-2 py-1.5' : many ? 'flex-row gap-1.5 px-1.5 py-0.5' : 'flex-col gap-0.5 px-2 py-0.5'}`} style={{ background: '#4A22C4', boxShadow: '0 2px 0 #2a1470' }}>
                <div className={`flex items-center gap-1 font-bold leading-none ${big ? 'text-[13px]' : 'text-[10px]'}`}><Coin size={big ? 15 : 12} />{!dense && 'الثروة'}</div>
                {many
                  ? <MoneyStack parts={moneyParts(engine.net(idx))} big={big} dense={dense} />
                  : <div className={`${big ? 'text-[19px]' : dense ? 'text-[15px]' : 'text-[17px]'} whitespace-nowrap font-black tabular-nums leading-none`}>{fmt(engine.net(idx))}</div>}
              </div>
              <div title={`معاه ${owned.length} بلد`} className={`flex items-center justify-center rounded-xl text-white ${big ? 'flex-col gap-1 px-2 py-1.5' : many ? 'flex-row gap-1.5 px-1.5 py-0.5' : 'flex-col gap-0.5 px-2 py-0.5'}`} style={{ background: c.deep, color: '#FFFFFF', boxShadow: `inset 0 0 0 2px ${c.color}` }}>
                <div className={`flex items-center gap-1 font-bold leading-none ${big ? 'text-[13px]' : 'text-[10px]'}`}><HouseIcon size={big ? 14 : 12} />{!dense && 'بلاد'}</div>
                <div className={`${big ? 'text-[19px]' : dense ? 'text-[15px]' : 'text-[17px]'} whitespace-nowrap font-black tabular-nums leading-none`}>{owned.length}</div>
              </div>
            </div>

            {/* سطر المعلومات: الدور · قيمة العقارات · شرائط المجموعات، مع 4 لاعبين يختفي سطر العقارات توفيرًا للمساحة */}
            <div className={`flex items-center gap-1.5 whitespace-nowrap ${big ? 'text-[16px]' : 'text-[11px]'} font-black`}>
{role !== p.name && (
                <span title={`الدور: ${role}`} className="shrink-0 rounded-lg px-1.5 py-0.5" style={{ background: c.light, color: c.inkOnLight }}>{role}</span>
              )}
              {!many && (
                <span title={`الممتلكات: ${owned.length} عقار · قيمتها ${fmt(assets)}`} className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--k-eef0f8)] px-1.5 py-0.5 text-[var(--k-4a4670)]">
                  <HouseIcon /><span className="tabular-nums">{fmt(assets)}</span>
                </span>
              )}
              <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden">

                  <span className={`min-w-0 shrink-0 ${big ? 'text-[14px]' : dense ? 'text-[11px]' : 'text-[9px]'} font-bold text-[#5a5280]`}>{owned.length === 0 ? 'لسه من غير عقارات' : `${owned.length} عقار`}</span>
                  {owned.slice(0, 10).map((k) => <i key={k} className={`block ${big ? 'h-[11px] w-[15px]' : 'h-[7px] w-[10px]'} shrink-0 rounded-[2px]`} style={{ background: GROUPS[engine.board[k].group!].color }} />)}
                {owned.length > 10 && <span className={`shrink-0 ${big ? 'text-[13px]' : 'text-[9px]'} font-black text-[#5a5280]`}>+{owned.length - 10}</span>}
              </div>
            </div>

            {s.pops.filter((q) => q.pid === idx).slice(-1).map((q) => (
              <span key={q.id} className="pointer-events-none absolute left-16 top-0 z-10 whitespace-nowrap rounded-full px-2.5 text-[17px] font-black tabular-nums text-white" style={{ background: q.amount > 0 ? 'var(--c-green2)' : 'var(--c-red)', animation: 'money-rise 2s ease-out both' }}>
                {q.amount > 0 ? '+' : '−'}{fmt(Math.abs(q.amount))}
              </span>
            ))}
          </button>
        );
      })}
    </div>
  );
}

function TurnCard({ engine, compact = false }: { engine: Engine; compact?: boolean }) {
  const s = engine.s;
  const p = s.players[s.turn];
  const c = { ...charOf(p.id), ...skinOf(p.color), color: p.color };
  const mine = engine.isLocalTurn && s.phase === 'awaitRoll';
  const status =
    s.phase === 'rolling' ? 'بيرمي النرد…' : s.phase === 'moving' ? 'بيتحرك…' : s.phase === 'decision' ? 'بيفكر في القرار…' :
    s.phase === 'auction' ? '🔨 المزاد شغال!' : s.phase === 'card' ? '🃏 سحب بطاقة' : s.phase === 'over' ? 'خلصت اللعبة' : p.human ? 'جاهز…' : 'بيجهز لدوره…';
  const total = s.dice ? s.dice[0] + s.dice[1] : 0;
  return (
    <div dir="rtl" className={`th-keep relative overflow-hidden rounded-[28px] ${compact ? 'p-2.5' : 'p-4'} text-white shadow-[0_8px_0_var(--k-2a1470),0_14px_24px_rgba(40,10,120,.4)]`} style={{ background: `linear-gradient(135deg, ${c.deep}, ${mixColor(c.color, '#000000', 0.74)})`, border: `3px solid ${c.color}` }}>
      <span className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[var(--g-white-10)]" />
      <div className={`relative flex items-center ${compact ? 'gap-3' : 'gap-4'}`}>
        <div className="relative shrink-0" style={{ width: compact ? 68 : 104, height: compact ? 68 : 104 }}>
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${c.color}, ${c.dark})`, boxShadow: '0 0 0 4px var(--c-white)' }} />
          <div className="absolute inset-0 grid place-items-end justify-center overflow-hidden rounded-full">
            <Character id={p.id} mood={s.mood[p.idx] ?? 'idle'} size={compact ? 62 : 96} />
          </div>
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[15px] font-bold text-white">الدور على</div>
          <AutoFitText text={p.name} max={compact ? 28 : 38} min={16} weight={800} className="font-display font-extrabold leading-none" />
          <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[17px] font-extrabold tabular-nums text-[var(--c-gold-soft)]"><Coin size={19} />{fmt(p.money)}</div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2" dir="ltr">
            {s.dice ? <><MiniDie value={s.dice[0]} size={compact ? 38 : 52} /><MiniDie value={s.dice[1]} size={compact ? 38 : 52} /></> : <><span className={`grid ${compact ? "h-[38px] w-[38px]" : "h-[52px] w-[52px]"} place-items-center rounded-xl bg-black/25 text-[26px] font-black`}>?</span><span className={`grid ${compact ? "h-[38px] w-[38px]" : "h-[52px] w-[52px]"} place-items-center rounded-xl bg-black/25 text-[26px] font-black`}>?</span></>}
          </div>
          <div className="text-[22px] font-black text-[var(--c-gold-soft)]">{s.dice ? `= ${total}` : mine ? 'ارمي!' : '…'}</div>
        </div>
      </div>
      <div className={`relative ${compact ? 'mt-2' : 'mt-3'}`}>
        {mine ? (
          <button onClick={() => engine.roll()} className={`btn-3d shine a-glow relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[var(--k-ffdc5e)] to-[var(--k-ffb300)] ${compact ? "py-1 text-[22px]" : "py-2.5 text-[26px]"} font-black text-[var(--c-brown)]`}>
            <span className="relative z-10 inline-flex items-center justify-center gap-2"><svg width="30" height="30" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="var(--c-white)" stroke="var(--c-brown)" strokeWidth="2"/><circle cx="8" cy="8" r="2" fill="var(--c-brown)"/><circle cx="16" cy="16" r="2" fill="var(--c-brown)"/><circle cx="12" cy="12" r="2" fill="var(--c-brown)"/><circle cx="16" cy="8" r="2" fill="var(--c-brown)"/><circle cx="8" cy="16" r="2" fill="var(--c-brown)"/></svg>ارمي النرد</span>
          </button>
        ) : (
          <div className={`w-full rounded-2xl bg-black/25 ${compact ? "py-1.5 text-[18px]" : "py-2.5 text-[22px]"} text-center font-extrabold text-white/90`}>{status}</div>
        )}
      </div>
    </div>
  );
}

/* نافذة «كروتي»: كروت اللاعب صاحب الجهاز بس (engine.human = اللاعب الحالي محليًا، ومقعدي أنا أونلاين) */
export function MyCardsDialog({ engine, onClose }: { engine: Engine; onClose: () => void }) {
  const s = engine.s;
  const me = engine.human;
  const held = (me.held ?? []).map((id) => LEGEND_CARDS.find((l) => l.id === id)!).filter(Boolean);
  const canPlay = engine.isLocalTurn && s.phase === 'awaitRoll' && s.players[s.turn]?.idx === me.idx;
  return (
    <div dir="rtl" className="absolute inset-0 z-50 grid place-items-center bg-black/55" data-testid="my-cards-dialog" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[88%] w-[min(760px,92%)] flex-col overflow-hidden rounded-[26px] border-[4px] border-white bg-gradient-to-b from-[var(--k-2a1b66)] to-[var(--k-1c1147)] shadow-[0_10px_0_var(--k-cdbff0),0_20px_40px_rgba(0,0,0,.5)]">
        <div className="flex shrink-0 items-center gap-2 px-4 py-2.5">
          <span className="text-[20px]">🃏</span>
          <span className="text-[20px] font-black text-[var(--c-gold)]">كروتي</span>
          <span className="rounded-full bg-[#ffd23f33] px-2.5 py-0.5 text-[13px] font-black text-[var(--c-gold-soft)] ring-1 ring-[#ffd23f66]">{held.length}</span>
          <span className="mr-2 text-[13px] font-bold text-white/70">كروت {me.name} بس، محدش غيرك بيشوفها</span>
          <button onClick={onClose} aria-label="إغلاق" className="btn-3d mr-auto grid h-9 w-9 place-items-center rounded-full bg-[var(--c-red)] text-[18px] font-black text-white">✕</button>
        </div>
        <div className="flex min-h-0 flex-1 flex-wrap items-center justify-center gap-4 overflow-y-auto px-4 pb-4 pt-1">
          {held.length === 0 && (
            <div className="grid w-full place-items-center rounded-xl bg-[var(--g-white-08)] px-4 py-10 text-center text-[16px] font-bold leading-relaxed text-white/70">مفيش كروت محفوظة دلوقتي. الكروت اللي بتكسبها من الخانات بتتخزن هنا وتلعبها في دورك قبل رمي النرد.</div>
          )}
          {held.map((l) => {
            const face = cardFaceUrl(byId(l.id, 'legend') ?? { id: l.id, deck: 'legend', icon: l.icon, title: l.title, text: l.text, val: '', r: 'gold' }, 2, RARITY_META[rarityOf(l.id)].color);
            return (
              <div key={l.id} className="flex w-[170px] shrink-0 flex-col items-center gap-2" title={`${l.title}: ${l.text}`}>
                <img src={face} alt={l.title} className="w-full rounded-[9px] object-cover shadow-[0_3px_10px_rgba(0,0,0,.55)] ring-1 ring-white/25" style={{ aspectRatio: '768/1088' }} />
                <button disabled={!canPlay} onClick={() => { engine.playHeld(l.id); onClose(); }}
                  className="btn-3d whitespace-nowrap rounded-xl bg-gradient-to-b from-[var(--k-ffdc5e)] to-[var(--k-ffb300)] px-5 py-1 text-[15px] font-black text-[var(--c-brown)]"
                  style={canPlay ? undefined : { opacity: .45, filter: 'grayscale(.5)' }}>
                  العب ▶
                </button>
              </div>
            );
          })}
        </div>
        {held.length > 0 && !canPlay && <div className="shrink-0 bg-black/25 px-4 py-1.5 text-center text-[13px] font-bold text-white/75">تلعب الكرت في دورك قبل رمي النرد</div>}
      </div>
    </div>
  );
}

/* تقدّم المباراة: فوق اللوحة، بألوان البنفسجي الأساسي اللي الثيم بيدوّره تلقائيًا (فلتر hue على #root) فبياخد لون كل ثيم */
function MatchProgress({ engine }: { engine: Engine }) {
  const s = engine.s;
  if (engine.endless) {
    return (
      <div dir="rtl" data-testid="match-progress" className="flex shrink-0 items-center gap-2 rounded-2xl border-[3px] border-white px-3 py-1.5 text-white shadow-[0_4px_0_var(--k-2a1470),0_8px_14px_rgba(40,10,120,.3)]" style={{ background: 'linear-gradient(135deg,var(--c-violet2),var(--k-3a1aa0))' }}>
        <span className="text-[18px]">♾️</span>
        <span className="text-[14px] font-black">مباراة مفتوحة · الجولة {s.round}</span>
        <span className="mr-auto text-[12px] font-bold text-white/80">تخلص لما يفضل لاعب واحد واقف 🏆</span>
      </div>
    );
  }
  const round = Math.min(s.round, s.total);
  const pct = Math.max(0, Math.min(100, (round / s.total) * 100));
  return (
    <div dir="rtl" data-testid="match-progress" className="shrink-0 rounded-2xl border-[3px] border-white px-3 pb-2 pt-1.5 text-white shadow-[0_4px_0_var(--k-2a1470),0_8px_14px_rgba(40,10,120,.3)]" style={{ background: 'linear-gradient(135deg,var(--k-2a1470),var(--k-3a1aa0))' }}>
      <div className="mb-1 flex items-center gap-2 leading-none">
        <span className="text-[14px] font-black">تقدّم المباراة</span>
        <span className="rounded-full bg-[var(--g-white-18)] px-2 py-0.5 text-[12px] font-black tabular-nums ring-1 ring-white/30">الجولة {round} من {s.total}</span>
        <span className="mr-auto text-[18px] font-black tabular-nums text-[var(--c-gold-soft)]">{Math.round(pct)}%</span>
      </div>
      <div className="relative h-[16px] overflow-hidden rounded-full bg-black/35 shadow-[inset_0_2px_4px_rgba(0,0,0,.45)] ring-1 ring-white/25">
        <div className="absolute inset-y-0 right-0 rounded-full transition-[width] duration-500" style={{ width: `${Math.max(pct, 4)}%`, background: 'linear-gradient(180deg,var(--c-gold-soft),var(--c-gold) 55%,var(--k-ffb300))', boxShadow: '0 0 10px rgba(255,210,63,.65), inset 0 2px 0 rgba(255,255,255,.55)' }} />
        {Array.from({ length: Math.min(s.total - 1, 9) }).map((_, i) => <span key={i} className="absolute inset-y-0 w-px bg-black/20" style={{ right: `${((i + 1) / Math.min(s.total, 10)) * 100}%` }} />)}
      </div>
    </div>
  );
}

export function Board({ engine, onTile, onSound, onExit, muted, tx, k = 1, toolbar, onBank }: { toolbar?: React.ReactNode; engine: Engine; onTile: (i: number) => void; onSound: () => void; onExit: () => void; muted: boolean; tx: number; k?: number; onBank?: () => void }) {
  const { BW, BH } = boardSize(tx);
  const s = engine.s;
  /* تركيز لاعب: ضغطة على لاعب من القائمة تطفي كل البلاد وتنوّر بلاده هو بس */
  const [focus, setFocus] = useState<number | null>(null);
  /* زرار الصوت: مقاس اللوحة اللي بيدّي 36 بكسل على الشاشة عند معامل التكبير k */
  const soundHit = Math.max(48, Math.ceil(36 / (k || 1)));
  useEffect(() => { if (focus !== null && (s.players[focus]?.bankrupt || !s.players[focus])) setFocus(null); }, [focus, s.players]);
  return (
    <div dir="ltr" className="relative overflow-hidden rounded-[34px]" style={{ width: BW, height: BH, background: 'var(--k-f3eeff)', contain: 'layout paint style', willChange: 'transform', boxShadow: '0 0 0 6px var(--c-white), 0 0 0 10px var(--k-2b1b7a), 0 20px 50px rgba(0,0,0,.5)' }}>
      {/* map-like street texture */}
      <svg className="absolute inset-0" width={BW} height={BH} aria-hidden>
        <defs>
          <pattern id="streets" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M0 30 H120 M0 90 H120 M30 0 V120 M90 0 V120" stroke="var(--k-e1d9f7)" strokeWidth="6" fill="none" />
            <path d="M0 0 L120 120" stroke="var(--k-e9e3fa)" strokeWidth="3" />
          </pattern>
        </defs>
        <rect x={tx} y={TY} width={BW - 2 * tx} height={BH - 2 * TY} fill="url(#streets)" />
        <rect x={tx + 3} y={TY + 3} width={BW - 2 * tx - 6} height={BH - 2 * TY - 6} fill="none" stroke="var(--k-d3c7f3)" strokeWidth={4} rx={14} />
      </svg>

      {/* centre HUD */}
      <div className="absolute flex gap-5 p-5" style={{ left: tx, top: TY, width: BW - 2 * tx, height: BH - 2 * TY }}>
        <div className={`flex min-h-0 flex-col ${engine.s.players.length >= 4 ? 'w-[540px] shrink-0 gap-2' : engine.s.players.length >= 4 ? 'w-[470px] gap-2' : 'w-[470px] gap-4'}`}>
          <TurnCard engine={engine} compact={engine.s.players.length >= 4} />
          <Standings engine={engine} focus={focus} onFocus={(i) => {
            const tg = engine.s.targeting;
            if (tg && tg.kind === 'opponent' && isMine(engine, engine.s.players[tg.who]) && i !== tg.who && !engine.s.players[i].bankrupt) { engine.pickTarget(i); return; }
            setFocus((f) => (f === i ? null : i));
          }} />
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <div dir="rtl" className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--g-light-85)] px-3 py-2 shadow-[0_3px_0_var(--k-cdbff0)]">
            <FlagBadge id={engine.country.id} size={26} title={`علم ${engine.country.nameAr}`} />
            <span className="text-[16px] font-black text-[var(--c-panel2)]">{engine.country.nameAr}</span>
            <span className="rounded-full bg-[var(--k-3a1aa0)] px-2 py-0.5 text-[11px] font-black text-white">{engine.country.currency.symbol} {engine.country.currency.nameAr}</span>
            <span className="flex-1" />
            {toolbar}
          </div>
          <MatchProgress engine={engine} />
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border-[4px] border-white shadow-[0_6px_0_var(--k-cdbff0),0_12px_20px_rgba(60,30,140,.25)]">
            <CityIllustration className="h-full w-full" />
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-1">
              <BankLogo className="h-[46%] w-auto max-w-[76%] drop-shadow-[0_3px_5px_rgba(0,0,0,.3)]" />
            </div>
            <span dir="rtl" className="absolute left-1/2 top-1.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--g-light-95)] px-3.5 py-0.5 text-[14px] font-black text-[var(--c-panel2)] shadow">
              {engine.endless ? `الجولة ${s.round} · مفتوحة` : `الجولة ${Math.min(s.round, s.total)} من ${s.total}`}
            </span>
          </div>
          <div dir="rtl" className="flex items-center gap-3 rounded-2xl bg-[var(--g-light-80)] p-3 shadow-[0_3px_0_var(--k-cdbff0)]">
            <span className="flex-1" />
            <div className="relative h-12 w-12 shrink-0">
            <IconButton onClick={onSound} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} title={muted ? 'الصوت مقفول، اضغط للتشغيل' : 'الصوت شغال، اضغط للكتم'} className="!h-12 !w-12 !bg-[var(--c-violet2)] !text-[22px]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--c-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="var(--c-white)"/>{muted ? <path d="M17 9l5 6M22 9l-5 6"/> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>}</svg></IconButton>
            {/* مساحة لمس 36 بكسل على الشاشة على الأقل: طبقة شفافة بتتوسّع بمقاس اللوحة حسب معامل التكبير k،
                ومزحوفة بعيد عن زرار الخروج عشان ما تسرقش ضغطاته. شكل الزرار نفسه ما اتغيرش. */}
            <button type="button" aria-hidden="true" tabIndex={-1} onClick={onSound}
              className="absolute left-1/2 top-1/2 cursor-pointer rounded-full"
              style={{ width: soundHit, height: soundHit, transform: `translate(calc(-50% + ${(soundHit - 48) / 2}px), -50%)`, background: 'transparent', border: 0, padding: 0, zIndex: 2 }} />
            </div>
            <IconButton onClick={onExit} aria-label="خروج" className="!h-12 !w-12 !bg-[var(--c-red)] !text-[22px]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--c-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg></IconButton>
          </div>
        </div>
      </div>

      {engine.board.map((t) => <TileView key={t.i} t={t} engine={engine} tx={tx} k={k} focus={focus} onClick={() => {
        const tg = engine.s.targeting;
        if (tg?.kind === 'tile' && isMine(engine, engine.s.players[tg.who])) { engine.pickTile(t.i); return; }
        onTile(t.i);
      }} />)}
      {s.targeting && isMine(engine, s.players[s.targeting.who]) && (
        <div
          dir="rtl"
          className="absolute left-1/2 top-2 z-40 -translate-x-1/2 rounded-full px-4 py-1 text-[15px] font-black text-white shadow-[0_3px_0_rgba(0,0,0,.4)] ring-2 ring-white"
          style={{ background: 'linear-gradient(180deg,var(--k-f7b733),var(--k-e8890c))', animation: 'target-pulse 1s ease-in-out infinite' }}
        >🎯 {s.targeting!.kind === 'tile' ? `اختار خانة على اللوحة، «${LEGEND_CARDS.find((c) => c.id === s.targeting!.cardId)?.title ?? 'الأسطوري'}»` : `اختار منافسًا لكارت «${LEGEND_CARDS.find((c) => c.id === s.targeting!.cardId)?.title ?? 'الأسطوري'}»`}</div>
      )}
      {focus !== null && !s.targeting && (
        <button
          onClick={() => setFocus(null)}
          dir="rtl"
          className="absolute left-1/2 top-2 z-40 -translate-x-1/2 rounded-full px-4 py-1 text-[15px] font-black text-white shadow-[0_3px_0_rgba(0,0,0,.4)] ring-2 ring-white"
          style={{ background: s.players[focus] ? s.players[focus].color : '#333', animation: 'a-pop .25s ease-out both' }}
          title="إلغاء التركيز"
        >🏠 بلاد {s.players[focus]?.name} ✕</button>
      )}
      <Tokens engine={engine} tx={tx} />
      <Effects engine={engine} tx={tx} />
    </div>
  );
}
