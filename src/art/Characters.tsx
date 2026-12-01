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
 * الدلال «أورس» — راجل المزاد الجديد
 * -------------------------------------------------------------------------
 * بدلة بنفسجي غامق + صدرية ذهبية + طربوش أحمر بشرّابة سوداء + شنب كبير،
 * بيشاور بمطرقة ذهبية بإيده الشمال وبيفتح إيده التانية للجمهور.
 * نفس الواجهة القديمة (size · bang) ونفس حركات dallal-enter/bob/gavel.
 */
export function Dallal({ bang = false, size = 220, className = '' }: { bang?: boolean; size?: number; className?: string }) {
  const skin = '#F3B483';
  const skinD = '#DE9A66';
  const suit = '#4A2E6F';
  const suitD = '#38224F';
  const gold = '#EFB93C';
  const goldD = '#C68F1E';
  const fez = '#B02338';
  const fezD = '#84122A';
  return (
    <div className={`inline-block ${className}`} style={{ width: size, height: size * (300 / 220), animation: 'dallal-enter .7s cubic-bezier(.2,1,.4,1) both' }}>
      <svg viewBox="0 -20 220 300" width="100%" height="100%" style={{ overflow: 'visible' }}>
        <defs>
          <clipPath id="dl-torso2">
            <path d="M52 130 Q110 100 168 130 Q182 172 168 212 Q110 232 52 212 Q38 172 52 130Z" />
          </clipPath>
        </defs>

        {/* ظل أرضي */}
        <ellipse cx={110} cy={272} rx={70} ry={8} fill="#000" opacity={0.24} />

        <g style={{ transformOrigin: '110px 270px', animation: 'dallal-bob 1.6s ease-in-out infinite' }}>
          {/* ===== الرجل ===== */}
          <path d="M74 198 L72 256 L104 256 L106 198Z" fill={suitD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M114 198 L114 256 L146 256 L148 198Z" fill={suitD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M78 200 L76 254" stroke={gold} strokeWidth={2.5} opacity={0.55} />
          <path d="M142 200 L144 254" stroke={gold} strokeWidth={2.5} opacity={0.55} />
          {/* حذاء لامع */}
          <ellipse cx={86} cy={262} rx={23} ry={9} fill="#251A38" stroke={INK} strokeWidth={3} />
          <ellipse cx={134} cy={262} rx={23} ry={9} fill="#251A38" stroke={INK} strokeWidth={3} />
          <ellipse cx={80} cy={259} rx={9} ry={3.4} fill="#fff" opacity={0.3} />
          <ellipse cx={128} cy={259} rx={9} ry={3.4} fill="#fff" opacity={0.3} />

          {/* ===== البدلة ===== */}
          <path d="M52 130 Q110 100 168 130 Q182 172 168 212 Q110 232 52 212 Q38 172 52 130Z" fill={suit} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <g clipPath="url(#dl-torso2)">
            {/* صدرية ذهبية */}
            <path d="M92 132 L128 132 L124 210 L96 210Z" fill={gold} opacity={0.95} />
            <path d="M92 132 L128 132 L124 210 L96 210Z" fill="none" stroke={goldD} strokeWidth={2} />
            {/* خطوط الصدرية */}
            <path d="M96 152 L124 152 M97 172 L123 172 M98 192 L122 192" stroke={goldD} strokeWidth={2} opacity={0.7} />
            {/* أزرار */}
            <circle cx={110} cy={162} r={3.4} fill="#7A4A16" />
            <circle cx={110} cy={182} r={3.4} fill="#7A4A16" />
          </g>
          {/* ياقة القميص */}
          <path d="M92 122 L110 168 L128 122 Q110 132 92 122Z" fill="#FFFBF0" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {/* بيبيون أحمر */}
          <path d="M94 120 Q110 128 94 137Z" fill="#C0273F" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M126 120 Q110 128 126 137Z" fill="#C0273F" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={110} cy={128.5} r={4} fill="#8E1230" stroke={INK} strokeWidth={2} />
          {/* خطوط الصدر (بدلة) */}
          <path d="M92 126 Q74 142 70 172" stroke={suitD} strokeWidth={3} fill="none" opacity={0.85} strokeLinecap="round" />
          <path d="M128 126 Q146 142 150 172" stroke={suitD} strokeWidth={3} fill="none" opacity={0.85} strokeLinecap="round" />
          {/* جيب + منديل */}
          <path d="M136 156 L160 150 L159 164 L137 168 Z" fill={suitD} opacity={0.55} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M140 160 L154 156 L153 163 L141 166 Z" fill="#FFFBF0" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M142 161 L151 158" stroke="#C0273F" strokeWidth={2} />
          {/* دبوس ذهبي على الياقة */}
          <circle cx={134} cy={136} r={3.4} fill={gold} stroke={INK} strokeWidth={1.8} />
          {/* حدود الحزام */}
          <rect x={52} y={206} width={116} height={12} rx={5} fill="#2A1B3C" stroke={INK} strokeWidth={2.6} />
          <rect x={101} y={204} width={18} height={16} rx={4} fill={gold} stroke={INK} strokeWidth={2.6} />

          {/* ===== الرقبة ===== */}
          <path d="M92 104 L128 104 L126 128 L94 128Z" fill={skinD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />

          {/* ===== الذراع اليمين (بيشاور للجمهور، مشاهد يسار) ===== */}
          {/* كُم + ساعد + كف مفتوح للجمهور */}
          <path d="M156 138 Q188 148 190 178" stroke={suit} strokeWidth={26} strokeLinecap="round" fill="none" />
          <path d="M156 138 Q188 148 190 178" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.3} />
          <path d="M190 176 L188 182" stroke={gold} strokeWidth={6} strokeLinecap="round" />
          <path d="M188 182 Q186 194 178 198" stroke={skin} strokeWidth={18} strokeLinecap="round" fill="none" />
          {/* كف مفتوح */}
          <path d="M164 192 Q178 186 185 197 Q191 206 185 214 Q177 222 167 218 Q158 214 158 204 Q158 196 164 192Z" fill={skin} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M172 200 Q178 205 173 212" stroke={INK} strokeWidth={1.7} fill="none" opacity={0.28} strokeLinecap="round" />
          <path d="M165 206 Q171 210 169 216" stroke={INK} strokeWidth={1.6} fill="none" opacity={0.24} strokeLinecap="round" />
          <path d="M165 195 Q156 192 152 199" stroke={skin} strokeWidth={9} strokeLinecap="round" fill="none" />
          <path d="M165 195 Q156 192 152 199" stroke={INK} strokeWidth={2.4} strokeLinecap="round" fill="none" opacity={0.45} />

          {/* ===== الذراع الشمال (مطرقة) ===== */}
          <path d="M60 148 Q28 144 30 100" stroke={suit} strokeWidth={27} strokeLinecap="round" fill="none" />
          <path d="M60 148 Q28 144 30 100" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.3} />
          {/* كُمّ ذهبي عند الرسغ */}
          <path d="M30 102 A6 6 0 1 0 30 114" stroke={gold} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M30 106 L32 78" stroke={skin} strokeWidth={19} strokeLinecap="round" fill="none" />

          <g style={{ transformOrigin: '34px 62px', transformBox: 'view-box', animation: `${bang ? 'gavel-bang .5s' : 'gavel-swing 1.4s'} ease-in-out infinite` } as CSSProperties}>
            <rect x={30.5} y={4} width={7} height={62} rx={3} fill="#8A5527" stroke={INK} strokeWidth={2.5} />
            <rect x={6} y={-12} width={58} height={26} rx={7} fill="#8A5527" stroke={INK} strokeWidth={3} />
            <rect x={12} y={-12} width={8} height={26} fill={gold} stroke={INK} strokeWidth={2} />
            <rect x={50} y={-12} width={8} height={26} fill={gold} stroke={INK} strokeWidth={2} />
            <circle cx={34} cy={64} r={13.5} fill={skin} stroke={INK} strokeWidth={3} />
            <path d="M25 60 Q34 54 43 60 M25 68 Q34 62 43 68" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.5} />
          </g>

          {/* ===== الرأس ===== */}
          <circle cx={68} cy={76} r={9} fill={skin} stroke={INK} strokeWidth={3} />
          <circle cx={152} cy={76} r={9} fill={skin} stroke={INK} strokeWidth={3} />
          <ellipse cx={110} cy={72} rx={42} ry={46} fill={skin} stroke={INK} strokeWidth={3.5} />

          {/* خدود */}
          <ellipse cx={84} cy={88} rx={10} ry={5.6} fill="#FF7A6B" opacity={0.3} />
          <ellipse cx={136} cy={88} rx={10} ry={5.6} fill="#FF7A6B" opacity={0.3} />

          {/* حواجب: واحدة مرفوعة */}
          <path d="M74 58 Q86 50 98 58" stroke="#241A2E" strokeWidth={6.5} fill="none" strokeLinecap="round" />
          <path d="M122 52 Q134 42 146 50" stroke="#241A2E" strokeWidth={6.5} fill="none" strokeLinecap="round" />

          {/* عينان */}
          <path d="M78 68 Q86 74 94 68" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
          <ellipse cx={134} cy={67} rx={9} ry={10} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={136} cy={68} r={4.4} fill={INK} />
          <circle cx={138} cy={65.6} r={1.6} fill="#fff" />

          {/* أنف */}
          <ellipse cx={110} cy={82} rx={10.5} ry={8.5} fill={skinD} stroke={INK} strokeWidth={2.4} />

          {/* شنب كبير */}
          <path d="M74 96 Q92 84 110 94 Q128 84 146 96 Q128 106 110 100 Q92 106 74 96Z" fill="#241A2E" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />

          {/* الفم (متحرك) */}
          <g style={{ transformOrigin: '110px 108px', transformBox: 'view-box', animation: 'talk .38s ease-in-out infinite' } as CSSProperties}>
            <path d="M92 106 Q110 124 128 106 Q110 113 92 106Z" fill="#7A1020" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M96 107 Q110 114 124 107 L122 112 Q110 117 98 112Z" fill="#fff" />
          </g>

          {/* ===== الطربوش ===== */}
          <path d="M74 38 L80 -4 Q110 -13 140 -4 L146 38 Z" fill={fez} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M74 38 L146 38 L144 30 Q110 22 76 30 Z" fill={fezD} opacity={0.55} />
          <rect x={70} y={34} width={80} height={10} rx={5} fill={fezD} stroke={INK} strokeWidth={2.8} />
          {/* شرّابة */}
          <path d="M110 -8 Q120 6 132 16" stroke="#1B1224" strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <ellipse cx={134} cy={20} rx={5.4} ry={7} fill="#1B1224" stroke={INK} strokeWidth={2} />
          <ellipse cx={95} cy={14} rx={9} ry={16} fill="#fff" opacity={0.12} />
        </g>
      </svg>
    </div>
  );
}
