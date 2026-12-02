/**
 * أعلام الدول العربية الـ22 — رسم SVG داخلي بالكامل.
 * لا روابط خارجية · لا رموز ISO في الواجهة · يعمل بدون خطوط إيموجي.
 * كل علم بنسبة 3:2 داخل viewBox 60×40.
 */
import type { ReactNode } from 'react';

/* ---------- أدوات مساعدة ---------- */
function starPath(cx: number, cy: number, r: number, points = 5, inner = 0.42): string {
  const step = Math.PI / points;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = -Math.PI / 2 + i * step;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`;
  }
  return d + 'Z';
}

const Star = ({ cx, cy, r, fill = '#fff', points = 5, inner }: { cx: number; cy: number; r: number; fill?: string; points?: number; inner?: number }) => (
  <path d={starPath(cx, cy, r, points, inner)} fill={fill} />
);

/** هلال بسيط (دائرة كبيرة ناقصة دائرة صغيرة) */
const Crescent = ({ cx, cy, r, fill = '#fff', tilt = 0 }: { cx: number; cy: number; r: number; fill?: string; tilt?: number }) => (
  <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
    <path d={`M${cx} ${cy - r}A${r} ${r} 0 1 0 ${cx} ${cy + r}A${r * 0.82} ${r * 0.82} 0 1 1 ${cx} ${cy - r}Z`} fill={fill} />
  </g>
);

/* ---------- الأعلام ---------- */
const BAND = (y: number, fill: string) => <rect x="0" y={y} width="60" height="13.34" fill={fill} />;

const SIGNS: Record<string, ReactNode> = {
  eg: (
    <>
      {BAND(0, '#CE1126')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#000000')}
      {/* نسر صلاح الدين — مبسّط */}
      <path d="M30 17.2l3.4 3.2-1.3.6.9 3.2-3-1.6-3 1.6.9-3.2-1.3-.6z" fill="#C09300" />
    </>
  ),
  giza: (
    <>
      <rect width="60" height="40" fill="#E9C46A" />
      <rect y="30" width="60" height="10" fill="#B98A2F" />
      {/* أهرامات الجيزة */}
      <path d="M8 30l9-13 9 13z" fill="#8C6A1F" />
      <path d="M22 30l11-17 11 17z" fill="#7A5B1A" />
      <path d="M40 30l6-9 6 9z" fill="#8C6A1F" />
      <circle cx="51" cy="8" r="4" fill="#FFF3D6" />
    </>
  ),
  cairo: (
    <>
      <rect width="60" height="40" fill="#7FB3D5" />
      <rect y="30" width="60" height="10" fill="#2E5A77" />
      {/* برج القاهرة */}
      <path d="M27 30l1.2-16h3.6l1.2 16z" fill="#1F3A4D" />
      <path d="M26 11h8l-1.5 3h-5z" fill="#1F3A4D" />
      <path d="M24.5 30h11" stroke="#1F3A4D" strokeWidth="2.4" />
      <path d="M10 30v-6h8v6M42 30v-8h9v8" fill="#37637F" />
    </>
  ),
  alex: (
    <>
      <rect width="60" height="40" fill="#1D6FA5" />
      {/* موج البحر */}
      <path d="M0 30q7-5 15 0t15 0 15 0 15 0v10h-60z" fill="#0F4E77" />
      {/* فنار إسكندرية */}
      <path d="M27 30l1-14h4l1 14z" fill="#F4E8CE" />
      <path d="M26 13h8l-1.5 3h-5z" fill="#F4E8CE" />
      <path d="M28.5 8h3v5h-3z" fill="#F4E8CE" />
      <circle cx="30" cy="6.5" r="2.2" fill="#FFD75E" />
    </>
  ),
  saeed: (
    <>
      <rect width="60" height="40" fill="#C96F2E" />
      <rect y="31" width="60" height="9" fill="#8F4A17" />
      {/* أعمدة الكرنك */}
      <path d="M12 31v-15h5v15zM23 31v-15h5v15zM34 31v-15h5v15z" fill="#F3D9A4" />
      <path d="M11 14h7v3h-7zM22 14h7v3h-7zM33 14h7v3h-7z" fill="#F3D9A4" />
      {/* الشمس */}
      <circle cx="50" cy="9" r="5" fill="#FFE9A8" />
    </>
  ),
  sa: (
    <>
      <rect width="60" height="40" fill="#006C35" />
      {/* الشهادتان + السيف — خطوط رمزية */}
      <path d="M14 15h26M16 18.5h22M18 22h18" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      <path d="M12 28h34M40 26.4l4 1.6-4 1.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  ae: (
    <>
      <rect x="15" width="45" height="13.34" fill="#00732F" />
      <rect x="15" y="13.34" width="45" height="13.33" fill="#FFFFFF" />
      <rect x="15" y="26.67" width="45" height="13.33" fill="#000000" />
      <rect width="15" height="40" fill="#FF0000" />
    </>
  ),
  kw: (
    <>
      {BAND(0, '#007A3D')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#CE1126')}
      <path d="M0 0h15v8.5L0 13.33Z" fill="#000000" />
      <path d="M0 40h15v-8.5L0 26.67Z" fill="#000000" />
    </>
  ),
  qa: (
    <>
      <rect width="60" height="40" fill="#8A1538" />
      <path
        d="M0 0h22v2.2l-4 2.1 4 2.3-4 2.2 4 2.2-4 2.2 4 2.3-4 2.2 4 2.2-4 2.3 4 2.2-4 2.2 4 2.3-4 2.2 4 2.2-4 2.3 4 2.2-4 2.2V40H0Z"
        fill="#FFFFFF"
      />
    </>
  ),
  bh: (
    <>
      <rect width="60" height="40" fill="#CE1126" />
      <path d="M0 0h20l6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5H0Z" fill="#FFFFFF" />
    </>
  ),
  om: (
    <>
      <rect x="15" width="45" height="13.34" fill="#FFFFFF" />
      <rect x="15" y="13.34" width="45" height="13.33" fill="#CE1126" />
      <rect x="15" y="26.67" width="45" height="13.33" fill="#007A3D" />
      <rect width="15" height="40" fill="#CE1126" />
      {/* الشعار — خنجر مبسّط */}
      <path d="M7.5 8l2 6-1 1-1-1.5L6.5 15l-1-1z" fill="#fff" />
      <path d="M4 18h7M3 20.5h9" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  jo: (
    <>
      {BAND(0, '#000000')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#007A3D')}
      <path d="M0 0l24 20L0 40Z" fill="#CE1126" />
      <Star cx={8} cy={20} r={3.6} fill="#fff" points={7} inner={0.5} />
    </>
  ),
  ps: (
    <>
      {BAND(0, '#000000')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#007A3D')}
      <path d="M0 0l26 20L0 40Z" fill="#CE1126" />
    </>
  ),
  lb: (
    <>
      <rect width="60" height="40" fill="#FFFFFF" />
      <rect width="60" height="10" fill="#EE161F" />
      <rect y="30" width="60" height="10" fill="#EE161F" />
      {/* الأرزة — مبسّطة */}
      <path d="M30 11l6 9h-2.6l4 7h-4.2l2.6 5H24.2l2.6-5h-4.2l4-7H24z" fill="#007A3D" />
      <rect x="28.9" y="31" width="2.2" height="4" fill="#7A5230" />
    </>
  ),
  sy: (
    <>
      {BAND(0, '#CE1126')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#000000')}
      <Star cx={22} cy={20} r={3.2} fill="#007A3D" />
      <Star cx={38} cy={20} r={3.2} fill="#007A3D" />
    </>
  ),
  iq: (
    <>
      {BAND(0, '#CE1126')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#000000')}
      <path d="M22 18h16M24 21h12M26 24h8" stroke="#007A3D" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </>
  ),
  ye: (
    <>
      {BAND(0, '#CE1126')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#000000')}
    </>
  ),
  ma: (
    <>
      <rect width="60" height="40" fill="#C1272D" />
      <path d={starPath(30, 20, 8, 5, 0.45)} fill="none" stroke="#006233" strokeWidth="1.6" />
    </>
  ),
  dz: (
    <>
      <rect width="30" height="40" fill="#006233" />
      <rect x="30" width="30" height="40" fill="#FFFFFF" />
      <Crescent cx={30} cy={20} r={9} fill="#D21034" />
      <Star cx={33.5} cy={20} r={4.2} fill="#D21034" />
    </>
  ),
  tn: (
    <>
      <rect width="60" height="40" fill="#E70013" />
      <circle cx="30" cy="20" r="11" fill="#FFFFFF" />
      <Crescent cx={30.6} cy={20} r={6.2} fill="#E70013" />
      <Star cx={33} cy={20} r={3.1} fill="#E70013" />
    </>
  ),
  ly: (
    <>
      <rect width="60" height="13.34" fill="#E70013" />
      <rect y="13.34" width="60" height="13.33" fill="#000000" />
      <rect y="26.67" width="60" height="13.33" fill="#239E46" />
      <Crescent cx={30} cy={20} r={6.4} fill="#FFFFFF" />
      <Star cx={32.6} cy={20} r={3.1} fill="#FFFFFF" />
    </>
  ),
  sd: (
    <>
      {BAND(0, '#D21034')}{BAND(13.33, '#FFFFFF')}{BAND(26.67, '#000000')}
      <path d="M0 0l20 20L0 40Z" fill="#007229" />
    </>
  ),
  mr: (
    <>
      <rect width="60" height="40" fill="#006233" />
      <rect width="60" height="6" fill="#D01C1F" />
      <rect y="34" width="60" height="6" fill="#D01C1F" />
      <Crescent cx={30} cy={19} r={8} fill="#FFC400" />
      <Star cx={30} cy={19} r={4} fill="#FFC400" />
    </>
  ),
  so: (
    <>
      <rect width="60" height="40" fill="#4189DD" />
      <Star cx={30} cy={20} r={9} fill="#FFFFFF" />
    </>
  ),
  dj: (
    <>
      <rect width="60" height="20" fill="#6AB2E7" />
      <rect y="20" width="60" height="20" fill="#12AD2B" />
      <path d="M0 0l24 20L0 40Z" fill="#FFFFFF" />
      <Star cx={8.5} cy={20} r={3.4} fill="#D7141A" />
    </>
  ),
  km: (
    <>
      <rect width="60" height="10" fill="#FFC61E" />
      <rect y="10" width="60" height="10" fill="#FFFFFF" />
      <rect y="20" width="60" height="10" fill="#CE1126" />
      <rect y="30" width="60" height="10" fill="#3A75C4" />
      <path d="M0 0l22 20L0 40Z" fill="#009639" />
      <Crescent cx={9} cy={20} r={5.6} fill="#FFFFFF" />
      <Star cx={13.4} cy={12.6} r={1.5} fill="#FFFFFF" />
      <Star cx={15.4} cy={17.2} r={1.5} fill="#FFFFFF" />
      <Star cx={15.4} cy={22.8} r={1.5} fill="#FFFFFF" />
      <Star cx={13.4} cy={27.4} r={1.5} fill="#FFFFFF" />
    </>
  ),
};

export const FLAG_IDS = Object.keys(SIGNS);

/** علم دولة — يرجع null لو المعرّف غير معروف */
export function Flag({ id, className = '', title }: { id: string; className?: string; title?: string }) {
  const art = SIGNS[id];
  if (!art) return null;
  return (
    <svg
      viewBox="0 0 60 40"
      className={className}
      role="img"
      aria-label={title ?? 'علم الدولة'}
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="60" height="40" fill="#ffffff" />
      {art}
      <rect width="60" height="40" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="1" />
    </svg>
  );
}

/** علم داخل إطار مستدير — الشكل المستخدم في كل الواجهة */
export function FlagBadge({ id, className = '', size = 28, title }: { id: string; className?: string; size?: number; title?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-white shadow-[0_1px_3px_rgba(0,0,0,.28)] ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: Math.round(size * 0.667) }}
    >
      <Flag id={id} className="h-full w-full" title={title} />
    </span>
  );
}
