import type { ReactNode } from 'react';

/* =========================================================================
   أيقونات 3D لشاشات الأونلاين — SVG مرسومة بنفس ألوان اللعبة (ذهبي/كحلي/بنفسجي).
   كل أيقونة: جسم متدرّج + حافة سفلية غامقة (عمق) + لمعة بيضاء فوق. مفيش إيموجي.
   ========================================================================= */

const P = { gold1: '#FFE58A', gold2: '#FFC22E', gold3: '#D98A00', navy1: '#4B5BD6', navy2: '#1d2a8a', navy3: '#0f1760', red1: '#FF7A7A', red2: '#D6334A', green1: '#6FE08E', green2: '#1c9a49', white: '#FFF8E8', ink: '#1b1147' };

/** تدرّجات مشتركة. الـ id ثابتة عشان تتكرر بأمان بين الأيقونات. */
function Defs() {
  const g = (id: string, a: string, b: string, c?: string) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={a} />{c && <stop offset=".55" stopColor={b} />}<stop offset="1" stopColor={c ?? b} />
    </linearGradient>
  );
  return (
    <defs>
      {g('oi-gold', P.gold1, P.gold2, P.gold3)}
      {g('oi-navy', P.navy1, P.navy2, P.navy3)}
      {g('oi-red', P.red1, P.red2)}
      {g('oi-green', P.green1, P.green2)}
      {g('oi-cream', '#FFFFFF', P.white)}
      <radialGradient id="oi-shine" cx=".3" cy=".2" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
  );
}

function Svg({ size, children, label }: { size: number; children: ReactNode; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: 'inline-block', flexShrink: 0, filter: 'drop-shadow(0 2px 0 rgba(10,5,50,.35))' }}>
      <Defs />{children}
    </svg>
  );
}
type IP = { size?: number; label?: string };

/** حسابي: شخص ذهبي على دايرة كحلي */
export const IconProfile = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <circle cx="32" cy="34" r="27" fill={P.navy3} /><circle cx="32" cy="31" r="27" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="3" />
    <circle cx="32" cy="24" r="10" fill={P.gold3} /><circle cx="32" cy="22" r="10" fill="url(#oi-gold)" />
    <path d="M13 50c2-10 10-15 19-15s17 5 19 15c-5 5-12 7-19 7s-14-2-19-7z" fill={P.gold3} transform="translate(0 2)" />
    <path d="M13 50c2-10 10-15 19-15s17 5 19 15c-5 5-12 7-19 7s-14-2-19-7z" fill="url(#oi-gold)" />
    <ellipse cx="25" cy="16" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-25 25 16)" />
  </Svg>
);

/** أصحابي: شخصين */
export const IconFriends = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <circle cx="44" cy="22" r="9" fill={P.navy3} transform="translate(0 2)" /><circle cx="44" cy="22" r="9" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="2" />
    <path d="M30 54c0-9 6-15 14-15s14 6 14 15z" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="2" />
    <circle cx="23" cy="25" r="10" fill={P.gold3} transform="translate(0 2)" /><circle cx="23" cy="25" r="10" fill="url(#oi-gold)" />
    <path d="M5 57c0-11 8-18 18-18s18 7 18 18z" fill={P.gold3} transform="translate(0 2)" /><path d="M5 57c0-11 8-18 18-18s18 7 18 18z" fill="url(#oi-gold)" />
    <ellipse cx="19" cy="19" rx="5" ry="3" fill="#fff" opacity=".6" transform="rotate(-25 19 19)" />
  </Svg>
);

/** العب أونلاين: كورة أرض + نرد صغير */
export const IconOnline = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <circle cx="30" cy="34" r="25" fill={P.navy3} /><circle cx="30" cy="31" r="25" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="3" />
    <path d="M5 31h50M30 6c-9 8-9 42 0 50M30 6c9 8 9 42 0 50M9 18c14 5 28 5 42 0M9 44c14-5 28-5 42 0" fill="none" stroke={P.gold1} strokeWidth="2" opacity=".8" />
    <rect x="36" y="34" width="24" height="24" rx="6" fill={P.gold3} transform="translate(0 2)" /><rect x="36" y="34" width="24" height="24" rx="6" fill="url(#oi-cream)" stroke={P.gold2} strokeWidth="2.5" />
    {[[42, 40], [54, 52], [48, 46]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill={P.ink} />)}
    <ellipse cx="20" cy="14" rx="9" ry="4" fill="#fff" opacity=".35" transform="rotate(-25 20 14)" />
  </Svg>
);

