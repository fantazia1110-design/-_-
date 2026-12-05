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


/** مطرقة: المزاد */
export const IconHammer = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <g transform="rotate(38 34 40)">
      <rect x="29" y="24" width="10" height="32" rx="5" fill={P.gold3} />
      <rect x="29" y="24" width="10" height="30" rx="5" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="1.6" />
    </g>
    <rect x="10" y="12" width="36" height="15" rx="6" fill={P.navy3} transform="translate(0 3)" />
    <rect x="10" y="10" width="36" height="15" rx="6" fill="url(#oi-navy)" stroke={P.navy3} strokeWidth="2" />
    <ellipse cx="24" cy="14" rx="9" ry="3" fill="#fff" opacity=".45" />
  </Svg>
);

/** سهمان دائريان: العب تاني */
export const IconRepeat = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M15 30a17 17 0 0 1 28-12" fill="none" stroke={P.navy3} strokeWidth="9" strokeLinecap="round" transform="translate(0 2)" />
    <path d="M49 34a17 17 0 0 1-28 12" fill="none" stroke={P.navy3} strokeWidth="9" strokeLinecap="round" transform="translate(0 2)" />
    <path d="M15 30a17 17 0 0 1 28-12" fill="none" stroke="url(#oi-navy)" strokeWidth="7" strokeLinecap="round" />
    <path d="M49 34a17 17 0 0 1-28 12" fill="none" stroke="url(#oi-navy)" strokeWidth="7" strokeLinecap="round" />
    <path d="M41 10l9 8-11 5z" fill={P.gold2} stroke="#B87400" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M23 54l-9-8 11-5z" fill={P.gold2} stroke="#B87400" strokeWidth="1.5" strokeLinejoin="round" />
  </Svg>
);

/** بيت: القائمة */
export const IconHome = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M32 7 57 28v27a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V28z" fill="#B87400" transform="translate(0 3)" />
    <path d="M32 7 57 28v27a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V28z" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2.2" />
    <rect x="26" y="33" width="12" height="20" rx="2.5" fill={P.navy2} />
    <ellipse cx="22" cy="22" rx="9" ry="4" fill="#fff" opacity=".5" transform="rotate(-35 22 22)" />
  </Svg>
);

/** فلوس: اشتري كاش */
export const IconCash = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <rect x="5" y="17" width="54" height="31" rx="7" fill="#0f6a2d" transform="translate(0 3)" />
    <rect x="5" y="15" width="54" height="31" rx="7" fill="url(#oi-green)" stroke="#0f6a2d" strokeWidth="2.2" />
    <circle cx="32" cy="30" r="9" fill="none" stroke="#fff" strokeWidth="3.2" opacity=".92" />
    <circle cx="32" cy="30" r="3.6" fill="#fff" opacity=".92" />
    <rect x="11" y="21" width="7" height="4" rx="2" fill="#fff" opacity=".6" />
    <rect x="46" y="37" width="7" height="4" rx="2" fill="#fff" opacity=".6" />
  </Svg>
);

/** بناء: ابنِ */
export const IconBuild = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    {[[8, 41, 23], [33, 41, 23], [20, 27, 24], [10, 13, 20]].map(([x, y, w], i) => (
      <g key={i}>
        <rect x={x} y={y} width={w} height="13" rx="3" fill="#B87400" transform="translate(0 3)" />
        <rect x={x} y={y} width={w} height="13" rx="3" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="1.8" />
      </g>
    ))}
    <rect x="42" y="13" width="10" height="13" rx="3" fill="url(#oi-navy)" stroke={P.navy3} strokeWidth="1.8" />
  </Svg>
);

/** بنك */
export const IconBank = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M32 7 58 22H6z" fill="url(#oi-gold)" stroke="#B87400" strokeWidth="2.2" strokeLinejoin="round" />
    <rect x="8" y="24" width="48" height="6" rx="3" fill={P.gold2} stroke="#B87400" strokeWidth="1.6" />
    {[13, 25, 37, 47].map((x) => <rect key={x} x={x} y="32" width="6" height="18" rx="2.5" fill="url(#oi-navy)" stroke={P.navy3} strokeWidth="1.4" />)}
    <rect x="7" y="52" width="50" height="7" rx="3.5" fill={P.gold2} stroke="#B87400" strokeWidth="1.8" />
  </Svg>
);

