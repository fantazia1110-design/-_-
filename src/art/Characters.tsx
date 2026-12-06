import type { CSSProperties, ReactNode } from 'react';
import { charOf } from '../game/data';
import { Portrait } from './Portrait';
import type { CharId, Mood } from '../game/data';

const INK = '#2a1a3a';
const SKIN: Partial<Record<CharId, { s: string; d: string }>> = {
  youssef: { s: '#D9A066', d: '#BC834D' },
  layla: { s: '#EBBB8E', d: '#CF9A6E' },
  karim: { s: '#B87A4B', d: '#9A6038' },
  mona: { s: '#F4CAA5', d: '#DCA97F' },
};
const moodClass: Record<Mood, string> = {
  idle: 'char-idle', cheer: 'char-cheer', win: 'char-win', sad: 'char-sad', wow: 'char-wow', lose: 'char-lose',
};

function Brows({ mood, c }: { mood: Mood; c: string }) {
  const p = { stroke: c, strokeWidth: 3.6, fill: 'none', strokeLinecap: 'round' as const };
  if (mood === 'sad' || mood === 'lose')
    return <g {...p}><path d="M39 51 L54 45" /><path d="M66 45 L81 51" /></g>;
  if (mood === 'wow' || mood === 'win')
    return <g {...p}><path d="M40 44 Q47 37 54 43" /><path d="M66 43 Q73 37 80 44" /></g>;
  if (mood === 'cheer')
    return <g {...p}><path d="M40 47 Q47 41 54 46" /><path d="M66 46 Q73 41 80 47" /></g>;
  return <g {...p}><path d="M40 49 Q47 44 54 48" /><path d="M66 48 Q73 44 80 49" /></g>;
}