/** غرفة: باب كحلي بمقبض ذهبي */
export const IconRoom = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M12 58V12a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v46z" fill={P.navy3} transform="translate(0 2)" />
    <path d="M12 58V12a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v46z" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="3" />
    <rect x="19" y="15" width="14" height="18" rx="3" fill={P.navy3} opacity=".55" /><rect x="19" y="38" width="14" height="14" rx="3" fill={P.navy3} opacity=".55" />
    <circle cx="42" cy="36" r="4.5" fill={P.gold3} transform="translate(0 1.5)" /><circle cx="42" cy="36" r="4.5" fill="url(#oi-gold)" />
    <path d="M50 58h6" stroke={P.gold2} strokeWidth="4" strokeLinecap="round" />
  </Svg>
);

/** عملة ذهبية */
export const IconCoin = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <circle cx="32" cy="36" r="25" fill={P.gold3} /><circle cx="32" cy="32" r="25" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2.5" />
    <circle cx="32" cy="32" r="18" fill="none" stroke="#B87400" strokeWidth="2.5" opacity=".7" />
    <path d="M32 19v26M25 26c0-4 14-4 14 1s-14 4-14 10 14 6 14 1" fill="none" stroke="#9a5f00" strokeWidth="3.5" strokeLinecap="round" />
    <ellipse cx="22" cy="18" rx="9" ry="4.5" fill="#fff" opacity=".6" transform="rotate(-30 22 18)" />
  </Svg>
);

/** مستوى: درع بنجمة */
export const IconLevel = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M32 4 55 12v18c0 14-9 24-23 30C18 54 9 44 9 30V12z" fill={P.navy3} transform="translate(0 3)" />
    <path d="M32 4 55 12v18c0 14-9 24-23 30C18 54 9 44 9 30V12z" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="3" />
    <path d="m32 15 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill={P.gold3} transform="translate(0 1.5)" /><path d="m32 15 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="url(#oi-gold)" />
  </Svg>
);

/** تاج صاحب الغرفة */
export const IconCrown = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M6 22l14 12 12-20 12 20 14-12-5 32H11z" fill={P.gold3} transform="translate(0 3)" />
    <path d="M6 22l14 12 12-20 12 20 14-12-5 32H11z" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="11" y="49" width="42" height="7" rx="3" fill="url(#oi-red)" />
    <circle cx="32" cy="38" r="4" fill="url(#oi-red)" /><circle cx="6" cy="21" r="3.5" fill="url(#oi-cream)" /><circle cx="58" cy="21" r="3.5" fill="url(#oi-cream)" /><circle cx="32" cy="12" r="3.5" fill="url(#oi-cream)" />
  </Svg>
);

/** هدية يومية */
export const IconGift = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="8" y="26" width="48" height="32" rx="5" fill={P.red2} transform="translate(0 2.5)" /><rect x="8" y="26" width="48" height="32" rx="5" fill="url(#oi-red)" />
    <rect x="5" y="17" width="54" height="13" rx="5" fill="url(#oi-red)" stroke={P.red2} strokeWidth="2" />
    <rect x="27" y="17" width="10" height="41" fill="url(#oi-gold)" />
    <path d="M32 17c-6-12-18-10-14-4s14 4 14 4zm0 0c6-12 18-10 14-4s-14 4-14 4z" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2" />
  </Svg>
);

/** مهام: لوح بعلامة صح */
export const IconTasks = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="11" y="9" width="42" height="50" rx="6" fill={P.navy3} transform="translate(0 2.5)" /><rect x="11" y="9" width="42" height="50" rx="6" fill="url(#oi-cream)" stroke={P.navy2} strokeWidth="3" />
    <rect x="21" y="4" width="22" height="11" rx="4" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2" />
    <path d="M19 30l5 5 9-10M19 46l5 5 9-10" fill="none" stroke={P.green2} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M38 30h8M38 46h8" stroke={P.navy2} strokeWidth="4" strokeLinecap="round" />
  </Svg>
);

/** طور/خريطة: دبوس موقع */
export const IconMap = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M32 61C18 44 10 35 10 25a22 22 0 0 1 44 0c0 10-8 19-22 36z" fill={P.red2} transform="translate(0 2.5)" />
    <path d="M32 61C18 44 10 35 10 25a22 22 0 0 1 44 0c0 10-8 19-22 36z" fill="url(#oi-red)" stroke={P.red2} strokeWidth="2" />
    <circle cx="32" cy="25" r="9" fill="url(#oi-cream)" /><ellipse cx="22" cy="14" rx="6" ry="3" fill="#fff" opacity=".5" transform="rotate(-30 22 14)" />
  </Svg>
);

