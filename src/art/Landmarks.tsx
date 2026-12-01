import type { ReactNode } from 'react';
import { PrisonerFigure, PrisonerHands } from './Characters';

const INK = '#2a1a3a';
type Pal = { a: string; b: string; c: string; d: string };
const PALS: Record<string, Pal> = {
  sky: { a: '#9BD3FF', b: '#4F9BE8', c: '#2D5BD7', d: '#EAF6FF' },
  rose: { a: '#FFD2C2', b: '#F28B82', c: '#C8483F', d: '#FFF3EA' },
  mint: { a: '#BDF2D2', b: '#4CC98A', c: '#1E8F5E', d: '#F0FFF6' },
  coral: { a: '#FFC9A8', b: '#FF8A5B', c: '#D9482B', d: '#FFF1E4' },
  violet: { a: '#D7C7FF', b: '#8E6BF2', c: '#5A33C9', d: '#F4EEFF' },
  teal: { a: '#A9EDE4', b: '#27B8A8', c: '#0F7F78', d: '#EBFFFC' },
  orange: { a: '#FFD79A', b: '#FF9F2E', c: '#C76A08', d: '#FFF4DC' },
  pink: { a: '#FFC4E1', b: '#F46AA9', c: '#B83278', d: '#FFF0F8' },
  sand: { a: '#F5DCA0', b: '#DDAE5F', c: '#A9722B', d: '#FFF6DB' },
  gold: { a: '#FFE08A', b: '#F2B90F', c: '#B58300', d: '#FFF8D6' },
  green: { a: '#C5F0A8', b: '#5BC25B', c: '#2A8A3E', d: '#F2FFE8' },
  terra: { a: '#F8C9A2', b: '#E2794A', c: '#A63D1E', d: '#FFF0E2' },
  brown: { a: '#E9CFA6', b: '#B98550', c: '#7A4B22', d: '#FFF4E0' },
  red: { a: '#FFB8BE', b: '#EF4B5B', c: '#A81D31', d: '#FFEFF0' },
};

/* ---------- little helpers ---------- */
const Palm = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 Q4 -13 -1 -26" stroke="#8a5a2b" strokeWidth={3.6} fill="none" strokeLinecap="round" />
    <g transform="translate(-1 -26)">
      {[-75, -38, 0, 38, 75].map((r) => (
        <ellipse key={r} cx={0} cy={-7} rx={3.2} ry={10.5} fill={r % 2 ? '#2fa84f' : '#3cc062'} stroke="#1e7a37" strokeWidth={0.6} transform={`rotate(${r})`} />
      ))}
      <circle r={2.2} fill="#7b4a22" />
    </g>
  </g>
);
const Tree = ({ x, y, s = 1, c = '#3fb950' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-1.8} y={-8} width={3.6} height={9} rx={1.5} fill="#7b4a22" />
    <circle cx={0} cy={-14} r={9} fill={c} stroke="#1e7a37" strokeWidth={0.8} />
    <circle cx={-3} cy={-17} r={4} fill="#fff" opacity={0.18} />
  </g>
);
function Windows({ x, y, w, h, cols, rows, c = '#BFE7FF', lit = '#FFE27A' }: { x: number; y: number; w: number; h: number; cols: number; rows: number; c?: string; lit?: string }) {
  const out: ReactNode[] = [];
  const gw = w / cols; const gh = h / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      out.push(<rect key={`${i}-${j}`} x={x + i * gw + gw * 0.2} y={y + j * gh + gh * 0.2} width={gw * 0.6} height={gh * 0.55} rx={0.8} fill={(i * 3 + j * 5) % 7 === 0 ? lit : c} />);
  return <g>{out}</g>;
}

export function Island({ children, water = '#5CC8F2', grass = '#62CF58', grass2 = '#92E37A', soil = '#9A6334' }: { children?: ReactNode; water?: string; grass?: string; grass2?: string; soil?: string }) {
  return (
    <g>
      <ellipse cx={60} cy={99} rx={55} ry={15} fill={water} opacity={0.5} />
      <ellipse cx={60} cy={101} rx={46} ry={10} fill={water} opacity={0.55} />
      <path d="M17 84 Q17 103 60 108 Q103 103 103 84Z" fill={soil} stroke="#5d3a1a" strokeWidth={1.5} />
      <path d="M26 92 Q60 100 94 92" stroke="#7a4a22" strokeWidth={1.5} fill="none" opacity={0.6} />
      <ellipse cx={60} cy={84} rx={43} ry={13} fill={grass} stroke="#2f7a2a" strokeWidth={1.6} />
      <ellipse cx={60} cy={82} rx={34} ry={9} fill={grass2} opacity={0.75} />
      {children}
    </g>
  );
}

