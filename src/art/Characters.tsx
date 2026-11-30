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
export function Dallal({ bang = false, size = 220, className = '' }: { bang?: boolean; size?: number; className?: string }) {
  const skin = '#F4A26B';
  const skinD = '#E38A53';
  return (
    <div className={`inline-block ${className}`} style={{ width: size, height: size * (300 / 220), animation: 'dallal-enter .7s cubic-bezier(.2,1,.4,1) both' }}>
      <svg viewBox="0 -20 220 300" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <defs>
          <clipPath id="dl-torso">
            <path d="M52 132 Q110 104 168 132 Q182 180 168 218 Q110 238 52 218 Q38 180 52 132Z" />
          </clipPath>
        </defs>
        <ellipse cx={110} cy={272} rx={70} ry={8} fill="#000" opacity={0.25} />
        <g style={{ transformOrigin: '110px 270px', animation: 'dallal-bob 1.6s ease-in-out infinite' }}>
          {/* legs */}
          <path d="M72 205 L74 266 L108 266 L108 205Z" fill="#3A3FA6" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M112 205 L112 266 L146 266 L148 205Z" fill="#3A3FA6" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={88} cy={268} rx={22} ry={8} fill="#5b3216" stroke={INK} strokeWidth={3} />
          <ellipse cx={132} cy={268} rx={22} ry={8} fill="#5b3216" stroke={INK} strokeWidth={3} />
          {/* torso */}
          <path d="M52 132 Q110 104 168 132 Q182 180 168 218 Q110 238 52 218 Q38 180 52 132Z" fill="#FFF1CC" />
          <g clipPath="url(#dl-torso)">
            <ellipse cx={72} cy={150} rx={14} ry={7} fill="#2AA6B7" transform="rotate(-30 72 150)" />
            <ellipse cx={130} cy={146} rx={16} ry={7} fill="#F6B93B" transform="rotate(25 130 146)" />
            <ellipse cx={92} cy={178} rx={15} ry={7} fill="#2D5BD7" transform="rotate(35 92 178)" />
            <ellipse cx={150} cy={176} rx={15} ry={7} fill="#2AA6B7" transform="rotate(-20 150 176)" />
            <ellipse cx={64} cy={204} rx={14} ry={7} fill="#F6B93B" transform="rotate(20 64 204)" />
            <ellipse cx={116} cy={206} rx={16} ry={7} fill="#E8553E" transform="rotate(-25 116 206)" />
            <ellipse cx={162} cy={206} rx={12} ry={6} fill="#2D5BD7" transform="rotate(30 162 206)" />
            <ellipse cx={112} cy={168} rx={11} ry={5} fill="#F6B93B" transform="rotate(-40 112 168)" />
          </g>
          <path d="M52 132 Q110 104 168 132 Q182 180 168 218 Q110 238 52 218 Q38 180 52 132Z" fill="none" stroke={INK} strokeWidth={3.5} />
          <rect x={52} y={210} width={116} height={11} rx={4} fill="#6B3E1F" stroke={INK} strokeWidth={2.5} />
          <rect x={101} y={208} width={18} height={15} rx={3} fill="#F0C03A" stroke={INK} strokeWidth={2.5} />
          {/* neck + collar */}
          <path d="M90 108 L130 108 L128 132 L92 132Z" fill={skinD} stroke={INK} strokeWidth={3} />
          <path d="M86 122 L110 156 L96 116Z" fill="#FFFBE8" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M134 122 L110 156 L124 116Z" fill="#FFFBE8" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {/* pointing arm (viewer right) */}
          <path d="M162 142 Q188 150 186 176" stroke="#FFF1CC" strokeWidth={28} strokeLinecap="round" fill="none" />
          <path d="M162 142 Q188 150 186 176" stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0} />
          <path d="M186 172 Q184 196 168 204" stroke={skin} strokeWidth={22} strokeLinecap="round" fill="none" />
          <rect x={174} y={176} width={22} height={9} rx={3} fill="#F0C03A" stroke={INK} strokeWidth={2.5} transform="rotate(20 185 180)" />
          <circle cx={166} cy={206} r={14} fill={skin} stroke={INK} strokeWidth={3} />
          <rect x={132} y={196} width={36} height={11} rx={5.5} fill={skin} stroke={INK} strokeWidth={3} />
          {/* head */}
          <circle cx={66} cy={84} r={9} fill={skin} stroke={INK} strokeWidth={3} />
          <circle cx={154} cy={84} r={9} fill={skin} stroke={INK} strokeWidth={3} />
          <ellipse cx={110} cy={78} rx={44} ry={48} fill={skin} stroke={INK} strokeWidth={3.5} />
          <ellipse cx={80} cy={96} rx={10} ry={6} fill="#FF7A6B" opacity={0.4} />
          <ellipse cx={140} cy={96} rx={10} ry={6} fill="#FF7A6B" opacity={0.4} />
          <path d="M66 74 Q60 26 110 26 Q160 26 154 74 Q150 50 130 46 Q110 56 90 46 Q70 50 66 74Z" fill="#2B1E33" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M84 36 Q100 14 128 24 Q116 26 112 34Z" fill="#2B1E33" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M80 62 Q92 52 104 60" stroke="#2B1E33" strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d="M118 56 Q130 46 142 56" stroke="#2B1E33" strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d="M80 73 Q91 83 102 73" stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          <ellipse cx={130} cy={71} rx={9} ry={10} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={132} cy={72} r={4.6} fill={INK} />
          <circle cx={134} cy={69.5} r={1.7} fill="#fff" />
          <ellipse cx={110} cy={88} rx={12} ry={9.5} fill={skinD} stroke={INK} strokeWidth={2.5} />
          <g style={{ transformOrigin: '110px 106px', transformBox: 'view-box', animation: 'talk .38s ease-in-out infinite' } as CSSProperties}>
            <path d="M82 104 Q110 146 138 104 Q110 112 82 104Z" fill="#7A1020" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <ellipse cx={110} cy={128} rx={13} ry={8} fill="#FF7A8A" />
            <path d="M88 105 Q110 114 132 105 L130 113 Q110 120 90 113Z" fill="#fff" stroke={INK} strokeWidth={1.8} />
          </g>
          <path d="M68 98 Q86 82 110 94 Q134 82 152 98 Q142 112 110 101 Q78 112 68 98Z" fill="#2B1E33" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {/* gavel arm (viewer left) */}
          <path d="M58 146 Q34 138 36 108" stroke="#FFF1CC" strokeWidth={28} strokeLinecap="round" fill="none" />
          <path d="M36 112 L34 70" stroke={skin} strokeWidth={22} strokeLinecap="round" fill="none" />
          <g style={{ transformOrigin: '34px 62px', transformBox: 'view-box', animation: `${bang ? 'gavel-bang .5s' : 'gavel-swing 1.4s'} ease-in-out infinite` } as CSSProperties}>
            <rect x={30.5} y={4} width={7} height={62} rx={3} fill="#7B4A22" stroke={INK} strokeWidth={2.5} />
            <rect x={6} y={-12} width={58} height={26} rx={7} fill="#8A5527" stroke={INK} strokeWidth={3} />
            <rect x={12} y={-12} width={8} height={26} fill="#E9B227" stroke={INK} strokeWidth={2} />
            <rect x={50} y={-12} width={8} height={26} fill="#E9B227" stroke={INK} strokeWidth={2} />
            <circle cx={34} cy={64} r={14} fill={skin} stroke={INK} strokeWidth={3} />
            <path d="M24 60 Q34 54 44 60 M24 68 Q34 62 44 68" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.55} />
          </g>
        </g>
      </svg>
    </div>
  );
}
