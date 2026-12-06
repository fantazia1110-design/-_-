/**
 * خلفية 3D كرتوني مشرقة: سما + شمس + سحاب + كثبان + جرين + نيل، وأهرامات ونخل على الشاشات الكبيرة.
 * مصمتة بالكامل (مفيش شفافية)، وبتبني نفسها على أي مقاس:
 * · السما بتتدرّج بالـCSS وبتغطي كل الشاشة
 * · الشمس والسحاب مثبتين فوق في الأركان، فمش بيزحموا الكروت والكلام
 * · الأرض شريط سفلي هادي؛ الأهرامات والنخل بيظهروا من 768px وطالع عشان مايبقوش أشكال مقطوعة على الموبايل
 */
import type { CSSProperties } from 'react';

const OUT = '#2a1470';

function Cloud({ style }: { style: CSSProperties }) {
  return (
    <svg aria-hidden className="absolute" style={style} viewBox="0 0 200 100">
      <g fill="#ffffff" stroke={OUT} strokeWidth="5" strokeLinejoin="round">
        <path d="M30 84a26 26 0 0 1 3-52 34 34 0 0 1 43-18 42 42 0 0 1 74-4 30 30 0 0 1 44 18 26 26 0 0 1-3 56z" />
      </g>
      <path d="M46 74a16 16 0 0 1 6-30 22 22 0 0 1 20-6" fill="none" stroke="#d8f0ff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function Palm({ className, style }: { className?: string; style: CSSProperties }) {
  return (
    <svg aria-hidden className={className} style={style} viewBox="0 0 200 260">
      <g stroke={OUT} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M92 258c4-70 10-140 22-196l22 6c-14 56-18 126-16 190z" fill="#c98a45" />
        <g fill="#35b558">
          <path d="M136 62C100 16 44 26 20 60c38-16 76-14 116 2z" />
          <path d="M136 62c36-52 96-42 116-2-38-20-78-18-116 2z" />
          <path d="M136 62c-8-40-10-84 4-104 12 34 14 70 12 104z" />
          <path d="M136 62c30-28 74-46 104-40-30 20-64 34-104 40z" />
          <path d="M136 62c-30-28-74-46-104-40 30 20 64 34 104 40z" />
        </g>
        <circle cx="136" cy="60" r="10" fill="#8a5a2b" />
      </g>
    </svg>
  );
}

function Pyramids({ className, style }: { className?: string; style: CSSProperties }) {
  return (
    <svg aria-hidden className={className} style={style} viewBox="0 0 440 170">
      <g stroke={OUT} strokeWidth="5" strokeLinejoin="round">
        <path d="M78 152 118 74l40 78z" fill="#e5a13f" />
        <path d="M118 74l40 78h-20z" fill="#b8742a" />
        <path d="M186 152 248 26l62 126z" fill="#f0b455" />
        <path d="M248 26l62 126h-30z" fill="#bd7a2c" />
        <path d="M310 152 344 92l34 60z" fill="#e5a13f" />
        <path d="M344 92l34 60h-17z" fill="#b8742a" />
      </g>
    </svg>
  );
}

export function CartoonBackdrop({ pyramids = 'center' }: { pyramids?: 'center' | 'side' } = {}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
      style={{ background: 'linear-gradient(180deg,#1a0633 0%,#26104c 34%,#341566 64%,#47208a 100%)' }}
    >
      {/* شمس */}
      <svg className="absolute" style={{ left: '-7%', top: '-9%', width: 'min(30vw,200px)' }} viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="68" fill="#ffd21f" stroke={OUT} strokeWidth="6" />
        <circle cx="78" cy="78" r="18" fill="#fff0a8" opacity=".85" />
      </svg>

      {/* سحاب في الأركان */}
      <Cloud style={{ left: '4%', top: '6%', width: 'min(24vw,140px)' }} />
      <Cloud style={{ right: '5%', top: '2%', width: 'min(19vw,112px)' }} />
      <Cloud style={{ left: '56%', top: '16%', width: 'min(14vw,86px)' }} />

      {/* الأرض */}
      <div className="absolute inset-x-0 bottom-0" style={{ height: 'min(30vh,250px)' }}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 320" preserveAspectRatio="none">
          <path d="M0 92c220-44 420 22 660-8s420-70 640-38 220 44 300 36v238H0z" fill="#3d2070" />
          <path d="M0 136c260-40 430 20 700-10s420-44 620-22 200 32 280 24v192H0z" fill="#4a2782" />
          <path d="M0 214c220-30 420 18 660 6s440-34 640-14 220 22 300 18v96H0z" fill="#22694a" />
          <path d="M0 262c240-22 420 14 680 6s420-22 620-10 220 14 300 12v50H0z" fill="#5f3bb0" />
          <g stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity=".85">
            <path d="M140 292h120M420 300h150M980 288h140M1340 298h120" />
          </g>
        </svg>
        <Pyramids
          className="absolute hidden md:block"
          style={pyramids === 'side'
            ? { width: 'min(22vw,280px)', left: '2%', bottom: '30%' }
            : { width: 'min(40vw,380px)', left: '50%', bottom: '30%', transform: 'translateX(-50%)' }}
        />
        <Palm className="absolute hidden md:block" style={{ width: 'min(11vw,84px)', left: '2%', bottom: '20%' }} />
        <Palm className="absolute hidden md:block" style={{ width: 'min(11vw,84px)', right: '2%', bottom: '20%', transform: 'scaleX(-1)' }} />
      </div>
    </div>
  );
}
