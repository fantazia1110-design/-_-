import type { CSSProperties, ReactNode } from 'react';
import { charOf } from '../game/data';
import type { CharId, Mood } from '../game/data';

const INK = '#2a1a3a';
const SKIN: Record<CharId, { s: string; d: string }> = {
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

export function Character({
  id, mood = 'idle', size = 96, crop = 'bust', className = '', still = false,
}: { id: CharId; mood?: Mood; size?: number; crop?: 'bust' | 'face'; className?: string; still?: boolean }) {
  const def = charOf(id);
  const sk = SKIN[id];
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

/* ---------------- Dallal (auctioneer) ---------------- */
/**
 * الدلال «أورس» — راجل المزاد (توكسيدو + مايك)
 * -------------------------------------------------------------------------
 * توكسيدو كحلي لامع + بيبيون ذهبي + قميص أبيض + شعر مصفّف بفرق جانبي
 * + مطرقة ذهبية مرفوعة + مايك في الإيد التانية. نفس الواجهة والحركات.
 */
export function Dallal({ bang = false, size = 220, className = '' }: { bang?: boolean; size?: number; className?: string }) {
  const skin = '#F7C69B';
  const skinD = '#E0A473';
  const navy = '#1E2A52';
  const navyD = '#141C3A';
  const gold = '#F0C244';
  const goldD = '#C79A1C';
  return (
    <div className={`inline-block ${className}`} style={{ width: size, height: size * (300 / 220), animation: 'dallal-enter .7s cubic-bezier(.2,1,.4,1) both' }}>
      <svg viewBox="0 -20 220 300" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <ellipse cx={110} cy={272} rx={70} ry={8} fill="#000" opacity={0.24} />

        <g style={{ transformOrigin: '110px 270px', animation: 'dallal-bob 1.6s ease-in-out infinite' }}>
          {/* ===== الرجل ===== */}
          <path d="M76 196 L74 254 L104 254 L106 196Z" fill="#2B3A66" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M114 196 L114 254 L144 254 L146 196Z" fill="#2B3A66" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M79 198 L77 252" stroke={gold} strokeWidth={2} opacity={0.5} />
          <path d="M141 198 L143 252" stroke={gold} strokeWidth={2} opacity={0.5} />
          <ellipse cx={87} cy={260} rx={23} ry={9} fill="#10162B" stroke={INK} strokeWidth={3} />
          <ellipse cx={133} cy={260} rx={23} ry={9} fill="#10162B" stroke={INK} strokeWidth={3} />
          <ellipse cx={81} cy={257} rx={8} ry={3} fill="#fff" opacity={0.28} />

          {/* ===== التوكسيدو ===== */}
          <path d="M58 128 Q110 102 162 128 Q174 170 162 208 Q110 226 58 208 Q46 170 58 128Z" fill={navy} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          {/* قميص */}
          <path d="M94 116 L110 180 L126 116 Q110 128 94 116Z" fill="#FFFDF7" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {/* ياقة قميص */}
          <path d="M94 116 L110 132 L98 122Z" fill="#F2EFE6" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M126 116 L110 132 L122 122Z" fill="#F2EFE6" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          {/* ياقات التوكسيدو (شال غامق بحرف ذهبي) */}
          <path d="M96 118 Q80 134 74 168 L90 160 Q90 138 100 124Z" fill={navyD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M124 118 Q140 134 146 168 L130 160 Q130 138 120 124Z" fill={navyD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M74 168 L90 160" stroke={gold} strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.85} />
          <path d="M146 168 L130 160" stroke={gold} strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.85} />
          {/* بيبيون ذهبي فوق الياقات */}
          <path d="M88 132 Q110 122 88 152Z" fill={gold} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M132 132 Q110 122 132 152Z" fill={gold} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={110} cy={137} r={6} fill={goldD} stroke={INK} strokeWidth={2.4} />
          {/* أزرار */}
          <circle cx={110} cy={172} r={3.6} fill={gold} stroke={INK} strokeWidth={1.6} />
          <circle cx={110} cy={192} r={3.6} fill={gold} stroke={INK} strokeWidth={1.6} />
          {/* منديل جيب */}
          <path d="M136 154 L158 148 L157 162 L135 166 Z" fill={navyD} opacity={0.55} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M139 158 L153 154 L152 161 L140 164 Z" fill="#FFFDF7" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          {/* حزام */}
          <rect x={58} y={202} width={104} height={11} rx={5} fill="#0E1428" stroke={INK} strokeWidth={2.6} />
          <rect x={101} y={200} width={18} height={15} rx={4} fill={gold} stroke={INK} strokeWidth={2.6} />

          {/* ===== الرقبة ===== */}
          <path d="M93 104 L127 104 L125 126 L95 126Z" fill={skinD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />

          {/* ===== ذراع المايك (مشاهد يمين) ===== */}
          <path d="M154 136 Q198 146 198 184" stroke={navy} strokeWidth={25} strokeLinecap="round" fill="none" />
          <path d="M154 136 Q198 146 198 184" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.3} />
          <path d="M198 180 L198 186" stroke={gold} strokeWidth={5.5} strokeLinecap="round" />
          {/* المايك */}
          <g>
            <rect x={189} y={146} width={15} height={42} rx={7} fill="#2B2F3D" stroke={INK} strokeWidth={2.8} />
            <circle cx={196.5} cy={140} r={12} fill="#4C5468" stroke={INK} strokeWidth={3} />
            <path d="M188 135 h17 M188 140 h17 M188 145 h17" stroke="#9AA2B6" strokeWidth={1.8} />
          </g>
          {/* اليد ماسكة المايك */}
          <ellipse cx={196} cy={186} rx={13.5} ry={11} fill={skin} stroke={INK} strokeWidth={3} />
          <path d="M188 182 Q196 180 203 185" stroke={INK} strokeWidth={1.8} fill="none" opacity={0.32} strokeLinecap="round" />
          <path d="M188 190 Q196 188 203 192" stroke={INK} strokeWidth={1.8} fill="none" opacity={0.26} strokeLinecap="round" />
          <ellipse cx={202} cy={176} rx={5} ry={7} fill={skin} stroke={INK} strokeWidth={2.4} transform="rotate(20 202 176)" />

          {/* ===== ذراع المطرقة (مشاهد يسار) ===== */}
          <path d="M62 134 Q30 138 32 100" stroke={navy} strokeWidth={25} strokeLinecap="round" fill="none" />
          <path d="M62 134 Q30 138 32 100" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.3} />
          <path d="M32 102 A5.5 5.5 0 1 0 32 113" stroke={gold} strokeWidth={5.5} fill="none" strokeLinecap="round" />
          <path d="M32 104 L34 76" stroke={skin} strokeWidth={18} strokeLinecap="round" fill="none" />

          <g style={{ transformOrigin: '34px 64px', transformBox: 'view-box', animation: `${bang ? 'gavel-bang .5s' : 'gavel-swing 1.4s'} ease-in-out infinite` } as CSSProperties}>
            <rect x={30.5} y={2} width={7} height={62} rx={3} fill="#9A6A32" stroke={INK} strokeWidth={2.5} />
            <rect x={4} y={-16} width={60} height={27} rx={8} fill={gold} stroke={INK} strokeWidth={3} />
            <rect x={10} y={-16} width={9} height={27} fill={goldD} stroke={INK} strokeWidth={2} />
            <rect x={49} y={-16} width={9} height={27} fill={goldD} stroke={INK} strokeWidth={2} />
            <circle cx={34} cy={66} r={13} fill={skin} stroke={INK} strokeWidth={3} />
            <path d="M25 62 Q34 56 43 62 M25 70 Q34 64 43 70" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.45} />
          </g>

          {/* ===== الرأس ===== */}
          <circle cx={70} cy={78} r={8.5} fill={skin} stroke={INK} strokeWidth={3} />
          <circle cx={150} cy={78} r={8.5} fill={skin} stroke={INK} strokeWidth={3} />
          <ellipse cx={110} cy={74} rx={40} ry={44} fill={skin} stroke={INK} strokeWidth={3.5} />

          <ellipse cx={86} cy={90} rx={9} ry={5} fill="#FF7A6B" opacity={0.26} />
          <ellipse cx={134} cy={90} rx={9} ry={5} fill="#FF7A6B" opacity={0.26} />

          {/* حواجب */}
          <path d="M78 60 Q88 54 98 60" stroke="#1A1420" strokeWidth={5.5} fill="none" strokeLinecap="round" />
          <path d="M122 56 Q132 48 144 55" stroke="#1A1420" strokeWidth={5.5} fill="none" strokeLinecap="round" />

          {/* عينان (غمزة + عين مفتوحة) */}
          <path d="M82 72 Q89 78 96 72" stroke={INK} strokeWidth={3.8} fill="none" strokeLinecap="round" />
          <ellipse cx={134} cy={71} rx={8.5} ry={9.5} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={136} cy={72} r={4.2} fill={INK} />
          <circle cx={138} cy={69.6} r={1.5} fill="#fff" />

          {/* أنف */}
          <path d="M110 78 Q116 86 110 90" stroke={skinD} strokeWidth={4} fill="none" strokeLinecap="round" />

          {/* ابتسامة */}
          <g style={{ transformOrigin: '110px 100px', transformBox: 'view-box', animation: 'talk .38s ease-in-out infinite' } as CSSProperties}>
            <path d="M94 100 Q110 114 126 100 Q110 106 94 100Z" fill="#7A1020" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M98 101 Q110 107 122 101 L120 105 Q110 109 100 105Z" fill="#fff" />
          </g>

          {/* لحية صغيرة */}
          <path d="M100 112 Q110 124 120 112 Q110 118 100 112Z" fill="#1A1420" />
          <path d="M104 112 Q110 120 116 112" stroke="#1A1420" strokeWidth={3} fill="none" strokeLinecap="round" />

          {/* شعر مصفّف بفرق */}
          <path d="M70 66 Q66 26 110 22 Q154 26 150 66 Q148 44 132 40 Q120 48 104 42 Q86 44 80 60 Q74 64 70 66Z" fill="#1A1420" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M104 24 Q118 30 124 42" stroke="#3A3244" strokeWidth={3} fill="none" strokeLinecap="round" />
          <path d="M84 30 Q100 20 118 24" stroke="#3A3244" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}