/* ---------- landmarks (drawn in a 120x120 box, ground at y≈84) ---------- */
function Tower({ p }: { p: Pal }) {
  return (
    <g>
      <path d="M52 86 L57 42 L63 42 L68 86Z" fill="#E8C792" stroke="#7a5428" strokeWidth={1.4} strokeLinejoin="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${53 + i * 0.2} ${82 - i * 8} L${66 + 0} ${74 - i * 8} M${67 - i * 0.2} ${82 - i * 8} L${54} ${74 - i * 8}`} stroke="#9c6f34" strokeWidth={1} />
      ))}
      <path d="M46 38 L50 26 L70 26 L74 38Z" fill={p.b} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <ellipse cx={60} cy={38} rx={14} ry={4.5} fill="#F4D9A8" stroke="#7a5428" strokeWidth={1.4} />
      <rect x={52} y={19} width={16} height={8} rx={2} fill="#E8C792" stroke="#7a5428" strokeWidth={1.2} />
      <path d="M60 19 L60 4" stroke="#7a5428" strokeWidth={2} strokeLinecap="round" />
      <circle cx={60} cy={4} r={2} fill="#ff5a5a" />
      <Palm x={28} y={86} s={0.9} />
      <Palm x={94} y={86} s={0.75} />
    </g>
  );
}
function Pyramids({ p }: { p: Pal }) {
  const tri = (x: number, y: number, w: number, h: number, k: string) => (
    <g key={k}>
      <path d={`M${x} ${y} L${x + w / 2} ${y - h} L${x + w} ${y}Z`} fill={p.a} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <path d={`M${x + w / 2} ${y - h} L${x + w} ${y} L${x + w * 0.55} ${y}Z`} fill={p.b} />
      {[0.3, 0.55, 0.78].map((f) => <path key={f} d={`M${x + (w / 2) * f} ${y - h * f} L${x + w - (w / 2) * f} ${y - h * f}`} stroke={p.c} strokeWidth={0.7} opacity={0.5} />)}
    </g>
  );
  return (
    <g>
      {tri(46, 84, 50, 40, 'c')}
      {tri(18, 86, 44, 34, 'a')}
      {tri(70, 87, 34, 24, 'b')}
      <Palm x={104} y={88} s={0.7} />
    </g>
  );
}
function Sphinx({ x = 14, y = 86 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0 L2 -9 Q12 -12 22 -9 L26 0Z" fill="#E8B964" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M-6 0 L-4 -3 L8 -3 L8 0Z" fill="#E8B964" stroke={INK} strokeWidth={1} />
      <circle cx={1} cy={-13} r={5.5} fill="#F0C77E" stroke={INK} strokeWidth={1.2} />
      <path d="M-5 -14 Q1 -22 7 -14 L8 -6 L-6 -6Z" fill="#3b6fd6" stroke={INK} strokeWidth={1} />
      <circle cx={1} cy={-13} r={3.6} fill="#F0C77E" />
    </g>
  );
}
function Mosque({ p }: { p: Pal }) {
  return (
    <g>
      <rect x={34} y={58} width={52} height={26} fill={p.d} stroke={INK} strokeWidth={1.4} />
      <path d="M38 58 Q60 24 82 58Z" fill={p.b} stroke={INK} strokeWidth={1.4} />
      <path d="M44 56 Q60 34 62 38" stroke="#fff" strokeWidth={2} fill="none" opacity={0.5} strokeLinecap="round" />
      <path d="M60 33 L60 22" stroke={INK} strokeWidth={1.6} />
      <path d="M60 18 a4 4 0 1 0 2 6 a3 3 0 1 1 -2 -6Z" fill="#FFD23F" stroke={INK} strokeWidth={0.8} />
      {[22, 90].map((x) => (
        <g key={x}>
          <rect x={x} y={36} width={9} height={48} fill={p.a} stroke={INK} strokeWidth={1.4} />
          <rect x={x - 1.5} y={50} width={12} height={3} fill={p.c} />
          <path d={`M${x - 1} 36 L${x + 4.5} 22 L${x + 10} 36Z`} fill={p.b} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <path d={`M${x + 4.5} 22 L${x + 4.5} 15`} stroke={INK} strokeWidth={1.4} />
          <path d={`M${x + 2} 62 Q${x + 4.5} 56 ${x + 7} 62 L${x + 7} 70 L${x + 2} 70Z`} fill={p.c} />
        </g>
      ))}
      {[42, 54, 66, 78].map((x) => <path key={x} d={`M${x - 3} 84 L${x - 3} 72 Q${x} 64 ${x + 3} 72 L${x + 3} 84Z`} fill={p.c} stroke={INK} strokeWidth={0.8} />)}
      <Tree x={16} y={86} s={0.8} />
      <Tree x={106} y={86} s={0.8} c="#7acb4a" />
    </g>
  );
}
function Skyline({ p, iconic }: { p: Pal; iconic?: boolean }) {
  return (
    <g>
      <rect x={24} y={56} width={18} height={30} fill={p.a} stroke={INK} strokeWidth={1.4} />
      <rect x={78} y={48} width={20} height={38} fill={p.b} stroke={INK} strokeWidth={1.4} />
      <rect x={96} y={64} width={12} height={22} fill={p.a} stroke={INK} strokeWidth={1.2} />
      <Windows x={24} y={58} w={18} h={26} cols={3} rows={5} />
      <Windows x={78} y={50} w={20} h={34} cols={3} rows={6} />
      {iconic ? (
        <g>
          <path d="M48 86 L52 30 L56 12 L60 0 L64 12 L68 30 L72 86Z" fill={p.c} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M60 0 L64 12 L68 30 L72 86 L60 86Z" fill={p.b} opacity={0.6} />
          <Windows x={53} y={34} w={14} h={46} cols={3} rows={9} c="#CFEAFF" />
          <path d="M60 0 L60 -8" stroke={INK} strokeWidth={1.5} />
        </g>
      ) : (
        <g>
          <rect x={46} y={26} width={30} height={60} fill={p.c} stroke={INK} strokeWidth={1.6} />
          <path d="M46 26 L52 18 L70 18 L76 26Z" fill={p.b} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <Windows x={48} y={30} w={26} h={52} cols={4} rows={9} c="#CFEAFF" />
          <path d="M61 18 L61 6" stroke={INK} strokeWidth={1.6} />
          <circle cx={61} cy={6} r={2} fill="#ff5a5a" />
        </g>
      )}
      <rect x={20} y={82} width={90} height={4} fill="#6b6b78" />
      <Palm x={14} y={88} s={0.7} />
    </g>
  );
}
function Villa({ p, modern }: { p: Pal; modern?: boolean }) {
  if (modern)
    return (
      <g>
        <rect x={26} y={56} width={44} height={28} fill={p.d} stroke={INK} strokeWidth={1.5} />
        <rect x={52} y={42} width={44} height={42} fill={p.a} stroke={INK} strokeWidth={1.5} />
        <rect x={22} y={52} width={52} height={5} fill={p.c} stroke={INK} strokeWidth={1.2} />
        <rect x={48} y={38} width={52} height={5} fill={p.c} stroke={INK} strokeWidth={1.2} />
        <rect x={56} y={48} width={34} height={22} fill="#8fd3ff" stroke={INK} strokeWidth={1.3} />
        <path d="M56 70 L68 48 M70 70 L82 48" stroke="#fff" strokeWidth={2} opacity={0.5} />
        <rect x={32} y={62} width={26} height={14} fill="#8fd3ff" stroke={INK} strokeWidth={1.3} />
        <rect x={62} y={74} width={14} height={10} fill={p.b} stroke={INK} strokeWidth={1.2} />
        <Palm x={104} y={88} s={0.8} />
        <Tree x={18} y={88} s={0.8} c="#6bcf5a" />
      </g>
    );
  return (
    <g>
      <rect x={32} y={56} width={56} height={28} fill={p.d} stroke={INK} strokeWidth={1.5} />
      <path d="M26 58 L60 30 L94 58Z" fill={p.b} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M36 56 L60 36 L84 56" stroke={p.a} strokeWidth={2} fill="none" opacity={0.7} />
      <rect x={76} y={34} width={7} height={14} fill={p.c} stroke={INK} strokeWidth={1.2} />
      <circle cx={60} cy={50} r={4.5} fill="#8fd3ff" stroke={INK} strokeWidth={1.2} />
      <rect x={52} y={66} width={16} height={18} rx={8} fill={p.c} stroke={INK} strokeWidth={1.3} />
      {[38, 76].map((x) => <g key={x}><rect x={x} y={62} width={11} height={13} fill="#8fd3ff" stroke={INK} strokeWidth={1.2} /><path d={`M${x + 5.5} 62 L${x + 5.5} 75 M${x} 68.5 L${x + 11} 68.5`} stroke={INK} strokeWidth={0.8} /></g>)}
      {[24, 30, 36, 84, 90, 96].map((x) => <rect key={x} x={x} y={78} width={2.4} height={8} fill="#fff" stroke={INK} strokeWidth={0.6} />)}
      <Tree x={18} y={88} s={0.9} />
      <Palm x={104} y={88} s={0.8} />
    </g>
  );
}
function Palace({ p }: { p: Pal }) {
  return (
    <g>
      <rect x={30} y={52} width={60} height={32} fill={p.d} stroke={INK} strokeWidth={1.5} />
      <path d="M40 52 Q60 14 80 52Z" fill={p.b} stroke={INK} strokeWidth={1.5} />
      <path d="M48 48 Q58 24 62 26" stroke="#fff" strokeWidth={2} fill="none" opacity={0.5} strokeLinecap="round" />
      <path d="M60 24 L60 12" stroke={INK} strokeWidth={1.6} />
      <path d="M60 12 L72 16 L60 20Z" fill="#ff5a5a" stroke={INK} strokeWidth={0.8} />
      {[20, 92].map((x) => (
        <g key={x}>
          <rect x={x} y={44} width={10} height={40} fill={p.a} stroke={INK} strokeWidth={1.4} />
          <path d={`M${x - 1} 44 Q${x + 5} 30 ${x + 11} 44Z`} fill={p.c} stroke={INK} strokeWidth={1.3} />
          <path d={`M${x + 2} 58 Q${x + 5} 52 ${x + 8} 58 L${x + 8} 66 L${x + 2} 66Z`} fill={p.b} />
        </g>
      ))}
      {[38, 50, 62, 74].map((x) => <path key={x} d={`M${x - 4} 84 L${x - 4} 66 Q${x} 56 ${x + 4} 66 L${x + 4} 84Z`} fill={p.c} stroke={INK} strokeWidth={0.9} />)}
      <rect x={26} y={84} width={68} height={3} fill="#cfc2a8" stroke={INK} strokeWidth={0.8} />
      <Tree x={12} y={88} s={0.8} />
      <Tree x={110} y={88} s={0.8} c="#7acb4a" />
    </g>
  );
}
function Park({ p, fountain }: { p: Pal; fountain?: boolean }) {
  return (
    <g>
      <ellipse cx={60} cy={84} rx={30} ry={8} fill="#5CC8F2" stroke="#2a8bc0" strokeWidth={1.4} />
      <ellipse cx={52} cy={82} rx={12} ry={2.6} fill="#fff" opacity={0.35} />
      {fountain ? (
        <g>
          <rect x={56} y={64} width={8} height={18} rx={2} fill={p.d} stroke={INK} strokeWidth={1.2} />
          <ellipse cx={60} cy={64} rx={11} ry={3.4} fill={p.a} stroke={INK} strokeWidth={1.2} />
          {[-24, -10, 0, 10, 24].map((r) => <path key={r} d="M60 62 Q60 40 60 36" stroke="#bfeaff" strokeWidth={2.4} strokeLinecap="round" fill="none" transform={`rotate(${r} 60 62) translate(0 ${Math.abs(r) / 6})`} />)}
        </g>
      ) : (
        <g>
          <path d="M44 84 Q60 66 76 84" stroke="#8a5a2b" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M44 84 Q60 66 76 84" stroke="#e9b37a" strokeWidth={1.6} fill="none" />
        </g>
      )}
      <Tree x={22} y={86} s={1.1} />
      <Tree x={96} y={86} s={1.1} c="#58c860" />
      <Tree x={34} y={80} s={0.8} c="#7acb4a" />
      <Tree x={88} y={80} s={0.8} c="#2fa84f" />
      {[[30, 90], [40, 92], [84, 92], [94, 90], [60, 94]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill={[p.b, '#FFD23F', '#fff', p.c, '#FF86B8'][i]} stroke={INK} strokeWidth={0.5} />)}
      <rect x={100} y={74} width={12} height={3} rx={1} fill={p.c} />
    </g>
  );
}
function Gate({ p }: { p: Pal }) {
  return (
    <g>
      <rect x={34} y={50} width={52} height={34} fill={p.d} opacity={0.0} />
      {[[30, 54], [86, 56]].map(([x, y], i) => <g key={i}><rect x={x - 8} y={y} width={22} height={30} fill={p.a} stroke={INK} strokeWidth={1.2} /><path d={`M${x - 10} ${y} L${x + 3} ${y - 12} L${x + 16} ${y}Z`} fill={p.c} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" /></g>)}
      <rect x={22} y={44} width={16} height={42} fill={p.b} stroke={INK} strokeWidth={1.6} />
      <rect x={82} y={44} width={16} height={42} fill={p.b} stroke={INK} strokeWidth={1.6} />
      <path d="M18 44 L60 34 L102 44 L102 50 L18 50Z" fill={p.c} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M38 86 L38 60 Q60 40 82 60 L82 86Z" fill="#cfe9ff" stroke={INK} strokeWidth={1.6} />
      <path d="M38 62 Q60 42 82 62" fill="none" stroke={p.c} strokeWidth={4} />
      <rect x={44} y={56} width={32} height={9} rx={2} fill="#fff" stroke={INK} strokeWidth={1.2} />
      <path d="M48 60.5 L72 60.5" stroke={p.b} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M38 86 L38 72 M82 86 L82 72 M50 86 L50 76 M60 86 L60 76 M70 86 L70 76" stroke="#888" strokeWidth={1.2} />
      <circle cx={30} cy={46} r={3} fill="#FFD23F" stroke={INK} strokeWidth={1} />
      <circle cx={90} cy={46} r={3} fill="#FFD23F" stroke={INK} strokeWidth={1} />
      <Palm x={12} y={88} s={0.8} />
      <Palm x={110} y={88} s={0.8} />
    </g>
  );
}
function Bridge({ p }: { p: Pal }) {
  return (
    <g>
      <path d="M8 84 Q60 74 112 84" stroke="#4aa9d8" strokeWidth={0} fill="none" />
      <rect x={8} y={74} width={104} height={7} rx={2} fill="#7a7a8c" stroke={INK} strokeWidth={1.5} />
      <path d="M12 77.5 L108 77.5" stroke="#fff" strokeWidth={1.2} strokeDasharray="5 4" />
      {[38, 82].map((x) => (
        <g key={x}>
          <path d={`M${x - 5} 80 L${x - 2} 28 L${x + 2} 28 L${x + 5} 80Z`} fill={p.a} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <rect x={x - 4} y={22} width={8} height={8} rx={2} fill={p.b} stroke={INK} strokeWidth={1.2} />
          {[-1, 1].map((d) => [0, 1, 2, 3].map((i) => <path key={`${d}-${i}`} d={`M${x} ${30 + i * 5} L${x + d * (10 + i * 8)} 75`} stroke={p.c} strokeWidth={1} />))}
        </g>
      ))}
      <path d="M30 94 L50 94 L46 100 L34 100Z" fill="#fff" stroke={INK} strokeWidth={1} />
      <path d="M40 94 L40 82 L52 92Z" fill="#FFE27A" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Palm x={106} y={88} s={0.6} />
    </g>
  );
}
function Stadium({ p }: { p: Pal }) {
  return (
    <g>
      <ellipse cx={60} cy={72} rx={44} ry={20} fill={p.b} stroke={INK} strokeWidth={1.6} />
      <path d="M16 72 Q16 54 60 52 Q104 54 104 72" fill={p.a} stroke={INK} strokeWidth={1.4} />
      <ellipse cx={60} cy={70} rx={32} ry={13} fill="#3fb950" stroke={INK} strokeWidth={1.4} />
      <ellipse cx={60} cy={70} rx={12} ry={5} fill="none" stroke="#fff" strokeWidth={1.2} />
      <path d="M60 57 L60 83" stroke="#fff" strokeWidth={1.2} />
      {[22, 98].map((x) => <g key={x}><rect x={x - 1.5} y={30} width={3} height={42} fill="#8a8a98" stroke={INK} strokeWidth={0.8} /><rect x={x - 6} y={24} width={12} height={8} rx={2} fill="#FFF1A8" stroke={INK} strokeWidth={1.2} /></g>)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${24 + i * 10.5} 82 L${24 + i * 10.5} 88`} stroke={p.c} strokeWidth={1.4} />)}
      <path d="M18 78 Q60 96 102 78" stroke={p.c} strokeWidth={3} fill="none" />
    </g>
  );
}
function Obelisk({ p }: { p: Pal }) {
  return (
    <g>
      <rect x={42} y={80} width={36} height={6} rx={1} fill="#cdb98f" stroke={INK} strokeWidth={1.2} />
      <rect x={47} y={75} width={26} height={6} rx={1} fill="#d9c8a0" stroke={INK} strokeWidth={1.2} />
      <path d="M52 76 L55 26 L60 14 L65 26 L68 76Z" fill={p.a} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M60 14 L65 26 L68 76 L60 76Z" fill={p.b} opacity={0.7} />
      <path d="M60 14 L65 26 L55 26Z" fill="#FFD23F" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      {[34, 42, 50, 58, 66].map((y) => <path key={y} d={`M${57.4 - (y - 30) * 0.02} ${y} L${60} ${y} M${58} ${y + 3} L${62} ${y + 3}`} stroke={p.c} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />)}
      <circle cx={92} cy={30} r={8} fill="#FFD23F" stroke="#e29a00" strokeWidth={1.4} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => <path key={r} d="M92 18 L92 14" stroke="#F5A300" strokeWidth={2} strokeLinecap="round" transform={`rotate(${r} 92 30)`} />)}
      <Palm x={26} y={88} s={0.9} />
      <Palm x={100} y={90} s={0.6} />
    </g>
  );
}
function Apartments({ p, v }: { p: Pal; v?: boolean }) {
  const bal = (x: number, y: number, w: number) => <g><rect x={x} y={y} width={w} height={3} fill={p.c} stroke={INK} strokeWidth={0.8} /><path d={`M${x} ${y} L${x} ${y - 4} M${x + w} ${y} L${x + w} ${y - 4}`} stroke={INK} strokeWidth={0.8} /></g>;
  return (
    <g>
      <rect x={20} y={50} width={32} height={36} fill={p.a} stroke={INK} strokeWidth={1.5} />
      <rect x={52} y={34} width={28} height={52} fill={p.d} stroke={INK} strokeWidth={1.5} />
      <rect x={80} y={56} width={22} height={30} fill={p.b} stroke={INK} strokeWidth={1.5} />
      {[0, 1, 2].map((r) => [24, 38].map((x) => <g key={`${r}${x}`}><rect x={x} y={54 + r * 10} width={8} height={7} fill="#8fd3ff" stroke={INK} strokeWidth={0.9} /><rect x={x - 2} y={54 + r * 10} width={2.4} height={7} fill={p.c} /><rect x={x + 8} y={54 + r * 10} width={2.4} height={7} fill={p.c} /></g>))}
      {[0, 1, 2, 3].map((r) => [57, 69].map((x) => <rect key={`${r}${x}`} x={x} y={39 + r * 10} width={8} height={7} fill={r % 2 ? '#8fd3ff' : '#FFE27A'} stroke={INK} strokeWidth={0.9} />))}
      {[0, 1].map((r) => <rect key={r} x={86} y={60 + r * 10} width={10} height={7} fill="#8fd3ff" stroke={INK} strokeWidth={0.9} />)}
      {bal(22, 82, 28)}
      {bal(54, 72, 24)}
      <path d="M18 50 L54 50 L52 44 L20 44Z" fill={p.c} stroke={INK} strokeWidth={1} />
      <path d="M52 34 L66 24 L80 34Z" fill={p.c} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M20 86 L52 86 L52 78 L20 78Z" fill={v ? '#fff' : p.d} opacity={0} />
      <path d="M22 86 L22 74 L50 74 L50 86Z" fill={p.c} opacity={0.0} />
      <path d="M24 86 L24 78 Q36 70 48 78 L48 86Z" fill="#FFE27A" stroke={INK} strokeWidth={1.2} />
      <path d="M24 78 Q36 70 48 78" stroke={p.c} strokeWidth={3} fill="none" />
      <path d="M92 40 L92 56 M88 44 L96 44" stroke={INK} strokeWidth={1.2} />
      <path d="M80 62 Q92 66 104 62" stroke="#fff" strokeWidth={1} fill="none" />
      <Tree x={110} y={90} s={0.7} />
    </g>
  );
}
function MallDome({ p }: { p: Pal }) {
  return (
    <g>
      <path d="M20 84 L20 66 Q60 50 100 66 L100 84Z" fill={p.d} stroke={INK} strokeWidth={1.5} />
      <path d="M32 66 Q60 14 88 66Z" fill="#BFE9FF" stroke={INK} strokeWidth={1.6} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M60 ${27} Q${46 + i * 6} 44 ${40 + i * 10} 66`} stroke={p.c} strokeWidth={1.2} fill="none" opacity={0.7} />)}
      {[0, 1, 2].map((i) => <path key={i} d={`M${34 + i * 3} ${60 - i * 10} Q60 ${46 - i * 12} ${86 - i * 3} ${60 - i * 10}`} stroke={p.c} strokeWidth={1} fill="none" opacity={0.6} />)}
      <path d="M42 50 Q52 30 60 28" stroke="#fff" strokeWidth={2.4} fill="none" opacity={0.7} strokeLinecap="round" />
      <rect x={26} y={70} width={68} height={6} fill={p.b} stroke={INK} strokeWidth={1.2} />
      <Windows x={26} y={77} w={68} h={7} cols={9} rows={1} />
      <rect x={46} y={58} width={28} height={9} rx={2} fill={p.c} stroke={INK} strokeWidth={1.2} />
      <path d="M50 62.5 L70 62.5" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M60 14 L60 6" stroke={INK} strokeWidth={1.6} />
      <circle cx={60} cy={6} r={2.4} fill="#FFD23F" stroke={INK} strokeWidth={0.8} />
      <Palm x={12} y={88} s={0.8} />
      <Palm x={108} y={88} s={0.8} />
    </g>
  );
}
function Ferris({ p }: { p: Pal }) {
  const cols = ['#FF5A7A', '#FFD23F', '#3BA9F0', '#4CC98A', '#FF9F2E', '#8E6BF2', '#FF5A7A', '#FFD23F'];
  return (
    <g>
      <path d="M44 86 L60 52 L76 86" stroke={p.c} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M50 74 L70 74" stroke={p.c} strokeWidth={2.4} />
      <g className="a-spin-slow" style={{ transformOrigin: '60px 46px', animationDuration: '30s' }}>
        <circle cx={60} cy={46} r={30} fill="none" stroke={p.b} strokeWidth={3} />
        <circle cx={60} cy={46} r={20} fill="none" stroke={p.a} strokeWidth={1.6} />
        {cols.map((c, i) => {
          const a = (i * Math.PI) / 4;
          const x = 60 + Math.cos(a) * 30; const y = 46 + Math.sin(a) * 30;
          return (
            <g key={i}>
              <path d={`M60 46 L${x} ${y}`} stroke={p.b} strokeWidth={1.4} />
              <rect x={x - 4.5} y={y - 3} width={9} height={8} rx={2.5} fill={c} stroke={INK} strokeWidth={1} />
            </g>
          );
        })}
      </g>
      <circle cx={60} cy={46} r={4.5} fill="#FFD23F" stroke={INK} strokeWidth={1.2} />
      <rect x={90} y={64} width={16} height={20} fill={p.d} stroke={INK} strokeWidth={1.2} />
      <path d="M88 64 L98 54 L108 64Z" fill="#FF5A7A" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <Tree x={18} y={88} s={0.9} />
    </g>
  );
}
function BigTree({ p }: { p: Pal }) {
  return (
    <g>
      <path d="M52 86 Q54 62 50 50 L70 50 Q66 62 68 86Z" fill="#8a5a2b" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M56 80 Q58 66 56 54" stroke="#6b4420" strokeWidth={1.4} fill="none" />
      {[[34, 46, 18], [86, 46, 18], [60, 24, 24], [42, 32, 18], [78, 32, 18], [60, 44, 20]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#3fb950' : '#2fa84f'} stroke="#1e7a37" strokeWidth={1.4} />)}
      {[[44, 30], [70, 26], [54, 46], [82, 44], [34, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.4} fill="#7ee26a" opacity={0.7} />)}
      {[[40, 52], [74, 38], [62, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill={p.b} stroke={INK} strokeWidth={0.6} />)}
      <rect x={22} y={80} width={20} height={4} rx={1} fill="#C98B4A" stroke={INK} strokeWidth={1} />
      <rect x={80} y={80} width={20} height={4} rx={1} fill="#C98B4A" stroke={INK} strokeWidth={1} />
      <path d="M92 76 L98 70 L104 76 L104 84 L92 84Z" fill={p.d} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  );
}
function Balloon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="a-float">
      <path d="M0 0 Q-13 0 -13 -12 Q-13 -26 0 -26 Q13 -26 13 -12 Q13 0 0 0Z" fill="#FF6B6B" stroke={INK} strokeWidth={1.2} />
      <path d="M0 0 Q-5 -12 0 -26 Q5 -12 0 0Z" fill="#FFD23F" />
      <path d="M-5 2 L-3 8 M5 2 L3 8" stroke={INK} strokeWidth={1} />
      <rect x={-4} y={8} width={8} height={5} rx={1.5} fill="#8a5a2b" stroke={INK} strokeWidth={1} />
    </g>
  );
}

type Main = 'tower' | 'pyramids' | 'mosque' | 'sky' | 'iconic' | 'villa' | 'modern' | 'palace' | 'pond' | 'fountain' | 'gate' | 'bridge' | 'stadium' | 'obelisk' | 'apts' | 'mall' | 'ferris' | 'bigtree';
type Extra = 'pyr' | 'sphinx' | 'balloon' | 'palms';
interface ArtSpec { main: Main; pal: keyof typeof PALS; extra?: Extra }

export const ART: Record<number, ArtSpec> = {
  1: { main: 'tower', pal: 'sky' },
  2: { main: 'villa', pal: 'rose', extra: 'palms' },
  4: { main: 'bridge', pal: 'sky' },
  6: { main: 'modern', pal: 'mint' },
  7: { main: 'iconic', pal: 'violet' },
  8: { main: 'gate', pal: 'coral' },
  9: { main: 'pond', pal: 'teal' },
  11: { main: 'sky', pal: 'orange' },
  12: { main: 'palace', pal: 'sky' },
  14: { main: 'modern', pal: 'sand', extra: 'pyr' },
  15: { main: 'mall', pal: 'teal' },
  16: { main: 'ferris', pal: 'pink' },
  18: { main: 'villa', pal: 'green', extra: 'palms' },
  19: { main: 'apts', pal: 'mint' },
  21: { main: 'fountain', pal: 'green' },
  23: { main: 'palace', pal: 'terra' },
  25: { main: 'pond', pal: 'pink', extra: 'balloon' },
  26: { main: 'stadium', pal: 'red' },
  28: { main: 'pyramids', pal: 'gold', extra: 'sphinx' },
  29: { main: 'apts', pal: 'orange' },
  31: { main: 'mosque', pal: 'brown' },
  32: { main: 'obelisk', pal: 'sand' },
  33: { main: 'bigtree', pal: 'green' },
};

function renderMain(m: Main, p: Pal) {
  switch (m) {
    case 'tower': return <Tower p={p} />;
    case 'pyramids': return <Pyramids p={p} />;
    case 'mosque': return <Mosque p={p} />;
    case 'sky': return <Skyline p={p} />;
    case 'iconic': return <Skyline p={p} iconic />;
    case 'villa': return <Villa p={p} />;
    case 'modern': return <Villa p={p} modern />;
    case 'palace': return <Palace p={p} />;
    case 'pond': return <Park p={p} />;
    case 'fountain': return <Park p={p} fountain />;
    case 'gate': return <Gate p={p} />;
    case 'bridge': return <Bridge p={p} />;
    case 'stadium': return <Stadium p={p} />;
    case 'obelisk': return <Obelisk p={p} />;
    case 'apts': return <Apartments p={p} v={p === PALS.orange} />;
    case 'mall': return <MallDome p={p} />;
    case 'ferris': return <Ferris p={p} />;
    case 'bigtree': return <BigTree p={p} />;
  }
}

/* ---------- special icons ---------- */
export function Eagle({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={13} fill="#FFF3C4" stroke="#B58300" strokeWidth={1.6} />
      <circle r={10} fill="none" stroke="#B58300" strokeWidth={0.8} strokeDasharray="1.5 1.5" />
      <path d="M0 -6 Q-3 -6 -3 -3 L-12 -6 Q-10 3 -4 6 L-3 10 L0 7 L3 10 L4 6 Q10 3 12 -6 L3 -3 Q3 -6 0 -6Z" fill="#C8870A" stroke="#7a4f00" strokeWidth={1} strokeLinejoin="round" />
      <path d="M0 -6 L2 -3 L0 -2Z" fill="#fff" />
      <circle cx={-1} cy={-4.2} r={0.8} fill="#2a1a3a" />
    </g>
  );
}
function Envelope() {
  return (
    <g>
      <g className="a-float-sm">
        <rect x={26} y={52} width={68} height={38} rx={4} fill="#FFFDF4" stroke={INK} strokeWidth={1.6} />
        <path d="M26 56 L60 76 L94 56" fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M26 52 L60 74 L94 52Z" fill="#fff" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <path d="M26 86 L26 90 L94 90 L94 86Z" fill="#EF4B5B" opacity={0} />
        <path d="M27 90 L93 90" stroke="#3B82F6" strokeWidth={3} strokeDasharray="7 5" />
        <path d="M27 54 L93 54" stroke="#EF4B5B" strokeWidth={0} />
        <g transform="translate(60 34)">
          <path d="M0 -14 Q-12 -14 -12 0 L-14 8 L14 8 L12 0 Q12 -14 0 -14Z" fill="#FFC928" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
          <rect x={-16} y={8} width={32} height={4} rx={2} fill="#E5A200" stroke={INK} strokeWidth={1.2} />
          <circle cx={0} cy={15} r={3.4} fill="#E5A200" stroke={INK} strokeWidth={1.2} />
          <circle cx={0} cy={-16} r={2.4} fill="#E5A200" stroke={INK} strokeWidth={1} />
          <path d="M-6 -8 Q-8 -2 -7 3" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
      </g>
    </g>
  );
}
function Stamp() {
  return (
    <g>
      <rect x={20} y={74} width={80} height={10} rx={3} fill="#FFFDF4" stroke={INK} strokeWidth={1.4} />
      <path d="M30 79 L90 79" stroke="#c9b8e8" strokeWidth={2} strokeDasharray="6 4" />
      <g className="a-float-sm">
        <rect x={40} y={52} width={40} height={14} rx={3} fill="#7B4A22" stroke={INK} strokeWidth={1.5} />
        <rect x={52} y={26} width={16} height={26} rx={6} fill="#A9652E" stroke={INK} strokeWidth={1.5} />
        <ellipse cx={60} cy={26} rx={10} ry={5} fill="#C98B4A" stroke={INK} strokeWidth={1.4} />
        <rect x={34} y={64} width={52} height={10} rx={3} fill="#4B2A12" stroke={INK} strokeWidth={1.5} />
        <path d="M56 32 L56 48" stroke="#fff" strokeWidth={2} opacity={0.4} strokeLinecap="round" />
      </g>
      <Eagle x={92} y={52} s={0.9} />
    </g>
  );
}
function Disaster() {
  return (
    <g>
      <path d="M14 90 L106 90 L98 72 L22 72Z" fill="#6f6f80" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M60 90 L60 72" stroke="#fff" strokeWidth={2} strokeDasharray="4 3" />
      <path d="M40 90 L46 82 L40 76 L48 72" stroke="#2a1a3a" strokeWidth={2} fill="none" strokeLinejoin="round" />
      <g className="a-float-sm">
        <path d="M60 22 L84 64 L36 64Z" fill="#FFC928" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M60 34 L60 50" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <circle cx={60} cy={57} r={2.6} fill={INK} />
      </g>
      <path d="M86 90 L90 74 L94 90Z" fill="#FF7A1A" stroke={INK} strokeWidth={1.2} />
      <rect x={85} y={86} width={10} height={4} fill="#FF7A1A" stroke={INK} strokeWidth={1} />
      {[[24, 62, 7], [32, 54, 5], [100, 60, 6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#8d8d9b" opacity={0.7} />)}
    </g>
  );
}

export type SpecialKind = 'chance' | 'stamp' | 'mixed' | 'disaster';

export function PropertyArt({ tile, className = '', animate = false }: { tile: number; className?: string; animate?: boolean }) {
  const spec = ART[tile];
  if (!spec) return null;
  const pal = PALS[spec.pal];
  return (
    <svg viewBox="0 -4 120 120" className={`${className} ${animate ? 'a-float' : ''}`} style={{ overflow: 'visible' }}>
      <Island>
        {spec.extra === 'pyr' && (
          <g>
            <path d="M6 86 L22 60 L38 86Z" fill="#F5DCA0" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
            <path d="M22 60 L38 86 L26 86Z" fill="#DDAE5F" />
          </g>
        )}
        {spec.extra === 'sphinx' && <Sphinx x={8} y={90} />}
        {spec.extra === 'balloon' && <Balloon x={100} y={26} />}
        {spec.extra === 'palms' && <Palm x={8} y={92} s={0.7} />}
        {renderMain(spec.main, pal)}
      </Island>
    </svg>
  );
}

export function SpecialArt({ kind, className = '' }: { kind: SpecialKind; className?: string }) {
  return (
    <svg viewBox="0 -4 120 120" className={className} style={{ overflow: 'visible' }}>
      <Island>
        {kind === 'chance' && <Envelope />}
        {kind === 'stamp' && <Stamp />}
        {kind === 'mixed' && (
          <g>
            <g transform="translate(-6 4) scale(.9)"><Envelope /></g>
            <Eagle x={96} y={74} s={0.9} />
          </g>
        )}
        {kind === 'disaster' && <Disaster />}
      </Island>
    </svg>
  );
}

/* ---------- corners (full-bleed) ---------- */
export type CornerKind = 'start' | 'club' | 'monorail' | 'jail';
export function CornerArt({ kind, className = '' }: { kind: CornerKind; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className}>
      {kind === 'start' && (
        <g>
          <rect width={100} height={100} fill="#F6D58E" />
          <rect width={100} height={46} fill="#BDE5FF" />
          <path d="M0 46 L100 46 L100 100 L0 100Z" fill="#F0C97A" />
          {[[4, 22, 14, 24, '#FF9F7A'], [20, 14, 14, 32, '#7FD1B9'], [76, 18, 12, 28, '#FFD27A'], [88, 26, 12, 20, '#F58FB0']].map(([x, y, w, h, c], i) => (
            <g key={i}><rect x={x as number} y={y as number} width={w as number} height={h as number} fill={c as string} stroke={INK} strokeWidth={1} /><Windows x={(x as number) + 1} y={(y as number) + 2} w={(w as number) - 2} h={(h as number) - 4} cols={2} rows={4} /></g>
          ))}
          <ellipse cx={50} cy={70} rx={46} ry={28} fill="#7a7a8c" stroke={INK} strokeWidth={1.5} />
          <ellipse cx={50} cy={70} rx={38} ry={22} fill="none" stroke="#fff" strokeWidth={1.2} strokeDasharray="5 4" />
          <ellipse cx={50} cy={70} rx={26} ry={14} fill="#62CF58" stroke="#2f7a2a" strokeWidth={1.5} />
          <ellipse cx={50} cy={68} rx={18} ry={9} fill="#92E37A" />
          <path d="M45 70 L47 44 L50 36 L53 44 L55 70Z" fill="#F3E4B7" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M50 36 L53 44 L47 44Z" fill="#FFD23F" stroke={INK} strokeWidth={0.8} />
          <Palm x={30} y={72} s={0.6} /><Palm x={72} y={72} s={0.6} />
          <path d="M44 94 L50 86 L56 94Z" fill="#1fa855" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
        </g>
      )}
      {kind === 'club' && (
        <g>
          <rect width={100} height={100} fill="#6BD16A" />
          <circle cx={14} cy={10} r={20} fill="#4CC24E" /><circle cx={92} cy={86} r={26} fill="#4CC24E" />
          <rect x={14} y={30} width={60} height={42} rx={8} fill="#E6F6FF" stroke={INK} strokeWidth={1.6} />
          <rect x={18} y={34} width={52} height={34} rx={6} fill="#3BB6F2" stroke="#1e85c2" strokeWidth={1.4} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M20 ${42 + i * 7} L68 ${42 + i * 7}`} stroke="#fff" strokeWidth={0.9} opacity={0.65} />)}
          <path d="M24 38 Q30 36 36 38 T48 38" stroke="#fff" strokeWidth={1.4} fill="none" opacity={0.8} />
          <rect x={38} y={30} width={4} height={40} fill="#ccc" opacity={0} />
          {[[8, 16, '#FF5A8C'], [26, 82, '#3B82F6'], [70, 78, '#FFC928']].map(([x, y, c], i) => (
            <g key={i}><path d={`M${(x as number) - 10} ${y} A10 8 0 0 1 ${(x as number) + 10} ${y}Z`} fill={c as string} stroke={INK} strokeWidth={1.2} /><path d={`M${x} ${(y as number) - 8} L${x} ${(y as number) + 10}`} stroke={INK} strokeWidth={1.4} /><path d={`M${(x as number) - 4} ${y} Q${x} ${(y as number) - 8} ${(x as number) + 4} ${y}`} stroke="#fff" strokeWidth={1} fill="none" /></g>
          ))}
          <g transform="translate(80 40)">
            <path d="M-8 -12 L8 -12 Q8 0 0 3 Q-8 0 -8 -12Z" fill="#FFC928" stroke={INK} strokeWidth={1.3} />
            <rect x={-2} y={3} width={4} height={8} fill="#E5A200" stroke={INK} strokeWidth={1} /><rect x={-7} y={11} width={14} height={4} rx={1.5} fill="#7B4A22" stroke={INK} strokeWidth={1} />
          </g>
          <Palm x={88} y={72} s={0.7} /><Palm x={8} y={60} s={0.6} />
        </g>
      )}
      {kind === 'monorail' && (
        <g>
          <defs>
            <linearGradient id="mt-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4f80" /><stop offset="1" stopColor="#33375c" /></linearGradient>
            <radialGradient id="mt-dark" cx="0.5" cy="0.55" r="0.75"><stop offset="0" stopColor="#2a2d4e" /><stop offset="1" stopColor="#14162c" /></radialGradient>
            <linearGradient id="mt-arch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c82b8" /><stop offset="0.5" stopColor="#565b8c" /><stop offset="1" stopColor="#3e4270" /></linearGradient>
            <linearGradient id="mt-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#e8ecf6" /><stop offset="1" stopColor="#b9c2da" /></linearGradient>
            <linearGradient id="mt-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c3cade" /><stop offset="1" stopColor="#8f98b8" /></linearGradient>
            <linearGradient id="mt-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9f1ff" /><stop offset="0.4" stopColor="#8fc7ee" /><stop offset="1" stopColor="#4a7ab8" /></linearGradient>
            <linearGradient id="mt-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff6a5e" /><stop offset="1" stopColor="#c62f28" /></linearGradient>
            <radialGradient id="mt-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.9" /><stop offset="1" stopColor="#fff3b0" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width={100} height={100} fill="url(#mt-wall)" />
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
            <rect key={`${r}${c}`} x={c * 26 + (r % 2 ? -13 : 0)} y={r * 11 + 1} width={24} height={9} rx={1.5} fill="#545982" stroke="#3c4066" strokeWidth={0.7} />
          )))}
          <rect y={76} width={100} height={24} fill="#262945" />
          <ellipse cx={50} cy={58} rx={36} ry={28} fill="url(#mt-glow)" opacity={0.45} />
          <path d="M6 78 L6 44 Q50 4 94 44 L94 78Z" fill="url(#mt-arch)" stroke={INK} strokeWidth={1.8} />
          <path d="M14 78 L14 48 Q50 14 86 48 L86 78Z" fill="url(#mt-dark)" />
          <path d="M20 78 L20 51 Q50 22 80 51 L80 78Z" fill="#101228" />
          {/* كشافات سقف النفق بتصغر مع العمق */}
          {[[19, 2.6], [27.5, 1.8]].map(([y, r]) => (
            <g key={y as number}><circle cx={50} cy={y as number} r={(r as number) * 3.4} fill="url(#mt-glow)" /><circle cx={50} cy={y as number} r={r as number} fill="#FFE9A8" stroke={INK} strokeWidth={0.6} /></g>
          ))}
          {/* لمبات على عمودي الكوبري */}
          {[11, 89].map((x) => (
            <g key={x}><circle cx={x} cy={54} r={5} fill="url(#mt-glow)" /><rect x={x - 1.7} y={50.5} width={3.4} height={5.4} rx={1.4} fill="#FFD98C" stroke={INK} strokeWidth={0.7} /></g>
          ))}
          <path d="M30 100 L46 74 M70 100 L54 74" stroke="#c8cede" strokeWidth={2.6} strokeLinecap="round" />
          <path d="M30 100 L46 74 M70 100 L54 74" stroke="#767c9c" strokeWidth={1.1} strokeLinecap="round" />
          {[97, 91, 85].map((y, i) => <path key={y} d={`M${31 - i * 3} ${y} L${69 + i * 3} ${y}`} stroke="#4a4360" strokeWidth={2.4} />)}
          <ellipse cx={50} cy={79} rx={27} ry={5} fill="#000" opacity={0.35} />
          <path d="M62 40 L76 33 Q80 32 80 38 L80 64 Q80 70 74 71 L62 74Z" fill="url(#mt-side)" stroke={INK} strokeWidth={1.4} />
          <path d="M62 53 L80 46.5 L80 53.5 L62 60Z" fill="#a52822" />
          <path d="M66 38.5 L70.5 37 L70.5 42.5 L66 44Z" fill="#3f5f8e" stroke={INK} strokeWidth={0.7} />
          <path d="M73 35.8 L77 34.6 L77 40 L73 41.2Z" fill="#3f5f8e" stroke={INK} strokeWidth={0.7} />
          <rect x={22} y={34} width={40} height={40} rx={9} fill="url(#mt-body)" stroke={INK} strokeWidth={1.8} />
          <path d="M29 37 Q42 31.5 55 37" stroke="#fff" strokeWidth={2.4} fill="none" opacity={0.8} strokeLinecap="round" />
          <rect x={27} y={39} width={30} height={11} rx={3.5} fill="url(#mt-glass)" stroke={INK} strokeWidth={1.1} />
          <path d="M31 48 L39 40" stroke="#fff" strokeWidth={2.2} opacity={0.65} strokeLinecap="round" />
          <rect x={22} y={53} width={40} height={8} fill="url(#mt-red)" />
          <path d="M42 61 L42 74" stroke={INK} strokeWidth={1.1} />
          <circle cx={31} cy={66} r={5.5} fill="url(#mt-glow)" />
          <circle cx={53} cy={66} r={5.5} fill="url(#mt-glow)" />
          <circle cx={31} cy={66} r={2.7} fill="#FFE27A" stroke={INK} strokeWidth={0.9} />
          <circle cx={53} cy={66} r={2.7} fill="#FFE27A" stroke={INK} strokeWidth={0.9} />
          <rect x={25} y={71} width={34} height={4} rx={2} fill="#5d6690" stroke={INK} strokeWidth={0.9} />
        </g>
      )}
      {kind === 'jail' && (
        <g>
          <rect width={100} height={100} fill="#8d92b4" />
          <rect y={62} width={100} height={38} fill="#6e7396" />
          {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
            <rect key={`${r}${c}`} x={c * 26 + (r % 2 ? -13 : 0)} y={r * 12 + 2} width={24} height={10} rx={1.5} fill="#a3a8c8" stroke="#7a7fa2" strokeWidth={0.8} />
          )))}
          <circle cx={50} cy={46} r={36} fill="#FFE9A8" opacity={0.35} />
          <g transform="translate(15 8) scale(0.58)"><PrisonerFigure /></g>
          {[17, 31, 69, 83].map((x) => <rect key={x} x={x - 2.4} y={0} width={4.8} height={100} fill="#C9CEDD" stroke={INK} strokeWidth={1.3} />)}
          <rect x={0} y={0} width={100} height={7} fill="#9aa0b8" stroke={INK} strokeWidth={1.3} />
          <rect x={0} y={93} width={100} height={7} fill="#9aa0b8" stroke={INK} strokeWidth={1.3} />
          <g transform="scale(1)"><PrisonerHands xl={17} xr={83} y={58} /></g>
          <g transform="translate(50 50)" />
        </g>
      )}
    </svg>
  );
}

/* ---------- central illustration ---------- */
export function CityIllustration({ className = '' }: { className?: string }) {
  const river = 'M250 -20 C 200 50, 290 100, 240 160 S 290 250, 262 340';
  return (
    <svg viewBox="0 0 480 320" className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cs-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE29A" /><stop offset="1" stopColor="#F4B95E" /></linearGradient>
        <linearGradient id="cs-logo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE46B" /><stop offset="1" stopColor="#FF9A1F" /></linearGradient>
      </defs>
      <rect width={480} height={320} fill="url(#cs-sand)" />
      <path d="M0 80 Q60 50 120 80 T240 70 M0 200 Q80 170 160 205 T300 190" stroke="#E7A547" strokeWidth={3} fill="none" opacity={0.5} />
      <path d={river} stroke="#74D25E" strokeWidth={150} fill="none" strokeLinecap="round" />
      <path d={river} stroke="#4FB945" strokeWidth={150} fill="none" strokeLinecap="round" opacity={0.0} />
      <path d={river} stroke="#2E9BD6" strokeWidth={80} fill="none" strokeLinecap="round" />
      <path d={river} stroke="#4FC3F7" strokeWidth={70} fill="none" strokeLinecap="round" />
      <path d={river} stroke="#fff" strokeWidth={3} fill="none" strokeDasharray="10 16" opacity={0.45} />
      {/* pyramids on the left */}
      <g transform="translate(6 -20) scale(1.5)">
        <Pyramids p={PALS.gold} />
      </g>
      <g transform="translate(18 188) scale(1.1)"><Sphinx x={0} y={20} /></g>
      {/* trees both banks */}
      {[[170, 40], [190, 150], [176, 232], [300, 280], [330, 40], [360, 250], [440, 260], [200, 290]].map(([x, y], i) => <Palm key={i} x={x} y={y} s={0.9} />)}
      {[[150, 120], [160, 270], [310, 90], [400, 280]].map(([x, y], i) => <Tree key={i} x={x} y={y} s={0.9} c={i % 2 ? '#3fb950' : '#58c860'} />)}
      {/* skyline on the right bank */}
      <g transform="translate(300 -6) scale(1.9)"><Skyline p={PALS.sky} iconic /></g>
      <g transform="translate(345 100) scale(1.1)"><Skyline p={PALS.violet} /></g>
      {/* cairo tower on the island */}
      <g transform="translate(176 60) scale(1.15)"><Island><Tower p={PALS.sky} /></Island></g>
      {/* bridge */}
      <g>
        <path d="M130 250 Q250 232 372 252" stroke={INK} strokeWidth={14} fill="none" strokeLinecap="round" />
        <path d="M130 250 Q250 232 372 252" stroke="#8a8a9c" strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d="M140 249 Q250 233 362 251" stroke="#fff" strokeWidth={1.5} strokeDasharray="8 6" fill="none" />
        {[196, 304].map((x) => (
          <g key={x}>
            <path d={`M${x - 6} 244 L${x - 2} 190 L${x + 2} 190 L${x + 6} 244Z`} fill="#FFE29A" stroke={INK} strokeWidth={2} />
            {[0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M${x} ${194 + i * 6} L${x - 22 - i * 8} 244`} stroke="#fff" strokeWidth={1.4} /><path d={`M${x} ${194 + i * 6} L${x + 22 + i * 8} 244`} stroke="#fff" strokeWidth={1.4} /></g>)}
          </g>
        ))}
      </g>
      {/* monorail */}
      <path d="M10 296 Q160 262 300 292 T480 270" stroke="#fff" strokeWidth={6} fill="none" opacity={0.0} />
      <g transform="translate(36 28) scale(.9)"><Balloon x={0} y={0} /></g>
    </svg>
  );
}

