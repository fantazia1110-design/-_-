import type { ReactNode } from 'react';

/**
 * عنوان اللوبي الموحّد: نفس ستايل «اختار نمط اللعب» بالحرف —
 * أصفر ذهبي، حد موف غامق حوالين الحروف، وظل 3D تحت.
 * size="lg" للعناوين الرئيسية، size="md" لعناوين الأقسام جوه الكروت.
 */
export function Title3D({ children, size = 'lg', className = '' }: { children: ReactNode; size?: 'lg' | 'md'; className?: string }) {
  const fs = size === 'lg'
    ? 'text-[length:var(--g-fs-26)] sm:text-[length:var(--g-fs-34)]'
    : 'text-[length:var(--g-fs-18)] sm:text-[length:var(--g-fs-20)]';
  return (
    <h2
      className={`font-display ${fs} font-extrabold leading-[1.05] text-[var(--c-gold)] ${className}`}
      style={{ textShadow: '0 3px 0 #7a1fb3, 2px 0 0 #2a1470, -2px 0 0 #2a1470, 0 -2px 0 #2a1470' }}
    >
      {children}
    </h2>
  );
}