/** تداول: سهمان متبادلان */
export const IconTrade = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M12 24h30" fill="none" stroke={P.navy3} strokeWidth="9" strokeLinecap="round" transform="translate(0 2)" />
    <path d="M52 40H22" fill="none" stroke={P.navy3} strokeWidth="9" strokeLinecap="round" transform="translate(0 2)" />
    <path d="M12 24h30" fill="none" stroke="url(#oi-gold)" strokeWidth="7" strokeLinecap="round" />
    <path d="M52 40H22" fill="none" stroke="url(#oi-green)" strokeWidth="7" strokeLinecap="round" />
    <path d="M46 15l9 9-9 9z" fill={P.gold2} stroke="#B87400" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M18 31l-9 9 9 9z" fill={P.green1} stroke="#0f6a2d" strokeWidth="1.5" strokeLinejoin="round" />
  </Svg>
);


/** تحذير: مثلث تحذير أحمر بعلامة تعجب — بديل الإيموجي ⚠️ اللي بيطلع مربع فاضي */
export const IconWarn = ({ size = 28, label }: IP) => (
  <Svg size={size} label={label}>
    <path d="M32 9 58 55H6z" fill="#7a0710" transform="translate(0 2.5)" />
    <path d="M32 9 58 55H6z" fill="url(#oi-gold)" stroke="#7a0710" strokeWidth="3" strokeLinejoin="round" />
    <rect x="29.4" y="24" width="5.2" height="15" rx="2.6" fill="#7a0710" />
    <circle cx="32" cy="45.5" r="3.2" fill="#7a0710" />
  </Svg>
);

export type OnlineIconName = 'profile' | 'friends' | 'online' | 'room' | 'coin' | 'level' | 'crown' | 'gift' | 'tasks' | 'map' | 'users' | 'settings' | 'bot' | 'copy' | 'edit' | 'check' | 'dice' | 'hammer' | 'repeat' | 'home' | 'cash' | 'build' | 'bank' | 'trade' | 'warn';
const MAP = { profile: IconProfile, friends: IconFriends, online: IconOnline, room: IconRoom, coin: IconCoin, level: IconLevel, crown: IconCrown, gift: IconGift, tasks: IconTasks, map: IconMap, users: IconUsers, settings: IconSettings, bot: IconBot, copy: IconCopy, edit: IconEdit, check: IconCheck, dice: IconDice, hammer: IconHammer, repeat: IconRepeat, home: IconHome, cash: IconCash, build: IconBuild, bank: IconBank, trade: IconTrade, warn: IconWarn };
export function OIcon({ name, size, label }: { name: OnlineIconName; size?: number; label?: string }) {
  const C = MAP[name];
  return <C size={size} label={label} />;
}

/* =========================================================================
   Glyph — أيقونات مسطّحة بسيطة (24×24) بلون النص الحالي.
   للصفوف والأزرار اللي كانت بتستخدم إيموجي: الإيموجي بتطلع مربع فاضي على
   أجهزة مالهاش خط إيموجي كامل، والأيقونة المسطّحة بتترسم في كل مكان.
   ========================================================================= */
export type GlyphName =
  | 'volume' | 'sliders' | 'bell' | 'city' | 'dice' | 'receipt' | 'chart' | 'coin'
  | 'handshake' | 'shield' | 'bolt' | 'gamepad' | 'hammer' | 'home' | 'repeat'
  | 'cash' | 'build' | 'trade' | 'map' | 'users' | 'bot' | 'globe' | 'book' | 'gear'
  | 'sound' | 'music' | 'close' | 'check' | 'pin' | 'star' | 'clock' | 'lock' | 'search' | 'swords' | 'shuffle';