/* شعار «بنك الحظ» — مستقل عن الرسمة عشان مايتقصش */
export function BankLogo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 -16 240 116" className={className} preserveAspectRatio="xMidYMid meet" role="img" aria-label="بنك الحظ">
      <defs>
        <linearGradient id="bl-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE46B" />
          <stop offset="1" stopColor="#FF9A1F" />
        </linearGradient>
      </defs>
      <path d="M6 26 L120 -10 L234 26 L220 38 L120 4 L20 38Z" fill="#E8453C" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
      <text x={120} y={78} textAnchor="middle" fontSize={54} fontWeight={900} fontFamily="Baloo Bhaijaan 2, Cairo, sans-serif" style={{ direction: 'rtl' }} fill="#fff" stroke="#fff" strokeWidth={13} strokeLinejoin="round">بنك الحظ</text>
      <text x={120} y={78} textAnchor="middle" fontSize={54} fontWeight={900} fontFamily="Baloo Bhaijaan 2, Cairo, sans-serif" style={{ direction: 'rtl' }} fill="#2B2670" stroke="#2B2670" strokeWidth={8} strokeLinejoin="round">بنك الحظ</text>
      <text x={120} y={78} textAnchor="middle" fontSize={54} fontWeight={900} fontFamily="Baloo Bhaijaan 2, Cairo, sans-serif" style={{ direction: 'rtl' }} fill="url(#bl-gold)">بنك الحظ</text>
    </svg>
  );
}