function Eyes({ mood }: { mood: Mood }) {
  const line = { stroke: INK, strokeWidth: 3.4, fill: 'none', strokeLinecap: 'round' as const };
  if (mood === 'cheer' || mood === 'win')
    return <g {...line}><path d="M41 61 Q47 52 53 61" /><path d="M67 61 Q73 52 79 61" /></g>;
  if (mood === 'lose')
    return <g {...line}><path d="M41 58 Q47 65 53 58" /><path d="M67 58 Q73 65 79 58" /></g>;
  const big = mood === 'wow';
  const rx = big ? 7.2 : 5.6;
  const ry = big ? 8.8 : 6.8;
  const pr = big ? 2.8 : 3.6;
  return (
    <g className="eye-blink">
      {[47, 73].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={60} rx={rx} ry={ry} fill="#fff" stroke={INK} strokeWidth={1.6} />
          <circle cx={x + (mood === 'sad' ? 0 : 0.6)} cy={mood === 'sad' ? 62 : 61} r={pr} fill={INK} />
          <circle cx={x + 1.6} cy={58.8} r={1.2} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === 'cheer' || mood === 'win')
    return (
      <g>
        <path d="M46 79 Q60 104 74 79 Q60 83 46 79Z" fill="#5b1626" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M51 89 Q60 84 69 89 Q60 98 51 89Z" fill="#ff7b8f" />
        <path d="M49 80.5 Q60 84 71 80.5 L70 83 Q60 86 50 83Z" fill="#fff" />
      </g>
    );
  if (mood === 'sad') return <path d="M50 88 Q60 78 70 88" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />;
  if (mood === 'wow') return <ellipse cx={60} cy={85} rx={5.5} ry={7.5} fill="#5b1626" stroke={INK} strokeWidth={2} />;
  if (mood === 'lose') return <path d="M47 88 q4 -6 8 0 t8 0 t8 0" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />;
  return <path d="M48 81 Q60 92 72 81" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />;
}

function Sparkle({ x, y, d = 0, c = '#FFD23F' }: { x: number; y: number; d?: number; c?: string }) {
  return (
    <path
      className="a-twinkle"
      style={{ animationDelay: `${d}s`, transformBox: 'fill-box', transformOrigin: 'center' } as CSSProperties}
      d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2}Z`}
      fill={c}
    />
  );
}

function Arms({ mood, sleeve, skin }: { mood: Mood; sleeve: string; skin: string }) {
  if (mood === 'cheer' || mood === 'win')
    return (
      <g strokeLinecap="round" fill="none">
        <path d="M28 120 Q8 96 12 66" stroke={sleeve} strokeWidth={15} />
        <path d="M92 120 Q112 96 108 66" stroke={sleeve} strokeWidth={15} />
        <circle cx={12} cy={60} r={8.5} fill={skin} stroke={INK} strokeWidth={1.6} />
        <circle cx={108} cy={60} r={8.5} fill={skin} stroke={INK} strokeWidth={1.6} />
      </g>
    );
  return null;
}
function HandsOnFace({ mood, skin, sleeve }: { mood: Mood; skin: string; sleeve: string }) {
  if (mood !== 'wow') return null;
  return (
    <g>
      <path d="M26 122 Q14 100 30 84" stroke={sleeve} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d="M94 122 Q106 100 90 84" stroke={sleeve} strokeWidth={14} fill="none" strokeLinecap="round" />
      <circle cx={32} cy={80} r={8.5} fill={skin} stroke={INK} strokeWidth={1.6} />
      <circle cx={88} cy={80} r={8.5} fill={skin} stroke={INK} strokeWidth={1.6} />
    </g>
  );
}

export function CharacterClassic({
  id, mood = 'idle', size = 96, crop = 'bust', className = '', still = false,
}: { id: CharId; mood?: Mood; size?: number; crop?: 'bust' | 'face'; className?: string; still?: boolean }) {
  const def = charOf(id);
  const sk = SKIN[id] ?? { s: '#D9A066', d: '#BC834D' };
  const vb = crop === 'face' ? '16 12 88 88' : '0 0 120 140';
  const h = crop === 'face' ? size : size * (140 / 120);
  let back: ReactNode = null;
  let body: ReactNode = null;
  let front: ReactNode = null;
  let hair = '#241a2e';
  let sleeve = def.color;
  let headR = 32;
  let headY = 62;

  if (id === 'youssef') {
    sleeve = '#F5B700';
    body = (
      <g>
        <path d="M16 140 Q16 104 44 98 L76 98 Q104 104 104 140Z" fill="#F5B700" stroke={INK} strokeWidth={2} />
        <path d="M46 98 L60 116 L74 98 L66 96 L60 104 L54 96Z" fill="#fff" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M50 134 L60 118 L70 134Z" fill="#fff4c4" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <circle cx={60} cy={128} r={1.8} fill={INK} />
      </g>
    );
    front = (
      <g>
        <path d="M27 58 Q22 22 60 20 Q98 22 93 58 Q88 38 72 35 Q60 44 46 36 Q32 40 27 58Z" fill={hair} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M44 22 Q52 8 70 16 Q64 20 60 24Z" fill={hair} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M45 75 Q53 69 60 73 Q67 69 75 75 Q67 80 60 77 Q53 80 45 75Z" fill={hair} stroke={INK} strokeWidth={1.4} />
      </g>
    );
  }
  if (id === 'layla') {
    headR = 29; headY = 63;
    hair = '#0f6b36';
    sleeve = '#13803A';
    back = (
      <g>
        <ellipse cx={60} cy={66} rx={42} ry={47} fill="#22B455" stroke={INK} strokeWidth={2} />
      </g>
    );
    body = (
      <g>
        <path d="M16 140 Q18 102 60 98 Q102 102 104 140Z" fill="#1FA04D" stroke={INK} strokeWidth={2} />
        <path d="M30 140 Q34 112 60 108 Q86 112 90 140" fill="none" stroke="#13803A" strokeWidth={2} />
        <path d="M46 138 Q50 120 60 116" fill="none" stroke="#13803A" strokeWidth={2} />
        <circle cx={82} cy={114} r={6} fill="#FF86B8" stroke={INK} strokeWidth={1.5} />
        <circle cx={82} cy={114} r={2.2} fill="#FFE27A" />
      </g>
    );
    front = (
      <g>
        <path d="M29 62 Q30 28 60 26 Q90 28 91 62 Q86 44 60 42 Q34 44 29 62Z" fill="#22B455" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M32 60 Q36 46 60 44" fill="none" stroke="#6BE08F" strokeWidth={2} strokeLinecap="round" />
        <g stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none">
          <path d="M40 56 L37 53" /><path d="M80 56 L83 53" />
        </g>
      </g>
    );
  }
  if (id === 'karim') {
    hair = '#1c1420';
    sleeve = '#EF3E4A';
    back = (
      <g fill={hair} stroke={INK} strokeWidth={1.6}>
        <circle cx={32} cy={58} r={11} /><circle cx={88} cy={58} r={11} /><circle cx={30} cy={70} r={8} /><circle cx={90} cy={70} r={8} />
      </g>
    );
    body = (
      <g>
        <path d="M14 140 Q14 104 42 98 L78 98 Q106 104 106 140Z" fill="#EF3E4A" stroke={INK} strokeWidth={2} />
        <path d="M44 98 Q60 112 76 98 L70 94 Q60 102 50 94Z" fill="#B31E2A" stroke={INK} strokeWidth={1.6} />
        <path d="M52 108 L52 124 M68 108 L68 124" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M34 140 Q40 128 60 128 Q80 128 86 140" fill="#D12F3B" stroke={INK} strokeWidth={1.6} />
      </g>
    );
    front = (
      <g>
        <path d="M27 52 Q28 18 60 18 Q92 18 93 52 Q60 40 27 52Z" fill="#EF3E4A" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M24 50 Q60 66 100 48 Q104 58 62 66 Q36 66 24 56Z" fill="#B31E2A" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <circle cx={60} cy={17} r={3.2} fill="#B31E2A" stroke={INK} strokeWidth={1.4} />
        <path d="M52 91 Q60 100 68 91 Q60 95 52 91Z" fill={hair} />
        <path d="M46 76 Q60 71 74 76" fill="none" stroke={hair} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
      </g>
    );
  }
  if (id === 'mona') {
    hair = '#4a2a1a';
    sleeve = '#3B82F6';
    back = (
      <path d="M22 66 Q16 18 60 16 Q104 18 98 66 L99 98 Q92 106 82 96 L82 62 L38 62 L38 96 Q28 106 21 98Z" fill={hair} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    );
    body = (
      <g>
        <path d="M16 140 Q16 104 44 98 L76 98 Q104 104 104 140Z" fill="#3B82F6" stroke={INK} strokeWidth={2} />
        <path d="M46 98 Q60 108 74 98" fill="#fff" stroke={INK} strokeWidth={1.6} />
        <path d="M60 108 L60 140" stroke="#fff" strokeWidth={3} />
        <path d="M28 128 L36 140 M92 128 L84 140" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      </g>
    );
    front = (
      <g>
        <path d="M29 56 Q32 26 60 25 Q88 26 91 56 Q80 34 60 38 Q40 34 29 56Z" fill={hair} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M31 46 Q60 30 89 46" fill="none" stroke="#2D5BD7" strokeWidth={6} strokeLinecap="round" />
        <path d="M76 36 L88 28 L88 44Z M76 36 L66 28 L66 44Z" transform="translate(6 -4)" fill="#6EA8FF" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={82} cy={32} r={3} fill="#FFD23F" stroke={INK} strokeWidth={1.2} />
        <g stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none"><path d="M40 56 L37 53" /><path d="M80 56 L83 53" /></g>
      </g>
    );
  }

  return (
    <div
      className={`char-wrap inline-block shrink-0 ${still ? '' : moodClass[mood]} ${className}`}
      style={{ width: size, height: h }}
      aria-label={def.name}
    >
      <svg viewBox={vb} width="100%" height="100%" style={{ overflow: 'visible' }}>
        {back}
        <Arms mood={mood} sleeve={sleeve} skin={sk.s} />
        <rect x={50} y={86} width={20} height={20} rx={6} fill={sk.d} />
        {body}
        <ellipse cx={60 - headR - 1} cy={headY + 2} rx={5} ry={7} fill={sk.s} stroke={INK} strokeWidth={1.6} />
        <ellipse cx={60 + headR + 1} cy={headY + 2} rx={5} ry={7} fill={sk.s} stroke={INK} strokeWidth={1.6} />
        <circle cx={60} cy={headY} r={headR} fill={sk.s} stroke={INK} strokeWidth={2.2} />
        <ellipse cx={39} cy={73} rx={6} ry={3.6} fill="#ff6b81" opacity={0.32} />
        <ellipse cx={81} cy={73} rx={6} ry={3.6} fill="#ff6b81" opacity={0.32} />
        <Eyes mood={mood} />
        {mood === 'sad' || mood === 'lose' ? (
          <path className="a-twinkle" style={{ animation: 'tear 1.6s ease-in infinite' }} d="M43 68 Q40 74 43 77 Q46 74 43 68Z" fill="#6FC3FF" stroke="#2f7fc2" strokeWidth={0.8} />
        ) : null}
        <Mouth mood={mood} />
        <Brows mood={mood} c={id === 'youssef' || id === 'karim' ? hair : id === 'layla' ? '#3a2418' : '#3a2418'} />
        {front}
        <HandsOnFace mood={mood} skin={sk.s} sleeve={sleeve} />
        {mood === 'win' && (
          <g>
            <Sparkle x={8} y={22} /><Sparkle x={112} y={26} d={0.4} /><Sparkle x={104} y={4} d={0.8} c="#fff" /><Sparkle x={16} y={4} d={1.1} c="#fff" />
          </g>
        )}
        {mood === 'lose' && <text x={92} y={24} fontSize={16} fill="#9ec5ff" className="a-float-sm">💧</text>}
        {mood === 'wow' && <text x={88} y={22} fontSize={18} fill="#ffd23f" fontWeight={900} className="a-float-sm">!</text>}
      </svg>
    </div>
  );
}


/* ---------------- المسجون (نفس ستايل شخصيات اللعبة) ---------------- */
/** جسم + وش المسجون في مساحة 120×140، بيتحط جوه <svg> أو <g> (زي رسمة خانة السجن) */
export function PrisonerFigure() {
  const sk = { s: '#D9A066', d: '#BC834D' };
  const torso = 'M14 140 Q14 104 44 98 L76 98 Q106 104 106 140Z';
  return (
    <g>
      <defs><clipPath id="prz-torso"><path d={torso} /></clipPath></defs>
      <rect x={50} y={86} width={20} height={20} rx={6} fill={sk.d} />
      <path d={torso} fill="#fff" stroke={INK} strokeWidth={2} />
      <g clipPath="url(#prz-torso)">
        {[100, 112, 124, 136].map((y) => <rect key={y} x={0} y={y} width={120} height={6.5} fill={INK} />)}
      </g>
      <path d={torso} fill="none" stroke={INK} strokeWidth={2} />
      <path d="M46 98 Q60 108 74 98" fill="#fff" stroke={INK} strokeWidth={1.6} />
      <rect x={52} y={116} width={16} height={12} rx={2.5} fill="#FFE27A" stroke={INK} strokeWidth={1.4} />
      <text x={60} y={125.4} textAnchor="middle" fontSize={8.5} fontWeight={900} fill={INK} fontFamily="Cairo, sans-serif">101</text>
      <ellipse cx={27} cy={64} rx={5} ry={7} fill={sk.s} stroke={INK} strokeWidth={1.6} />
      <ellipse cx={93} cy={64} rx={5} ry={7} fill={sk.s} stroke={INK} strokeWidth={1.6} />
      <circle cx={60} cy={62} r={32} fill={sk.s} stroke={INK} strokeWidth={2.2} />
      <ellipse cx={39} cy={73} rx={6} ry={3.6} fill="#ff6b81" opacity={0.32} />
      <ellipse cx={81} cy={73} rx={6} ry={3.6} fill="#ff6b81" opacity={0.32} />
      <path d="M36 80 Q60 104 84 80 Q60 92 36 80Z" fill="#241a2e" opacity={0.28} />
      <Eyes mood="sad" />
      <Mouth mood="sad" />
      <Brows mood="sad" c="#241a2e" />
      <path d="M28 54 Q27 24 60 22 Q93 24 92 54 Q84 38 60 36 Q36 38 28 54Z" fill="#241a2e" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M44 28 Q60 20 76 28" fill="none" stroke="#4a3a5a" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}
/** إيدين المسجون ماسكة القضبان (تترسم فوق القضبان) */
export function PrisonerHands({ xl = 24, xr = 96, y = 96 }: { xl?: number; xr?: number; y?: number }) {
  return (
    <g>
      {[xl, xr].map((x) => (
        <g key={x}>
          <rect x={x - 6} y={y - 4} width={12} height={16} rx={6} fill="#D9A066" stroke={INK} strokeWidth={1.8} />
          <path d={`M${x - 6} ${y + 2} L${x + 6} ${y + 2} M${x - 6} ${y + 7} L${x + 6} ${y + 7}`} stroke={INK} strokeWidth={1.2} />
        </g>
      ))}
    </g>
  );
}

/* ---------------- Dallal (auctioneer) ---------------- */
/**
 * الدلال، راجل المزاد بثلاث هيئات (يختار اللاعب من الإعدادات)
 * -------------------------------------------------------------------------
 *   saeedi : صعيدي بعمامة وجلابية وصدرية
 *   beach  : قميص مشجّر وكأنه على البحر
 *   suit   : توكسيدو كحلي رسمي
 * العينان مفتوحتان في الثلاثة، ونفس الواجهة والحركات (bang · size · variant).
 */
export type DallalVariant = 'saeedi' | 'beach' | 'suit' | 'bahary';

const LOOKS = {
  saeedi: {
    skin: '#EBB489', skinD: '#D0946A',
    body: '#FBF6E8', bodyD: '#E8DDC4',
    sleeve: '#F1E9D5', legs: '#FBF6E8', shoe: '#6B4A2F',
    hair: '#241A2E', accent: '#B02338', gold: '#E9C25B',
  },
  beach: {
    skin: '#D99A6C', skinD: '#BE7E52',
    body: '#17A6A0', bodyD: '#0E7C78',
    sleeve: '#17A6A0', legs: '#D9C9A8', shoe: '#8A6A4A',
    hair: '#3A2A1E', accent: '#FFF3D0', gold: '#F0C244',
  },
  bahary: {
    skin: '#D79A62', skinD: '#BC7F48',
    body: '#FBF7EC', bodyD: '#E4DCC8',
    sleeve: '#D79A62', legs: '#26405E', shoe: '#6B4A2A',
    hair: '#1E1620', accent: '#2A62A8', gold: '#D9542F',
  },
  suit: {
    skin: '#F7C69B', skinD: '#E0A473',
    body: '#1E2A52', bodyD: '#141C3A',
    sleeve: '#1E2A52', legs: '#2B3A66', shoe: '#10162B',
    hair: '#1A1420', accent: '#F0C244', gold: '#F0C244',
  },
} as const;

export function DallalClassic({ bang = false, size = 220, className = '', variant = 'saeedi' }: {
  bang?: boolean; size?: number; className?: string; variant?: DallalVariant;
}) {
  const L = LOOKS[variant];
  const { skin, skinD, gold } = L;

  /* ---------- تفاصيل الملابس ---------- */
  const outfit = variant === 'saeedi' ? (
    <>
      {/* جلابية واسعة */}
      <path d="M54 132 Q110 104 166 132 Q178 190 172 250 Q110 264 48 250 Q42 190 54 132Z" fill={L.body} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M54 132 Q46 190 50 248 Q58 252 62 250 Q56 190 62 136Z" fill={L.bodyD} opacity={0.55} />
      <path d="M166 132 Q174 190 170 248 Q162 252 158 250 Q164 190 158 136Z" fill={L.bodyD} opacity={0.55} />
      <path d="M110 128 L110 262" stroke={L.bodyD} strokeWidth={2.4} opacity={0.8} />
      <path d="M74 138 L62 248 M146 138 L158 248" stroke={L.bodyD} strokeWidth={2.2} opacity={0.6} />
      {/* صدرية */}
      <path d="M92 124 L128 124 L126 208 Q110 214 94 208Z" fill="#5B3A2A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={110} cy={150} r={3.4} fill={gold} />
      <circle cx={110} cy={172} r={3.4} fill={gold} />
      <circle cx={110} cy={194} r={3.4} fill={gold} />
      {/* ياقة الجلابية */}
      <path d="M92 122 L110 152 L128 122 Q110 132 92 122Z" fill={L.body} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M92 122 L110 152 L128 122" fill="none" stroke={L.bodyD} strokeWidth={2.2} />
    </>
  ) : variant === 'beach' ? (
    <>
      {/* قميص مفتوح + تيشيرت أبيض */}
      <path d="M58 128 Q110 102 162 128 Q174 172 162 210 Q110 228 58 210 Q46 172 58 128Z" fill="#FFFDF8" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      {/* نصفي القميص المشجر */}
      <path d="M58 128 Q84 110 104 118 L96 212 Q76 214 58 208 Q46 172 58 128Z" fill={L.body} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      <path d="M162 128 Q136 110 116 118 L124 212 Q144 214 162 208 Q174 172 162 128Z" fill={L.body} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      {/* زخارف مشجّرة */}
      {[[70, 148], [86, 176], [66, 194], [150, 148], [134, 176], [154, 194]].map(([x, y], i) => (
        <g key={i} opacity={0.9}>
          <path d={`M${x} ${y} q7 -6 13 -2 q-3 8 -10 8 q-5 -1 -3 -6Z`} fill={L.accent} stroke="none" />
          <path d={`M${x + 2} ${y + 2} q6 1 9 4`} stroke={L.bodyD} strokeWidth={1.4} fill="none" />
          <circle cx={x + 2} cy={y + 12} r={1.8} fill={L.accent} />
        </g>
      ))}
      {/* ياقة القميص */}
      <path d="M104 118 L96 144 L84 122Z" fill={L.bodyD} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <path d="M116 118 L124 144 L136 122Z" fill={L.bodyD} stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
      {/* أزرار */}
      <circle cx={96} cy={158} r={2.8} fill={L.accent} />
      <circle cx={94} cy={182} r={2.8} fill={L.accent} />
    </>
  ) : variant === 'bahary' ? (
    <>
      {/* قميص مخطط بحري */}
      <defs>
        <clipPath id="dallal-bahary-shirt">
          <path d="M56 124 Q110 100 164 124 Q176 166 156 210 Q110 228 64 210 Q44 166 56 124Z" />
        </clipPath>
      </defs>
      <path d="M56 124 Q110 100 164 124 Q176 166 156 210 Q110 228 64 210 Q44 166 56 124Z" fill={L.body} />
      <g clipPath="url(#dallal-bahary-shirt)">
        {[134, 146, 158, 170, 182, 194, 206].map((y) => (
          <rect key={y} x={40} y={y} width={140} height={6.5} fill={L.accent} />
        ))}
        {/* جيب بتخطيط القميص */}
        <path d="M136 152 h20 v15 h-20Z" fill="none" stroke={INK} strokeWidth={2} opacity={0.55} />
      </g>
      <path d="M56 124 Q110 100 164 124 Q176 166 156 210 Q110 228 64 210 Q44 166 56 124Z" fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      {/* منديل أحمر */}
      <path d="M92 126 Q110 120 128 126 L110 162 Z" fill={L.gold} stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
      <path d="M92 126 Q110 134 128 126" fill="none" stroke="#AD3F1E" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={110} cy={132} r={4.4} fill="#AD3F1E" stroke={INK} strokeWidth={1.8} />
      {/* فتحة القميص وأزراره */}
      <path d="M110 166 L110 222" stroke={L.bodyD} strokeWidth={2.6} />
      <circle cx={110} cy={180} r={2.6} fill={INK} opacity={0.6} />
      <circle cx={110} cy={196} r={2.6} fill={INK} opacity={0.6} />
    </>
  ) : (
    <>
      {/* توكسيدو */}
      <path d="M58 128 Q110 102 162 128 Q174 170 162 208 Q110 226 58 208 Q46 170 58 128Z" fill={L.body} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M94 116 L110 180 L126 116 Q110 128 94 116Z" fill="#FFFDF7" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M96 118 Q80 134 74 168 L90 160 Q90 138 100 124Z" fill={L.bodyD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M124 118 Q140 134 146 168 L130 160 Q130 138 120 124Z" fill={L.bodyD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M74 168 L90 160" stroke={gold} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M146 168 L130 160" stroke={gold} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M88 132 Q110 122 88 152Z" fill={gold} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <path d="M132 132 Q110 122 132 152Z" fill={gold} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cx={110} cy={137} r={6} fill="#C79A1C" stroke={INK} strokeWidth={2.4} />
      <circle cx={110} cy={172} r={3.6} fill={gold} stroke={INK} strokeWidth={1.6} />
      <circle cx={110} cy={192} r={3.6} fill={gold} stroke={INK} strokeWidth={1.6} />
      <path d="M136 154 L158 148 L157 162 L135 166 Z" fill={L.bodyD} opacity={0.55} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M139 158 L153 154 L152 161 L140 164 Z" fill="#FFFDF7" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <rect x={58} y={202} width={104} height={11} rx={5} fill="#0E1428" stroke={INK} strokeWidth={2.6} />
      <rect x={101} y={200} width={18} height={15} rx={4} fill={gold} stroke={INK} strokeWidth={2.6} />
    </>
  );

  /* ---------- الرأس (عينان مفتوحتان دائمًا) ---------- */
  const head = variant === 'saeedi' ? (
    <>
      {/* عمامة */}
      <path d="M64 58 Q60 18 110 14 Q160 18 156 58 Q148 44 136 40 Q124 48 110 46 Q96 48 84 40 Q72 44 64 58Z" fill="#FDFBF2" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" />
      <path d="M70 44 Q92 30 110 32 Q132 30 150 44" stroke="#E6DFC9" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M68 52 Q92 36 112 38" stroke="#E6DFC9" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <path d="M150 40 Q166 50 156 68" stroke="#FDFBF2" strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M150 40 Q166 50 156 68" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.45} />
      <path d="M140 26 Q152 34 148 46" stroke="#B02338" strokeWidth={5} fill="none" strokeLinecap="round" />
    </>
  ) : variant === 'beach' ? (
    <>
      {/* شعر قصير مبلول + لحية خفيفة */}
      <path d="M70 60 Q68 24 110 22 Q152 24 150 60 Q146 42 128 38 Q110 46 92 38 Q74 42 70 60Z" fill={L.hair} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      <path d="M86 34 Q100 26 116 30" stroke="#5A4530" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M92 104 Q110 118 128 104 Q118 116 110 112 Q102 116 92 104Z" fill={L.hair} opacity={0.35} />
    </>
  ) : variant === 'bahary' ? (
    <>
      {/* طاقية بحّار صوف */}
      <path d="M64 54 Q64 14 110 12 Q156 14 156 54 Q110 45 64 54Z" fill={L.legs} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      <path d="M70 32 Q110 24 150 32" stroke="#3A5B80" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M68 42 Q110 34 152 42" stroke="#3A5B80" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M66 54 Q110 45 154 54" stroke="#31547A" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M68 51 Q110 42 152 51" stroke={INK} strokeWidth={2} fill="none" opacity={0.4} strokeLinecap="round" />
    </>
  ) : (
    <>
      {/* شعر مصفّف */}
      <path d="M70 66 Q66 26 110 22 Q154 26 150 66 Q148 44 132 40 Q120 48 104 42 Q86 44 80 60 Q74 64 70 66Z" fill={L.hair} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M104 24 Q118 30 124 42" stroke="#3A3244" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M84 30 Q100 20 118 24" stroke="#3A3244" strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  );

  return (
    <div className={`inline-block ${className}`} style={{ width: size, height: size * (312 / 266), animation: 'dallal-enter .7s cubic-bezier(.2,1,.4,1) both' }}>
      <svg viewBox="-46 -30 266 312" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <ellipse cx={110} cy={272} rx={70} ry={8} fill="#000" opacity={0.24} />

        <g style={{ transformOrigin: '110px 270px', animation: 'dallal-bob 1.6s ease-in-out infinite' }}>
          {/* رجلان + حذاء */}
          <path d="M76 196 L74 254 L104 254 L106 196Z" fill={L.legs} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M114 196 L114 254 L144 254 L146 196Z" fill={L.legs} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={87} cy={260} rx={23} ry={9} fill={L.shoe} stroke={INK} strokeWidth={3} />
          <ellipse cx={133} cy={260} rx={23} ry={9} fill={L.shoe} stroke={INK} strokeWidth={3} />
          <ellipse cx={81} cy={257} rx={8} ry={3} fill="#fff" opacity={0.25} />

          {outfit}

          {/* رقبة */}
          <path d="M93 104 L127 104 L125 126 L95 126Z" fill={skinD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />

          {/* ذراع المايك (يمين المشاهد) */}
          <path d="M154 136 Q196 148 196 184" stroke={L.sleeve} strokeWidth={25} strokeLinecap="round" fill="none" />
          <path d="M154 136 Q196 148 196 184" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={variant === 'saeedi' ? 0.5 : 0.3} />
          <rect x={186} y={182} width={20} height={7} rx={3} fill={L.bodyD} stroke={INK} strokeWidth={2} />
          <rect x={189} y={146} width={15} height={42} rx={7} fill="#2B2F3D" stroke={INK} strokeWidth={2.8} />
          <circle cx={196.5} cy={140} r={12} fill="#4C5468" stroke={INK} strokeWidth={3} />
          <path d="M188 135 h17 M188 140 h17 M188 145 h17" stroke="#9AA2B6" strokeWidth={1.8} />
          <ellipse cx={196} cy={186} rx={13.5} ry={11} fill={skin} stroke={INK} strokeWidth={3} />
          <path d="M188 182 Q196 180 203 185" stroke={INK} strokeWidth={1.8} fill="none" opacity={0.3} strokeLinecap="round" />

          {/* ذراع المطرقة (يسار المشاهد) */}
          <path d="M62 134 Q30 138 32 100" stroke={L.sleeve} strokeWidth={25} strokeLinecap="round" fill="none" />
          <path d="M62 134 Q30 138 32 100" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={variant === 'saeedi' ? 0.5 : 0.3} />
          <path d="M32 104 L34 76" stroke={skin} strokeWidth={18} strokeLinecap="round" fill="none" />
          <g style={{ transformOrigin: '34px 64px', transformBox: 'view-box', animation: `${bang ? 'gavel-bang .5s' : 'gavel-swing 1.4s'} ease-in-out infinite` } as CSSProperties}>
            <rect x={30.5} y={2} width={7} height={62} rx={3} fill="#9A6A32" stroke={INK} strokeWidth={2.5} />
            <rect x={4} y={-16} width={60} height={27} rx={8} fill={variant === 'suit' ? gold : '#B87A3C'} stroke={INK} strokeWidth={3} />
            <rect x={10} y={-16} width={9} height={27} fill={variant === 'suit' ? '#C79A1C' : '#8A5527'} stroke={INK} strokeWidth={2} />
            <rect x={49} y={-16} width={9} height={27} fill={variant === 'suit' ? '#C79A1C' : '#8A5527'} stroke={INK} strokeWidth={2} />
            <circle cx={34} cy={66} r={13} fill={skin} stroke={INK} strokeWidth={3} />
          </g>

          {/* الوش */}
          {variant !== 'bahary' && (
            <>
              <circle cx={70} cy={78} r={8.5} fill={skin} stroke={INK} strokeWidth={3} />
              <circle cx={150} cy={78} r={8.5} fill={skin} stroke={INK} strokeWidth={3} />
            </>
          )}
          <ellipse cx={110} cy={76} rx={variant === 'bahary' ? 37 : 40} ry={variant === 'bahary' ? 43 : 44} fill={skin} stroke={INK} strokeWidth={3.5} />

          <ellipse cx={86} cy={90} rx={9} ry={5} fill="#FF7A6B" opacity={0.22} />
          <ellipse cx={134} cy={90} rx={9} ry={5} fill="#FF7A6B" opacity={0.22} />

          {/* حواجب */}
          <path d="M78 58 Q88 51 98 58" stroke={L.hair} strokeWidth={5.2} fill="none" strokeLinecap="round" />
          <path d="M122 58 Q132 51 142 58" stroke={L.hair} strokeWidth={5.2} fill="none" strokeLinecap="round" />

          {/* عينان مفتوحتان */}
          <ellipse cx={88} cy={72} rx={8.4} ry={9.4} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={89.5} cy={73} r={4.2} fill={INK} />
          <circle cx={91} cy={70.4} r={1.5} fill="#fff" />
          <ellipse cx={132} cy={72} rx={8.4} ry={9.4} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={133.5} cy={73} r={4.2} fill={INK} />
          <circle cx={135} cy={70.4} r={1.5} fill="#fff" />

          {/* أنف */}
          <path d="M110 78 Q116 86 110 90" stroke={skinD} strokeWidth={4} fill="none" strokeLinecap="round" />

          {/* شنب للصعيدي */}
          {variant === 'saeedi' && (
            <path d="M84 94 Q96 88 110 94 Q124 88 136 94 Q124 102 110 98 Q96 102 84 94Z" fill={L.hair} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          )}

          {/* ابتسامة */}
          <g style={{ transformOrigin: '110px 100px', transformBox: 'view-box', animation: 'talk .38s ease-in-out infinite' } as CSSProperties}>
            <path d="M94 100 Q110 116 126 100 Q110 106 94 100Z" fill="#8A1B2A" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M98 101 Q110 108 122 101 L120 105 Q110 110 100 105Z" fill="#fff" />
          </g>

          {head}
        </g>
      </svg>
    </div>
  );
}

/* ---------------- 3D cast (صور الشخصيات ثلاثية الأبعاد) ---------------- */
const CHAR3D: Record<CharId, string> = {
  nabawia: 'images/chars/nabawia.webp',
  sayed: 'images/chars/sayed.webp',
  fouad: 'images/chars/fouad.webp',
  nadia: 'images/chars/nadia.webp',
  omar: 'images/chars/omar.webp',
  sherine: 'images/chars/sherine.webp',
  hamada: 'images/chars/hamada.webp',
  tarek: 'images/chars/tarek.webp',
  gaber: 'images/chars/gaber.webp',
  omali: 'images/chars/omali.webp',
  hala: 'images/chars/hala.webp',
  hesham: 'images/chars/hesham.webp',
  tamer: 'images/chars/tamer.webp',
  nour: 'images/chars/nour.webp',
  abdo: 'images/chars/abdo.webp',
  suaad: 'images/chars/suaad.webp',

  youssef: 'images/chars/youssef.webp',
  layla: 'images/chars/layla.webp',
  karim: 'images/chars/karim.webp',
  mona: 'images/chars/mona.webp',
};
/** تعبيرات الوش 3D لكل شخصية، win ترث cheer و lose ترث sad، والافتراضي صورة idle */
const CHAR3D_MOOD: Partial<Record<CharId, Partial<Record<Mood, string>>>> = {
  youssef: { cheer: 'images/chars/youssef_cheer.webp', sad: 'images/chars/youssef_sad.webp', wow: 'images/chars/youssef_wow.webp' },
  layla: { cheer: 'images/chars/layla_cheer.webp', sad: 'images/chars/layla_sad.webp', wow: 'images/chars/layla_wow.webp' },
  karim: { cheer: 'images/chars/karim_cheer.webp', sad: 'images/chars/karim_sad.webp', wow: 'images/chars/karim_wow.webp' },
  mona: { cheer: 'images/chars/mona_cheer.webp', sad: 'images/chars/mona_sad.webp', wow: 'images/chars/mona_wow.webp' },
};
/* التعابير المتولدة الحالية رفضها المستخدم (هوية الشخصية اتغيرت)، مقفولة لحد إعادة التوليد بقفل هوية صارم */
const MOODS_LIVE = false;
const char3dSrc = (id: CharId, mood: Mood): string => {
  const m = mood === 'win' ? 'cheer' : mood === 'lose' ? 'sad' : mood;
  return MOODS_LIVE ? (CHAR3D_MOOD[id]?.[m] ?? CHAR3D[id]) : CHAR3D[id];
};
const DALLAL3D: Record<DallalVariant, string> = {
  saeedi: 'images/chars/dallal_saeedi.webp',
  beach: 'images/chars/dallal_beach.webp',
  suit: 'images/chars/dallal_suit.webp',
  bahary: 'images/chars/dallal_bahary.webp',
};
const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;
/** مسار صورة الشخصية (نفس المصدر اللي بيستخدمه كل رسم) */
export const charPortraitSrc = (id: CharId, mood: Mood = 'idle') => char3dSrc(id, mood);

/** تعبيرات v2 لكل الـ20 شخصية: وش + زاوية الراس + الكتفين والإيدين، 512×640 شفافة */
export type ExpKey = 'neutral' | 'cheer' | 'wow' | 'sad' | 'win' | 'lose';
export const CHAR_EXP: Record<string, Partial<Record<ExpKey, string>>> = {
  youssef: { neutral: 'images/chars/youssef_neutral_exp.webp', cheer: 'images/chars/youssef_cheer_exp.webp', wow: 'images/chars/youssef_wow_exp.webp', sad: 'images/chars/youssef_sad_exp.webp', win: 'images/chars/youssef_win_exp.webp', lose: 'images/chars/youssef_lose_exp.webp' },
  layla: { neutral: 'images/chars/layla_neutral_exp.webp', cheer: 'images/chars/layla_cheer_exp.webp', wow: 'images/chars/layla_wow_exp.webp', sad: 'images/chars/layla_sad_exp.webp', win: 'images/chars/layla_win_exp.webp', lose: 'images/chars/layla_lose_exp.webp' },
  karim: { neutral: 'images/chars/karim_neutral_exp.webp', cheer: 'images/chars/karim_cheer_exp.webp', wow: 'images/chars/karim_wow_exp.webp', sad: 'images/chars/karim_sad_exp.webp', win: 'images/chars/karim_win_exp.webp', lose: 'images/chars/karim_lose_exp.webp' },
  mona: { neutral: 'images/chars/mona_neutral_exp.webp', cheer: 'images/chars/mona_cheer_exp.webp', wow: 'images/chars/mona_wow_exp.webp', sad: 'images/chars/mona_sad_exp.webp', win: 'images/chars/mona_win_exp.webp', lose: 'images/chars/mona_lose_exp.webp' },
  nabawia: { neutral: 'images/chars/nabawia_neutral_exp.webp', cheer: 'images/chars/nabawia_cheer_exp.webp', wow: 'images/chars/nabawia_wow_exp.webp', sad: 'images/chars/nabawia_sad_exp.webp', win: 'images/chars/nabawia_win_exp.webp', lose: 'images/chars/nabawia_lose_exp.webp' },
  sayed: { neutral: 'images/chars/sayed_neutral_exp.webp', cheer: 'images/chars/sayed_cheer_exp.webp', wow: 'images/chars/sayed_wow_exp.webp', sad: 'images/chars/sayed_sad_exp.webp', win: 'images/chars/sayed_win_exp.webp', lose: 'images/chars/sayed_lose_exp.webp' },
  fouad: { neutral: 'images/chars/fouad_neutral_exp.webp', cheer: 'images/chars/fouad_cheer_exp.webp', wow: 'images/chars/fouad_wow_exp.webp', sad: 'images/chars/fouad_sad_exp.webp', win: 'images/chars/fouad_win_exp.webp', lose: 'images/chars/fouad_lose_exp.webp' },
  nadia: { neutral: 'images/chars/nadia_neutral_exp.webp', cheer: 'images/chars/nadia_cheer_exp.webp', wow: 'images/chars/nadia_wow_exp.webp', sad: 'images/chars/nadia_sad_exp.webp', win: 'images/chars/nadia_win_exp.webp', lose: 'images/chars/nadia_lose_exp.webp' },
  omar: { neutral: 'images/chars/omar_neutral_exp.webp', cheer: 'images/chars/omar_cheer_exp.webp', wow: 'images/chars/omar_wow_exp.webp', sad: 'images/chars/omar_sad_exp.webp', win: 'images/chars/omar_win_exp.webp', lose: 'images/chars/omar_lose_exp.webp' },
  sherine: { neutral: 'images/chars/sherine_neutral_exp.webp', cheer: 'images/chars/sherine_cheer_exp.webp', wow: 'images/chars/sherine_wow_exp.webp', sad: 'images/chars/sherine_sad_exp.webp', win: 'images/chars/sherine_win_exp.webp', lose: 'images/chars/sherine_lose_exp.webp' },
  hamada: { neutral: 'images/chars/hamada_neutral_exp.webp', cheer: 'images/chars/hamada_cheer_exp.webp', wow: 'images/chars/hamada_wow_exp.webp', sad: 'images/chars/hamada_sad_exp.webp', win: 'images/chars/hamada_win_exp.webp', lose: 'images/chars/hamada_lose_exp.webp' },
  tarek: { neutral: 'images/chars/tarek_neutral_exp.webp', cheer: 'images/chars/tarek_cheer_exp.webp', wow: 'images/chars/tarek_wow_exp.webp', sad: 'images/chars/tarek_sad_exp.webp', win: 'images/chars/tarek_win_exp.webp', lose: 'images/chars/tarek_lose_exp.webp' },
  gaber: { neutral: 'images/chars/gaber_neutral_exp.webp', cheer: 'images/chars/gaber_cheer_exp.webp', wow: 'images/chars/gaber_wow_exp.webp', sad: 'images/chars/gaber_sad_exp.webp', win: 'images/chars/gaber_win_exp.webp', lose: 'images/chars/gaber_lose_exp.webp' },
  omali: { neutral: 'images/chars/omali_neutral_exp.webp', cheer: 'images/chars/omali_cheer_exp.webp', wow: 'images/chars/omali_wow_exp.webp', sad: 'images/chars/omali_sad_exp.webp', win: 'images/chars/omali_win_exp.webp', lose: 'images/chars/omali_lose_exp.webp' },
  hala: { neutral: 'images/chars/hala_neutral_exp.webp', cheer: 'images/chars/hala_cheer_exp.webp', wow: 'images/chars/hala_wow_exp.webp', sad: 'images/chars/hala_sad_exp.webp', win: 'images/chars/hala_win_exp.webp', lose: 'images/chars/hala_lose_exp.webp' },
  hesham: { neutral: 'images/chars/hesham_neutral_exp.webp', cheer: 'images/chars/hesham_cheer_exp.webp', wow: 'images/chars/hesham_wow_exp.webp', sad: 'images/chars/hesham_sad_exp.webp', win: 'images/chars/hesham_win_exp.webp', lose: 'images/chars/hesham_lose_exp.webp' },
  tamer: { neutral: 'images/chars/tamer_neutral_exp.webp', cheer: 'images/chars/tamer_cheer_exp.webp', wow: 'images/chars/tamer_wow_exp.webp', sad: 'images/chars/tamer_sad_exp.webp', win: 'images/chars/tamer_win_exp.webp', lose: 'images/chars/tamer_lose_exp.webp' },
  nour: { neutral: 'images/chars/nour_neutral_exp.webp', cheer: 'images/chars/nour_cheer_exp.webp', wow: 'images/chars/nour_wow_exp.webp', sad: 'images/chars/nour_sad_exp.webp', win: 'images/chars/nour_win_exp.webp', lose: 'images/chars/nour_lose_exp.webp' },
  abdo: { neutral: 'images/chars/abdo_neutral_exp.webp', cheer: 'images/chars/abdo_cheer_exp.webp', wow: 'images/chars/abdo_wow_exp.webp', sad: 'images/chars/abdo_sad_exp.webp', win: 'images/chars/abdo_win_exp.webp', lose: 'images/chars/abdo_lose_exp.webp' },
  suaad: { neutral: 'images/chars/suaad_neutral_exp.webp', cheer: 'images/chars/suaad_cheer_exp.webp', wow: 'images/chars/suaad_wow_exp.webp', sad: 'images/chars/suaad_sad_exp.webp', win: 'images/chars/suaad_win_exp.webp', lose: 'images/chars/suaad_lose_exp.webp' },
};
/** مسار صورة التعبير الجديدة (نفس الشخصية بهيئة مختلفة) */
export const charExpSrc = (id: string, exp: ExpKey = 'neutral') => asset(CHAR_EXP[id]?.[exp] ?? CHAR_EXP[id]?.neutral ?? '');

/** نفس واجهة CharacterClassic لكن بيرسم البورتريه 3D، كل الاستخدامات (أفاتار، منيو، مزاد) تترقى تلقائيًا */
export function Character({
  id, mood = 'idle', size = 96, crop = 'bust', className = '', still = false,
}: { id: CharId; mood?: Mood; size?: number; crop?: 'bust' | 'face'; className?: string; still?: boolean }) {
  const def = charOf(id);
  const h = crop === 'face' ? size : size * (140 / 120);
  return (
    <div
      className={`char-wrap inline-block shrink-0 ${still ? '' : moodClass[mood]} ${className}`}
      style={{ width: size, height: h, overflow: crop === 'face' ? 'hidden' : 'visible' }}
      aria-label={def.name}
    >
      {/* الحركة على الحاوية (char-wrap)، البورتريه جوه بيسيبها للحاوية عشان متتكررش */}
      <Portrait id={id} size={size} mood={mood} still crop={crop} />
    </div>
  );
}

/** الدلال 3D بأربع هيئات (صعيدي · ساحل · بدلة · بحري)، نفس واجهة DallalClassic */
export function Dallal({ bang = false, size = 220, className = '', variant = 'saeedi' }: {
  bang?: boolean; size?: number; className?: string; variant?: DallalVariant;
}) {
  return (
    <div className={`inline-block ${className}`} style={{ width: size, height: size * (312 / 266), animation: 'dallal-enter .7s cubic-bezier(.2,1,.4,1) both' }}>
      <img
        src={asset(DALLAL3D[variant])}
        alt="الدلال"
        draggable={false}
        style={{ width: '100%', height: '100%', objectFit: 'contain', transformOrigin: '50% 92%', animation: bang ? 'dallal-bang .5s ease-in-out infinite' : 'dallal-bob 1.6s ease-in-out infinite' }}
      />
    </div>
  );
}
