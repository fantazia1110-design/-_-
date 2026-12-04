import { isMine } from '../game/seat';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { BankBuilding, BankLogo, CityIllustration, CornerArt, PropertyArt, SpecialArt } from '../art/Landmarks';
import { Character } from '../art/Characters';
import { FlagBadge } from '../art/Flags';
import { Avatar, Coin, IconButton, MiniDie, ProgressBar } from './kit';
import { AutoFitText } from './AutoFit';
import { VoiceControl } from './VoiceControl';
import { GROUPS, LEGEND_CARDS, LEVEL_NAMES, RARITY_META, charOf, fmt, fmtShort, rarityOf } from '../game/data';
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
  start: { label: 'البداية', bg: '#1FA855', top: false, kind: 'start' },
  club: { label: 'البنك', bg: 'var(--c-panel)', top: true, kind: 'club' },
  monorail: { label: 'المترو', bg: '#6b3fe0', top: true, kind: 'monorail' },
  jail: { label: 'السجن', short: 'السجن', bg: 'var(--c-red)', top: false, kind: 'jail' },
};

const GROUP_SOLID: Record<string, string> = { sky: '#1673B5', red: '#B52235', orange: '#C46A06', teal: '#0B8074', green: '#238A3C', pink: '#BC3A78', gold: '#B58300', brown: '#76491F' };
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