/* مبنى البنك على خريطة اللوحة — قابل للضغط لفتح شاشة البنك */
export function BankBuilding({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" className={className} preserveAspectRatio="xMidYMax meet" role="img" aria-label="البنك">
      <ellipse cx={60} cy={93} rx={54} ry={7} fill="#E7A547" opacity={0.65} />
      <rect x={34} y={86} width={52} height={5} rx={2} fill="#DDAE5F" stroke={INK} strokeWidth={1.2} />
      <rect x={30} y={81} width={60} height={6} rx={2} fill="#F5DCA0" stroke={INK} strokeWidth={1.4} />
      <rect x={32} y={56} width={56} height={26} fill="#FFF6DB" stroke={INK} strokeWidth={1.8} />
      {[38, 52, 66, 78].map((x) => (
        <rect key={x} x={x} y={60} width={7} height={20} rx={2} fill="#fff" stroke={INK} strokeWidth={1.1} />
      ))}
      <rect x={29} y={50} width={62} height={7} rx={2} fill="#FFE08A" stroke={INK} strokeWidth={1.5} />
      <path d="M26 50 L60 28 L94 50Z" fill="#F2B90F" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={60} cy={43} r={7} fill="#FFE08A" stroke={INK} strokeWidth={1.3} />
      <text x={60} y={46.5} textAnchor="middle" fontSize={9} fontWeight={900} fill="#7A4B22" fontFamily="Baloo Bhaijaan 2, Cairo, sans-serif">ج</text>
      <rect x={55} y={68} width={10} height={13} rx={2} fill="#8E6BF2" stroke={INK} strokeWidth={1.2} />
      <rect x={59} y={19} width={2.4} height={9} fill={INK} />
      <path d="M61.4 19 L74 22.5 L61.4 26Z" fill="#E8453C" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
    </svg>
  );
}

/* Mini hero scene used by the menu */
export function HeroScene({ className = '' }: { className?: string }) {
  return <CityIllustration className={className} />;
}