const G: Record<GlyphName, ReactNode> = {
  volume: <><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  sound: <><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  music: <><circle cx="7" cy="17" r="3" /><circle cx="17" cy="15" r="3" /><path d="M10 17V7l10-2v10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  sliders: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></>,
  bell: <><path d="M12 4a5.5 5.5 0 0 1 5.5 5.5v3.2l1.5 3.3H5l1.5-3.3V9.5A5.5 5.5 0 0 1 12 4z" /><path d="M10 19.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  city: <><path d="M4 20V9l5-3v14M9 20V11l6-2v11M15 20v-7l5 2v5z" /><path d="M2 20h20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  dice: <><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="9" cy="9" r="1.5" fill="currentColor" /><circle cx="15" cy="9" r="1.5" fill="currentColor" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><circle cx="9" cy="15" r="1.5" fill="currentColor" /><circle cx="15" cy="15" r="1.5" fill="currentColor" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></>,
  chart: <><path d="M4 19h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M7 19v-6M12 19V6M17 19v-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>,
  coin: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v10M9.5 9.6c0-1.5 5-1.5 5 .5s-5 1-5 3 5 1.6 5 .2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
  handshake: <><path d="M2 12l4-4 4 3 2-2 2 2 4-3 4 4-6 6-4-3-4 3z" /></>,
  shield: <><path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z" /><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
  bolt: <><path d="M13 2 5 14h6l-1 8 9-13h-6z" /></>,
  gamepad: <><rect x="2.5" y="7" width="19" height="10" rx="5" /><path d="M7 10v4M5 12h4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><circle cx="16" cy="11" r="1.3" fill="#00000055" /><circle cx="18.5" cy="13.5" r="1.3" fill="#00000055" /></>,
  hammer: <><path d="M3.5 8.5 8 4l4 4-4.5 4.5z" /><path d="M11 10l8 8-2 2-8-8z" /></>,
  home: <><path d="M12 3 3 11h2.5v9h5v-5h3v5h5v-9H21z" /></>,
  repeat: <><path d="M4 12a8 8 0 0 1 13.6-5.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M20 12a8 8 0 0 1-13.6 5.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M18 3v4h-4zM6 21v-4h4z" /></>,
  cash: <><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="6" cy="12" r="1.1" fill="#00000055" /><circle cx="18" cy="12" r="1.1" fill="#00000055" /></>,
  build: <><path d="M3 20V9l6-3v14M9 20V7l6-2v15M15 20v-6l6 2v4z" /></>,
  trade: <><path d="M3 9h14l-3-3M21 15H7l3 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>,
  map: <><path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 7z" /><path d="M9 4v13M15 7v12.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></>,
  users: <><circle cx="9" cy="9" r="3.2" /><path d="M3 19c0-3.3 2.7-5.2 6-5.2s6 1.9 6 5.2z" /><circle cx="17" cy="8" r="2.4" /><path d="M15.5 13.6c3 .3 5 2.2 5 5.4h-4" /></>,
  bot: <><rect x="4" y="8" width="16" height="11" rx="3.5" /><path d="M12 4v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="9" cy="13" r="1.5" fill="#00000055" /><circle cx="15" cy="13" r="1.5" fill="#00000055" /><path d="M9.5 16.5h5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
  globe: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" fill="none" stroke="currentColor" strokeWidth="1.6" /></>,
  book: <><path d="M12 6.1C10.6 4.8 8.6 4.2 6 4.2H3.6v13.4H6c2.6 0 4.6.6 6 1.9 1.4-1.3 3.4-1.9 6-1.9h2.4V4.2H18c-2.6 0-4.6.6-6 1.9z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /><path d="M12 6.3v13.2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></>,
  gear: <><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 2.5l1.6 2.6 3-.5.6 3 2.8 1.3-1.4 2.7 1.4 2.7-2.8 1.3-.6 3-3-.5L12 21.5l-1.6-2.6-3 .5-.6-3-2.8-1.3 1.4-2.7-1.4-2.7 2.8-1.3.6-3 3 .5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></>,
  swords: <><path d="M10 52 44 16" stroke="#7a0710" strokeWidth="9" strokeLinecap="round" fill="none" /><path d="M10 52 44 16" stroke="#f0b429" strokeWidth="5" strokeLinecap="round" fill="none" /><path d="M54 52 20 16" stroke="#7a0710" strokeWidth="9" strokeLinecap="round" fill="none" /><path d="M54 52 20 16" stroke="#f0b429" strokeWidth="5" strokeLinecap="round" fill="none" /><circle cx="32" cy="34" r="3.6" fill="#c4101f" /></>,
  shuffle: <><path d="M4 8h4l12 8h6" fill="none" stroke="#0e6fb8" strokeWidth="2.8" strokeLinecap="round" /><path d="M4 16h4l12-8h6" fill="none" stroke="#f0b429" strokeWidth="2.8" strokeLinecap="round" /><path d="M22 4l4 4-4 4" fill="none" stroke="#0e6fb8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M22 12l4 4-4 4" fill="none" stroke="#f0b429" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></>,
  close: <><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></>,
  check: <><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></>,
  pin: <><path d="M12 2.5a6.5 6.5 0 0 1 6.5 6.5c0 4.8-6.5 12.5-6.5 12.5S5.5 13.8 5.5 9A6.5 6.5 0 0 1 12 2.5z" /><circle cx="12" cy="9" r="2.4" fill="#00000055" /></>,
  star: <><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.3-5.7-3.1-5.7 3.1 1.2-6.3L2.8 9.5l6.4-.8z" /></>,
  clock: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7v5.4l3.6 2.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M15.4 15.4L21 21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></>,
  lock: <><rect x="4.5" y="10" width="15" height="10.5" rx="2.5" /><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
};

export function Glyph({ name, size = 20, className = '' }: { name: GlyphName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className} style={{ display: 'inline-block', flexShrink: 0 }}>
      {G[name]}
    </svg>
  );
}