/* مباني ثلاثية الأبعاد (أيزومترك بمنظور 3/4) على الخانة — كل مبنى له واجهة وجانب وسقف بظلال،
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
  return <rect x={x} y={y} width={w} height={h} rx={0.5} fill={lit ? '#FFE873' : '#9FDCF5'} stroke={ink} strokeWidth={0.8} />;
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
  const wall: [string, string, string] = ['#F7EBCB', '#D8C194', '#FFF6DC'];
  const roof = '#E8453C';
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
            <circle cx={30} cy={-3.6} r={1.6} fill="#E8453C" stroke={ink} strokeWidth={0.8} />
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

function TileView({ t, engine, onClick, tx, focus }: { t: Tile; engine: Engine; onClick: () => void; tx: number; focus: number | null }) {
  const s = engine.s;
  /* استهداف خانة لكارت أسطوري: الخانات المؤهلة تنبض بالذهبي */
  const targeted = engine.legendTileEligible(t.i);
  /* تركيز لاعب: بلاده تنور بحلقة قوية، والباقي يتطفى */
  const ownerIdx = t.kind === 'prop' ? s.props[t.i].owner : null;
  const mine = focus !== null && ownerIdx === focus;
  const dimmed = focus !== null && !mine;
  const focusStyle: CSSProperties = targeted
    ? { boxShadow: '0 0 0 3px #F5A300, 0 0 26px 8px #F5A30099', zIndex: 12, animation: 'target-pulse 1s ease-in-out infinite', cursor: 'pointer' }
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
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-black leading-tight text-white shadow-[0_3px_0_rgba(0,0,0,.35)] ring-2 ring-white"
          style={{ background: c.bg, [c.top ? 'top' : 'bottom']: 5, fontSize: fitFont(cLabel, usable - 18, 10, 14) }}
        >
          {cLabel}
        </span>
      </button>
    );
  }

  if (t.kind !== 'prop') {
    const art = t.kind === 'chance' ? 'chance' : t.kind === 'stamp' ? 'stamp' : t.kind === 'mixed' ? 'mixed' : 'disaster';
    const tint = t.kind === 'disaster' ? '#ffe3e3' : t.kind === 'stamp' ? '#eef4e2' : '#eceaff';
    const nameTop = t.side !== 'bottom';
    return (
      <button onClick={onClick} className="a-tile absolute flex flex-col items-center justify-center overflow-hidden" style={{ ...base, background: `linear-gradient(180deg, ${tint}, #fbf8ff)`, flexDirection: nameTop ? 'column' : 'column-reverse', ...focusStyle }} title={t.name}>
        <span className="absolute inset-x-0 h-[9px]" style={{ [nameTop ? 'top' : 'bottom']: 0, background: 'repeating-linear-gradient(135deg,#e8453c 0 8px,var(--c-white) 8px 14px,#3B82F6 14px 22px,var(--c-white) 22px 28px)' }} />
        <span dir="rtl" className="z-10 max-w-full break-words px-1 text-center font-black leading-[1.1] text-[var(--c-panel2)]" style={{ marginTop: nameTop ? 11 : 0, marginBottom: nameTop ? 0 : 11, fontSize: fitFont(t.name, usable, 10, 16) }}>{t.name}</span>
        <SpecialArt kind={art} className="h-[58px] w-[58px]" />
      </button>
    );
  }

  const st = s.props[t.i];
  const g = GROUPS[t.group!];
  const owner = st.owner !== null ? s.players[st.owner] : null;
  const nameFirst = t.side !== 'bottom';
  const price = owner ? (usable >= 100 ? `إيجار ${fmt(engine.rentOf(t.i))}` : fmt(engine.rentOf(t.i))) : fmt(t.price);
  /* صورة المحافظة/المعلم (مصر) — تُعرض كاملة داخل الخانة بلا قص (object-fit: contain) */
  const photo = placeImageUrl(engine.country.id, t.i);
  if (owner) {
    /* خانة مملوكة: صورة المكان كاملة + مبنى 3D بيكبر مع المستوى + شريط اسم صلب بلون المجموعة (بدون توهج) */
    const gcol = GROUP_SOLID[t.group!] ?? '#333';
    const lvl = Math.max(0, Math.min(5, st.level));
    const rentTxt = fmt(engine.rentOf(t.i));
    return (
      <button
        onClick={onClick}
        className={`a-tile absolute flex flex-col overflow-hidden text-[var(--c-dark2)]${s.groupCele?.group === t.group ? ' a-cele' : ''}`}
        style={{
          ...base,
          background: '#FFFBF0',
          border: `2.5px solid ${owner.color}`,
          boxShadow: focusStyle.boxShadow ?? '0 2px 4px rgba(0,0,0,.28)',
          padding: 0,
          ...focusStyle,
        }}
        title={`${t.name} — ${owner.name} · ${LEVEL_NAMES[lvl]} · ${price}`}
      >
        <span className="relative block min-h-0 flex-1 overflow-hidden" style={{ opacity: st.mortgaged ? 0.5 : 1, filter: st.mortgaged ? 'grayscale(.7)' : undefined }}>
          {photo ? (
            <PlacePhoto countryId={engine.country.id} tile={t.i} lazy boxRatio={(tx - TILE_INSET * 2 - 5) / (TY - TILE_INSET * 2 - 5 - 28)} className="absolute inset-0 h-full w-full select-none" />
          ) : (
            <PropertyArt tile={t.i} className="absolute left-1/2 top-1/2 h-[44px] w-[44px] -translate-x-1/2 -translate-y-1/2" />
          )}
          {/* توهج خفيف ورا المبنى + ظل أرضي بيفصله عن صورة المكان */}
          <span aria-hidden className="pointer-events-none absolute" style={{ left: '50%', bottom: 0, width: 96, height: 80, transform: 'translateX(-50%)', background: `radial-gradient(ellipse at 50% 100%, ${owner.color}42, transparent 70%)` }} />
          <span aria-hidden className="pointer-events-none absolute" style={{ left: '50%', bottom: 1, width: '74%', height: 13, transform: 'translateX(-50%)', background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.34), transparent 70%)', filter: 'blur(2.5px)' }} />
          <img
            key={lvl}
            src={`${import.meta.env.BASE_URL}images/bldg/l${lvl}.webp`}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute select-none"
            style={{ left: '50%', bottom: 3, height: 76, transform: 'translateX(-50%)', maxWidth: 'none', animation: 'bldg-float 4.2s ease-in-out infinite', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.4))' }}
          />
          <span className="absolute right-0.5 top-0.5 z-10"><Avatar id={owner.id} size={20} still /></span>
          {st.debt && <span className="absolute bottom-0.5 right-1 z-10 text-[11px]">⏳</span>}
          {st.mortgaged && <span className="absolute bottom-0.5 left-1 z-10 text-[11px]">🏦</span>}
        </span>
        <span dir="rtl" className="relative z-10 flex shrink-0 flex-col items-center justify-center px-0.5 text-center text-white" style={{ background: gcol, height: 28, lineHeight: 1.1 }}>
          <span className="max-w-full truncate font-black" style={{ fontSize: fitFont(t.name, usable, 9.5, usable >= 100 ? 14 : 12.5) }}>{t.name}</span>
          <span className="max-w-full whitespace-nowrap text-[9.5px] font-bold opacity-95">{LEVEL_NAMES[lvl]} · {rentTxt}</span>
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`a-tile absolute flex flex-col items-center overflow-hidden text-[var(--c-dark2)]${s.groupCele?.group === t.group ? ' a-cele' : ''}`}
      style={{
        ...base,
        background: `linear-gradient(180deg, ${g.color}2e, #FFF9EC 72%)`,
        /* خانة غير مملوكة: ألوان كاملة + إطار وتوهج خفيف بلون المجموعة (طلب حسام: تاثيرات واشعاع) */
        border: `1.5px solid ${g.color}88`,
        boxShadow: `0 0 12px 1px ${g.color}44, inset 0 0 0 1px #fff9`,
        padding: 1,
        flexDirection: nameFirst ? 'column' : 'column-reverse',
        justifyContent: 'center',
        ...focusStyle,
      }}
      title={`${t.name}${owner ? ' — ' + owner.name : ''} · ${price}`}
    >
      <span className="absolute" style={bandStyle(t.side, g.color)} />
      {/* لمعة قطرية هادية بتعدي كل شوية */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 z-[1] w-[55%]" style={{ background: 'linear-gradient(105deg, transparent 12%, rgba(255,255,255,.45) 50%, transparent 88%)', mixBlendMode: 'screen', animation: `tile-sheen 7s ${(t.i % 7) * 0.9}s linear infinite` }} />
      {owner && <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[240%] w-[240%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `repeating-conic-gradient(${owner.color}52 0deg 5deg, transparent 5deg 16deg)`, maskImage: 'radial-gradient(circle, var(--c-black) 0%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, var(--c-black) 0%, transparent 62%)', filter: 'blur(2px)', animation: 'tile-rays 26s linear infinite, tile-breathe 3.8s ease-in-out infinite' }} />}
      {owner && <span aria-hidden className="pointer-events-none absolute inset-0 z-0" style={{ background: `radial-gradient(100% 100% at 50% 50%, ${owner.color}47, transparent 72%)` }} />}
      {owner && <span aria-hidden className="pointer-events-none absolute inset-y-0 z-[1] w-[55%]" style={{ background: 'linear-gradient(105deg, transparent 12%, rgba(255,255,255,.55) 50%, transparent 88%)', mixBlendMode: 'screen', animation: `tile-sheen 4.8s ${(t.i % 7) * 0.7}s linear infinite` }} />}
      {owner && <span className="absolute right-1 top-1 z-10"><Avatar id={owner.id} size={22} still /></span>}
      {owner && <Buildings level={st.level} color={owner.color} dim={st.mortgaged} />}
      {st.debt && <span className="absolute bottom-[14px] right-1 z-10 text-[11px]">⏳</span>}
      {st.mortgaged && <span className="absolute left-1 bottom-[14px] z-10 text-[11px]">🏦</span>}
      <span
        dir="rtl"
        className="z-10 flex min-h-[28px] max-w-full items-center justify-center break-words px-0.5 text-center font-black leading-[1.02]"
        style={{
          fontSize: fitFont(t.name, usable, 9.5, usable >= 100 ? 15 : 13.5),
          /* اسم البلد: قرص فاتح واضح بإطار بلون المجموعة عشان يتقري بسهولة على الموبايل */
          color: '#241534', background: 'rgba(255,255,255,.85)', borderRadius: 6, padding: '0 5px', boxShadow: `0 0 0 1.5px ${g.color}55`,
        }}
      >{t.name}</span>
      {photo ? (
        /* المجسم يملأ الصندوق: نستخدم صندوق المحتوى الشفاف لكل صورة (لا تكبير موحّد)
           وخلفية الصندوق شفافة تمامًا — لا أبيض — وهامش 1px فوق/تحت يضمن فاصلًا
           عن الاسم والسعر بلا تصغير المجسم (المجسم نفسه يملأ الصندوق 100%) */
        <span
          className="relative z-0 shrink-0 overflow-hidden"
          style={{ width: 46, height: 34, margin: '1px 0', background: 'var(--c-white)', borderRadius: 5, boxShadow: `0 2px 5px rgba(0,0,0,.28), 0 0 0 1.5px ${g.color}66` }}
        >
          <PlacePhoto
            countryId={engine.country.id}
            tile={t.i}
            lazy
            boxRatio={(owner ? 36 : 46) / (owner ? 22 : 34)}
            className="absolute inset-0 h-full w-full select-none"
          />
        </span>
      ) : (
        <PropertyArt tile={t.i} className="z-0 h-[30px] w-[30px] shrink-0" />
      )}
      {owner && (
        <AutoFitText text={owner.name} max={10.5} min={7} className="z-10 max-w-full text-center font-black text-white" style={{ background: owner.color, borderRadius: 6, padding: '0 5px', lineHeight: 1.25 }} />
      )}
      <span dir="rtl" className="z-10 max-w-full -mt-0.5 whitespace-nowrap rounded-md px-1.5 font-extrabold leading-[1.25]" style={{ background: g.color, color: 'var(--c-white)', boxShadow: `0 2px 0 rgba(0,0,0,.22), 0 0 9px ${g.color}66`, marginBottom: t.side === 'top' ? 9 : 0, marginTop: t.side === 'bottom' ? 9 : 0, fontSize: Math.min(priceFont(price), fitFont(price, usable, 9, 12)) }}>{price}</span>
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
              left: t.col * tx + tx / 2 + ox, top: t.row * TY + TY / 2 + oy + 10, transition: 'left .25s linear, top .25s linear',
              transform: 'translate(-50%,-62%)',
              animation: moving ? 'token-hop .26s ease-in-out infinite' : active ? 'token-idle 1.2s ease-in-out infinite' : undefined,
              zIndex: active ? 25 : 20,
            }}
          >
            <div className="relative">
              {active && <span className="absolute -inset-2 rounded-full" style={{ background: `${p.color}66`, animation: 'ring-pulse 1.2s ease-in-out infinite' }} />}
              <Avatar id={p.id} size={42} ring={p.color} mood={s.mood[p.idx] ?? 'idle'} still={(s.mood[p.idx] ?? 'idle') === 'idle'} />
              <span className="absolute left-1/2 top-full -mt-[3px] h-0 w-0 -translate-x-1/2" style={{ borderLeft: '7px solid transparent', borderRight: '7px solid transparent', borderTop: `10px solid ${p.color}` }} />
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
          <div key={p.id} className="pointer-events-none absolute z-40 -mt-6 whitespace-nowrap rounded-full px-3 py-1 text-[22px] font-black text-white shadow-lg ring-2 ring-white" dir="rtl"
            style={{ left: t.col * tx + tx / 2, top: t.row * TY + 22, background: p.amount > 0 ? 'var(--c-green2)' : 'var(--c-red)', animation: 'money-rise 2s ease-out both', borderColor: pl.color }}>
            {p.amount > 0 ? '+' : '−'}{fmt(Math.abs(p.amount))} <Coin size={20} />
          </div>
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
    <div className={`scroll-y flex min-h-0 flex-col overflow-y-auto ${rank.length >= 4 ? 'gap-[3px]' : 'gap-[7px]'}`}>
      {rank.map((idx, r) => {
        const p = s.players[idx];
        const active = s.turn === idx && s.phase !== 'over';
        const targetable = !!tg && tg.kind === 'opponent' && idx !== tg.who && !p.bankrupt;
        const owned = engine.ownedTiles(idx);
        const assets = engine.assets(idx);
        const c = { ...charOf(p.id), color: p.color };
        const mood = s.mood[idx] ?? 'idle';
        const role = p.human ? (p.label ?? 'أنت') : (p.label ?? 'كمبيوتر');
        const focused = focus === idx;
        const many = rank.length >= 4;
        return (
          <button key={idx} dir="rtl" onClick={() => onFocus(idx)}
            title={targetable ? `🎯 اختار ${p.name} كهدف للكارت` : focused ? 'إلغاء التركيز على بلاده' : `نوّر بلاد ${p.name} بس على اللوحة`}
            className={`relative rounded-2xl px-2.5 ${rank.length >= 4 ? 'py-[1px]' : 'py-[5px]'} text-right transition-transform active:scale-[.985] ${p.bankrupt ? 'opacity-45 grayscale' : ''}`}
            style={{ background: targetable ? 'var(--c-white)' : active || focused ? 'var(--c-white)' : 'rgba(255,255,255,.72)', border: `3px solid ${targetable ? '#F5A300' : focused ? c.color : active ? c.color : 'transparent'}`, boxShadow: targetable ? '0 0 0 3px #F5A30066, 0 6px 14px rgba(60,30,140,.25)' : focused ? `0 0 0 3px ${c.color}88, 0 0 22px 6px ${c.color}66, 0 6px 14px rgba(60,30,140,.25)` : active ? `0 0 0 3px ${c.color}55, 0 6px 14px rgba(60,30,140,.25)` : '0 2px 0 rgba(120,100,180,.25)', animation: targetable ? 'target-pulse 1s ease-in-out infinite' : undefined }}>

            <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-2">
              {/* دائرة المركز — بلون اللاعب */}
              <span
                title={`المركز ${r + 1}`}
                className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full text-[15px] font-black leading-none text-white"
                style={{
                  background: `linear-gradient(180deg, ${c.light}, ${c.color})`,
                  boxShadow: r === 0 ? '0 0 0 2px var(--c-white), 0 0 0 4px #F5A30088, 0 2px 5px rgba(0,0,0,.3)' : '0 0 0 2px var(--c-white), 0 2px 5px rgba(0,0,0,.28)',
                  textShadow: '0 1px 2px rgba(0,0,0,.35)',
                }}
              >{r + 1}</span>

              <Avatar id={p.id} size={rank.length >= 4 ? 34 : 40} mood={mood} still={mood === 'idle'} />

              <div className="flex min-w-0 items-center gap-1">
                <AutoFitText text={p.name} max={20} min={12} className="min-w-0 flex-1 font-black leading-[1.2] text-[var(--c-ink)]" />
                {r === 0 && !p.bankrupt && <span title="المتصدّر" className="shrink-0 text-[13px] leading-none">👑</span>}
                {p.inJail && <span title="محبوس في السجن" className="shrink-0 text-[12px] leading-none">⛓️</span>}
                {(p.jailFree ?? 0) > 0 && <span title="كارت خروج من السجن" className="shrink-0 text-[12px] leading-none">🗝️</span>}
                {p.skip > 0 && <span title="موقوف دور" className="shrink-0 text-[12px] leading-none">⏳</span>}
                {(p.frozen ?? 0) > 0 && <span title="مجمّد: ممنوع شراء وبناء وتداول لحد نهاية الجولة" className="shrink-0 text-[12px] leading-none">🧊</span>}
                {(p.immune ?? 0) > 0 && <span title="حصانة ملكية: لا إيجارات ولا ضرائب عليه الجولة دي" className="shrink-0 text-[12px] leading-none">🛡️</span>}
                {(p.rentFreeze ?? 0) > 0 && <span title="تجميد إيجار: محدش يحصل إيجار منه الجولة دي" className="shrink-0 text-[12px] leading-none">🧾</span>}
                {(p.held ?? []).length > 0 && isMine(engine, p) && <span title={`في جيبه ${(p.held ?? []).length} كارت أسطوري`} className="shrink-0 text-[12px] leading-none">🃏</span>}
                {p.seizeTo && <span title={`إيجاراته مصادَرة لـ ${s.players[p.seizeTo.to]?.name} الجولة دي`} className="shrink-0 text-[12px] leading-none">🏴</span>}
                {p.court && <span title={`تحت المحكمة: دين ${fmt(p.court.amount)} · فاضل ${p.court.left} جولة`} className="shrink-0 text-[12px] leading-none">⚖️</span>}
              </div>

            </div>

            {/* صناديق الأرقام (طلب حسام 56520678): كاش (الأهم والأكبر) · ثروة · بلاد — في 4 لاعبين تتحول لسطر واحد مدمج عشان كل الكروت تدخل */}
            <div className={`${many ? 'mt-[3px]' : 'mt-[5px]'} grid grid-cols-[1.7fr_1fr_1fr] gap-1.5`}>
              <div title={`الكاش الحالي: ${fmt(p.money)}`} className={`flex items-center justify-center ${many ? 'gap-1 px-1.5 py-[2px]' : 'gap-1.5 px-2 py-[3px]'} rounded-xl text-white`} style={{ background: 'linear-gradient(180deg,#2ea35f,#1c7a44)', boxShadow: '0 2px 0 #14532d, 0 4px 8px rgba(20,83,45,.35)' }}>
                <Coin size={many ? 15 : 22} />
                <div className={`${many ? 'flex items-baseline gap-1' : 'leading-tight'}`}>
                  <div className="text-[10px] font-bold opacity-90">كاش</div>
                  <div className={`${many ? 'text-[16px]' : 'text-[20px]'} font-black tabular-nums leading-[1.1]`}>{fmtShort(p.money)}</div>
                </div>
              </div>
              <div title={`الثروة الصافية: ${fmt(engine.net(idx))}`} className={`flex items-center justify-center rounded-xl px-1.5 text-white ${many ? 'flex-row gap-1 py-[2px]' : 'flex-col py-[3px] leading-tight'}`} style={{ background: 'linear-gradient(180deg,#9b7bff,var(--c-violet2))', boxShadow: '0 2px 0 #3b1fa6, 0 4px 8px rgba(59,31,166,.35)' }}>
                <div className="text-[10px] font-bold opacity-90">الثروة</div>
                <div className={`flex items-center gap-[3px] ${many ? 'text-[16px]' : 'text-[20px]'} font-black tabular-nums leading-[1.1]`}><Coin size={many ? 14 : 18} />{fmtShort(engine.net(idx))}</div>
              </div>
              <div title={`معاه ${owned.length} بلد`} className={`flex items-center justify-center rounded-xl px-1.5 text-white ${many ? 'flex-row gap-1 py-[2px]' : 'flex-col py-[3px] leading-tight'}`} style={{ background: c.color, boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.25)' }}>
                <div className="flex items-center gap-[3px] text-[10px] font-bold opacity-90"><HouseIcon />بلاد</div>
                <div className={`${many ? 'text-[16px]' : 'text-[20px]'} font-black tabular-nums leading-[1.1]`}>{owned.length}</div>
              </div>
            </div>

            {/* سطر المعلومات: الدور · قيمة العقارات · شرائط المجموعات — مع 4 لاعبين يختفي سطر العقارات توفيرًا للمساحة */}
            <div className={`${many ? 'mt-[3px]' : 'mt-[4px]'} flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-black`}>
              <span title={`الدور: ${role}`} className="shrink-0 rounded-lg bg-[#efeaff] px-1.5 py-[2px] text-[var(--c-violet2)]">{role}</span>
              {!many && (
                <span title={`الممتلكات: ${owned.length} عقار · قيمتها ${fmt(assets)}`} className="flex shrink-0 items-center gap-1 rounded-lg bg-[#eef0f8] px-1.5 py-[2px] text-[#4a4670]">
                  <HouseIcon /><span className="tabular-nums">{fmtShort(assets)}</span>
                </span>
              )}
              <div className="flex min-w-0 flex-1 items-center gap-[3px] overflow-hidden">
                {owned.length === 0
                  ? <span className="text-[9px] font-bold text-[#b9b0d8]">لسه من غير عقارات</span>
                  : owned.slice(0, 10).map((k) => <i key={k} className="block h-[7px] w-[10px] shrink-0 rounded-[2px]" style={{ background: GROUPS[engine.board[k].group!].color }} />)}
                {owned.length > 10 && <span className="shrink-0 text-[9px] font-black text-[#8a7fbb]">+{owned.length - 10}</span>}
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

function TurnCard({ engine }: { engine: Engine }) {
  const s = engine.s;
  const p = s.players[s.turn];
  const c = { ...charOf(p.id), color: p.color };
  const mine = engine.isLocalTurn && s.phase === 'awaitRoll';
  const status =
    s.phase === 'rolling' ? 'بيرمي النرد…' : s.phase === 'moving' ? 'بيتحرك…' : s.phase === 'decision' ? 'بيفكر في القرار…' :
    s.phase === 'auction' ? '🔨 المزاد شغال!' : s.phase === 'card' ? '🃏 سحب بطاقة' : s.phase === 'over' ? 'خلصت اللعبة' : p.human ? 'جاهز…' : 'بيجهز لدوره…';
  const total = s.dice ? s.dice[0] + s.dice[1] : 0;
  return (
    <div dir="rtl" className="relative overflow-hidden rounded-[28px] p-4 text-white shadow-[0_8px_0_#2a1470,0_14px_24px_rgba(40,10,120,.4)]" style={{ background: 'linear-gradient(135deg,var(--c-violet2),#4a22c4 60%,#3a1aa0)' }}>
      <span className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-4">
        <div className="relative shrink-0" style={{ width: 104, height: 104 }}>
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${c.color}, ${c.dark})`, boxShadow: '0 0 0 4px var(--c-white)' }} />
          <div className="absolute inset-0 grid place-items-end justify-center overflow-hidden rounded-full">
            <Character id={p.id} mood={s.mood[p.idx] ?? 'idle'} size={96} />
          </div>
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[15px] font-bold text-white/75">الدور على</div>
          <AutoFitText text={p.name} max={38} min={18} weight={800} className="font-display font-extrabold leading-none" />
          <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[17px] font-extrabold tabular-nums text-[var(--c-gold-soft)]"><Coin size={19} />{fmt(p.money)}</div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2" dir="ltr">
            {s.dice ? <><MiniDie value={s.dice[0]} size={52} /><MiniDie value={s.dice[1]} size={52} /></> : <><span className="grid h-[52px] w-[52px] place-items-center rounded-xl bg-white/15 text-[26px] font-black">?</span><span className="grid h-[52px] w-[52px] place-items-center rounded-xl bg-white/15 text-[26px] font-black">?</span></>}
          </div>
          <div className="text-[22px] font-black text-[var(--c-gold-soft)]">{s.dice ? `= ${total}` : mine ? 'ارمي!' : '…'}</div>
        </div>
      </div>
      <div className="relative mt-3">
        {mine ? (
          <button onClick={() => engine.roll()} className="btn-3d shine a-glow relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#ffdc5e] to-[#ffb300] py-2.5 text-[26px] font-black text-[var(--c-brown)]">
            <span className="relative z-10 inline-flex items-center justify-center gap-2"><svg width="30" height="30" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="var(--c-white)" stroke="var(--c-brown)" strokeWidth="2"/><circle cx="8" cy="8" r="2" fill="var(--c-brown)"/><circle cx="16" cy="16" r="2" fill="var(--c-brown)"/><circle cx="12" cy="12" r="2" fill="var(--c-brown)"/><circle cx="16" cy="8" r="2" fill="var(--c-brown)"/><circle cx="8" cy="16" r="2" fill="var(--c-brown)"/></svg>ارمي النرد</span>
          </button>
        ) : (
          <div className="w-full rounded-2xl bg-black/25 py-2.5 text-center text-[22px] font-extrabold text-white/90">{status}</div>
        )}
      </div>
    </div>
  );
}

/* جيب الكروت الأسطورية: مكان ثابت ظاهر في نص اللوحة — دوس العب في دورك */
function HeldCardsPanel({ engine }: { engine: Engine }) {
  const s = engine.s;
  const me = engine.human;
  const held = (me.held ?? []).map((id) => LEGEND_CARDS.find((l) => l.id === id)!).filter(Boolean);
  const canPlay = engine.isLocalTurn && s.phase === 'awaitRoll' && s.players[s.turn]?.idx === me.idx;
  return (
    <div dir="rtl" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border-[4px] border-white bg-gradient-to-b from-[#2a1b66] to-[#1c1147] shadow-[0_6px_0_#cdbff0,0_12px_20px_rgba(60,30,140,.25)]">
      <div className="flex shrink-0 items-center gap-1.5 px-3 py-1">
        <span className="text-[16px]">🃏</span>
        <span className="text-[14px] font-black text-[var(--c-gold)]">كروتي الأسطورية</span>
        {held.length > 0 && <span className="rounded-full bg-[#ffd23f33] px-2 py-px text-[11px] font-black text-[var(--c-gold-soft)] ring-1 ring-[#ffd23f66]">{held.length}</span>}
        {!canPlay && held.length > 0 && <span className="mr-auto text-[10.5px] font-bold text-white/60">تلعبها في دورك قبل رمي النرد</span>}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center gap-3 overflow-x-auto px-2.5 pb-1.5 pt-1">
        {held.length === 0 && (
          <div className="grid h-full w-full place-items-center rounded-xl bg-white/6 px-2 text-center text-[11.5px] font-bold leading-relaxed text-white/55">مفيش كروت محفوظة دلوقتي. الكروت اللي بتكسبها من الخانات بتتخزن هنا وتلعبها وقت ما تحب في دورك.</div>
        )}
        {held.map((l) => {
          const face = cardFaceUrl(byId(l.id) ?? { id: l.id, deck: 'legend', icon: l.icon, title: l.title, text: l.text, val: '', r: 'gold' }, 2, RARITY_META[rarityOf(l.id)].color);
          return (
            <div key={l.id} className="relative h-full min-h-0 shrink-0" style={{ aspectRatio: '768/1088' }} title={`${l.title}: ${l.text}`}>
              <img src={face} alt={l.title} className="absolute inset-x-0 bottom-[24px] top-0 w-full rounded-[7px] object-cover shadow-[0_3px_10px_rgba(0,0,0,.55)] ring-1 ring-white/25" />
              <button disabled={!canPlay} onClick={() => engine.playHeld(l.id)}
                className="btn-3d absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gradient-to-b from-[#ffdc5e] to-[#ffb300] px-3 py-0.5 text-[12px] font-black text-[var(--c-brown)]"
                style={canPlay ? undefined : { opacity: .45, filter: 'grayscale(.5)' }}>
                العب ▶
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Board({ engine, onTile, onSound, onExit, muted, tx, toolbar, onBank }: { toolbar?: React.ReactNode; engine: Engine; onTile: (i: number) => void; onSound: () => void; onExit: () => void; muted: boolean; tx: number; onBank?: () => void }) {
  const { BW, BH } = boardSize(tx);
  const s = engine.s;
  const [volOpen, setVolOpen] = useState(false);
  /* تركيز لاعب: ضغطة على لاعب من القائمة تطفي كل البلاد وتنوّر بلاده هو بس */
  const [focus, setFocus] = useState<number | null>(null);
  useEffect(() => { if (focus !== null && (s.players[focus]?.bankrupt || !s.players[focus])) setFocus(null); }, [focus, s.players]);
  return (
    <div dir="ltr" className="relative overflow-hidden rounded-[34px]" style={{ width: BW, height: BH, background: '#F3EEFF', boxShadow: '0 0 0 6px var(--c-white), 0 0 0 10px #2b1b7a, 0 20px 50px rgba(0,0,0,.5)' }}>
      {/* map-like street texture */}
      <svg className="absolute inset-0" width={BW} height={BH} aria-hidden>
        <defs>
          <pattern id="streets" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M0 30 H120 M0 90 H120 M30 0 V120 M90 0 V120" stroke="#e1d9f7" strokeWidth="6" fill="none" />
            <path d="M0 0 L120 120" stroke="#e9e3fa" strokeWidth="3" />
          </pattern>
        </defs>
        <rect x={tx} y={TY} width={BW - 2 * tx} height={BH - 2 * TY} fill="url(#streets)" />
        <rect x={tx + 3} y={TY + 3} width={BW - 2 * tx - 6} height={BH - 2 * TY - 6} fill="none" stroke="#d3c7f3" strokeWidth={4} rx={14} />
      </svg>

      {/* centre HUD */}
      <div className="absolute flex gap-5 p-5" style={{ left: tx, top: TY, width: BW - 2 * tx, height: BH - 2 * TY }}>
        <div className={`flex min-h-0 w-[470px] flex-col ${engine.s.players.length >= 4 ? 'gap-2' : 'gap-4'}`}>
          <TurnCard engine={engine} />
          <Standings engine={engine} focus={focus} onFocus={(i) => {
            const tg = engine.s.targeting;
            if (tg && tg.kind === 'opponent' && isMine(engine, engine.s.players[tg.who]) && i !== tg.who && !engine.s.players[i].bankrupt) { engine.pickTarget(i); return; }
            setFocus((f) => (f === i ? null : i));
          }} />
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <div dir="rtl" className="flex items-center gap-2 rounded-2xl bg-white/85 px-3 py-2 shadow-[0_3px_0_#cdbff0]">
            <FlagBadge id={engine.country.id} size={26} title={`علم ${engine.country.nameAr}`} />
            <span className="text-[16px] font-black text-[var(--c-panel2)]">{engine.country.nameAr}</span>
            <span className="rounded-full bg-[var(--c-violet2)] px-2 py-0.5 text-[11px] font-black text-white">{engine.country.currency.symbol} {engine.country.currency.nameAr}</span>
            <span className="flex-1" />
            {toolbar}
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border-[4px] border-white shadow-[0_6px_0_#cdbff0,0_12px_20px_rgba(60,30,140,.25)]">
            <CityIllustration className="h-full w-full" />
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-1">
              <BankLogo className="h-[46%] w-auto max-w-[76%] drop-shadow-[0_3px_5px_rgba(0,0,0,.3)]" />
            </div>
            <span dir="rtl" className="absolute left-1/2 top-1.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-3.5 py-0.5 text-[14px] font-black text-[var(--c-panel2)] shadow">
              {engine.endless ? `الجولة ${s.round} · مفتوحة` : `الجولة ${Math.min(s.round, s.total)} من ${s.total}`}
            </span>
            {onBank && (
              <button
                onClick={onBank}
                aria-label="البنك"
                title="البنك: رهن وفك رهن وبيع مباني"
                className="group absolute bottom-[2%] left-[1.5%] z-10 flex w-[15%] cursor-pointer flex-col items-center transition-transform duration-150 hover:scale-105 active:scale-95"
              >
                <BankBuilding className="w-full drop-shadow-[0_3px_3px_rgba(60,30,0,.35)]" />
                <span className="-mt-0.5 rounded-full bg-[var(--c-violet2)] px-2.5 py-px text-[11px] font-black text-white shadow-[0_2px_0_#3b1ca0] transition group-hover:bg-[#7b4dff]">البنك</span>
              </button>
            )}
          </div>
          <HeldCardsPanel engine={engine} />
          <div dir="rtl" className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 shadow-[0_3px_0_#cdbff0]">
            {engine.endless ? (
              <div className="flex-1 text-[13px] font-black text-[var(--c-panel2)]">مباراة مفتوحة — تخلص لما يفضل لاعب واحد واقف 🏆</div>
            ) : (
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-[14px] font-black text-[var(--c-panel2)]"><span>تقدّم المباراة</span><span>{Math.round((Math.min(s.round, s.total) / s.total) * 100)}%</span></div>
                <ProgressBar value={Math.min(s.round, s.total)} max={s.total} color="var(--c-violet2)" track="#e4dcfa" h={12} />
              </div>
            )}
            <div className="relative">
            <IconButton onClick={() => setVolOpen((o) => !o)} aria-label="الصوت" className="!h-12 !w-12 !bg-[var(--c-violet2)] !text-[22px]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--c-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="var(--c-white)"/>{muted ? <path d="M17 9l5 6M22 9l-5 6"/> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>}</svg></IconButton>
              {volOpen && (
                <div dir="rtl" className="absolute bottom-[58px] right-0 z-40 w-[236px] rounded-2xl border-2 border-white/25 bg-[#2b1b7a] p-2 shadow-[0_8px_20px_rgba(0,0,0,.45)]">
                  <div className="mb-1 text-[11px] font-black text-white/85">صوت الشخصيات</div>
                  <VoiceControl showPreview />
                  <button
                    onClick={onSound}
                    className="btn-3d mt-1 w-full rounded-lg bg-white/15 px-2 py-1 text-[10.5px] font-black text-white"
                  >
                    {muted ? '🔔 تشغيل المؤثرات' : '🔕 كتم المؤثرات'}
                  </button>
                </div>
              )}
            </div>
            <IconButton onClick={onExit} aria-label="خروج" className="!h-12 !w-12 !bg-[var(--c-red)] !text-[22px]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--c-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg></IconButton>
          </div>
        </div>
      </div>

      {engine.board.map((t) => <TileView key={t.i} t={t} engine={engine} tx={tx} focus={focus} onClick={() => {
        const tg = engine.s.targeting;
        if (tg?.kind === 'tile' && isMine(engine, engine.s.players[tg.who])) { engine.pickTile(t.i); return; }
        onTile(t.i);
      }} />)}
      {s.targeting && isMine(engine, s.players[s.targeting.who]) && (
        <div
          dir="rtl"
          className="absolute left-1/2 top-2 z-40 -translate-x-1/2 rounded-full px-4 py-1 text-[15px] font-black text-white shadow-[0_3px_0_rgba(0,0,0,.4)] ring-2 ring-white"
          style={{ background: 'linear-gradient(180deg,#f7b733,#e8890c)', animation: 'target-pulse 1s ease-in-out infinite' }}
        >🎯 {s.targeting!.kind === 'tile' ? `اختار خانة على اللوحة — «${LEGEND_CARDS.find((c) => c.id === s.targeting!.cardId)?.title ?? 'الأسطوري'}»` : `اختار منافسًا لكارت «${LEGEND_CARDS.find((c) => c.id === s.targeting!.cardId)?.title ?? 'الأسطوري'}»`}</div>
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