/** لاعبين: 3 دواير */
export const IconUsers = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    {[[16, 40], [48, 40], [32, 24]].map(([x, y], i) => (
      <g key={i}><circle cx={x} cy={y + 2} r="12" fill={P.navy3} /><circle cx={x} cy={y} r="12" fill={i === 2 ? 'url(#oi-gold)' : 'url(#oi-navy)'} stroke={P.gold2} strokeWidth="2.5" /></g>
    ))}
  </Svg>
);

/** إعدادات: ترس */
export const IconSettings = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M27 5h10l2 7 6 3 7-3 5 8-5 5v6l5 5-5 8-7-3-6 3-2 7H27l-2-7-6-3-7 3-5-8 5-5v-6l-5-5 5-8 7 3 6-3z" fill={P.navy3} transform="translate(0 2.5)" />
    <path d="M27 5h10l2 7 6 3 7-3 5 8-5 5v6l5 5-5 8-7-3-6 3-2 7H27l-2-7-6-3-7 3-5-8 5-5v-6l-5-5 5-8 7 3 6-3z" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="32" cy="32" r="9" fill="url(#oi-gold)" />
  </Svg>
);

/** كمبيوتر/بوت */
export const IconBot = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="10" y="18" width="44" height="34" rx="9" fill={P.navy3} transform="translate(0 2.5)" /><rect x="10" y="18" width="44" height="34" rx="9" fill="url(#oi-navy)" stroke={P.gold2} strokeWidth="3" />
    <circle cx="23" cy="34" r="5" fill="url(#oi-gold)" /><circle cx="41" cy="34" r="5" fill="url(#oi-gold)" />
    <path d="M32 18V9" stroke={P.gold2} strokeWidth="3.5" strokeLinecap="round" /><circle cx="32" cy="8" r="4" fill="url(#oi-red)" />
    <path d="M24 44h16" stroke={P.gold1} strokeWidth="3" strokeLinecap="round" />
  </Svg>
);

/** نسخ */
export const IconCopy = ({ size = 20, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="20" y="20" width="34" height="38" rx="6" fill="url(#oi-cream)" stroke={P.navy2} strokeWidth="3.5" />
    <rect x="9" y="6" width="34" height="38" rx="6" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="3.5" />
  </Svg>
);

/** تعديل */
export const IconEdit = ({ size = 20, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M10 54l3-13L41 13l10 10-28 28z" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="3" strokeLinejoin="round" />
    <path d="M41 13l5-5 10 10-5 5z" fill="url(#oi-red)" stroke={P.red2} strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M10 54l3-13 10 10z" fill={P.ink} />
  </Svg>
);

/** صح / جاهز */
export const IconCheck = ({ size = 20, label }: IP) => (
  <Svg size={size} label={label}>
    <circle cx="32" cy="34" r="26" fill={P.green2} /><circle cx="32" cy="31" r="26" fill="url(#oi-green)" stroke="#0f7a35" strokeWidth="3" />
    <path d="M19 32l9 9 17-19" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/** نرد: لعب عشوائي (قريبًا) */
export const IconDice = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="8" y="8" width="48" height="48" rx="11" fill={P.gold3} transform="translate(0 3)" /><rect x="8" y="8" width="48" height="48" rx="11" fill="url(#oi-cream)" stroke={P.gold2} strokeWidth="3" />
    {[[20, 20], [44, 20], [32, 32], [20, 44], [44, 44]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.5" fill={P.ink} />)}
  </Svg>
);

export type OnlineIconName = 'profile' | 'friends' | 'online' | 'room' | 'coin' | 'level' | 'crown' | 'gift' | 'tasks' | 'map' | 'users' | 'settings' | 'bot' | 'copy' | 'edit' | 'check' | 'dice';
const MAP = { profile: IconProfile, friends: IconFriends, online: IconOnline, room: IconRoom, coin: IconCoin, level: IconLevel, crown: IconCrown, gift: IconGift, tasks: IconTasks, map: IconMap, users: IconUsers, settings: IconSettings, bot: IconBot, copy: IconCopy, edit: IconEdit, check: IconCheck, dice: IconDice };
export function OIcon({ name, size, label }: { name: OnlineIconName; size?: number; label?: string }) {
  const C = MAP[name];
  return <C size={size} label={label} />;
}
