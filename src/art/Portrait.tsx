import type { CharId, Mood } from '../game/data';
import { charPortraitSrc } from './Characters';
import { CHAR_FRAME, FRAME_FALLBACK } from './charFraming';

const moodClass: Record<Mood, string> = {
  idle: 'char-idle', cheer: 'char-cheer', win: 'char-win', sad: 'char-sad', wow: 'char-wow', lose: 'char-lose',
};

/**
 * بورتريه الشخصية بإطار واحد لكل اللعبة.
 * face = مربع مقصوص حوالين الوش بنفس النسبة لكل الشخصيات (أفاتار/توكن/بادج).
 * bust = الصورة كاملة زي ما هي (كروت الاختيار والمنيو) — من غير أي قص.
 * مفيش أصول جديدة: نفس ملفات webp اللي كانت موجودة.
 */
export function Portrait({
  id, size = 40, mood = 'idle', still = true, crop = 'face', className = '',
}: { id: CharId; size?: number; mood?: Mood; still?: boolean; crop?: 'face' | 'bust'; className?: string }) {
  const f = CHAR_FRAME[id] ?? FRAME_FALLBACK;
  const anim = still ? '' : moodClass[mood];

  if (crop === 'bust') {
    return (
      <span
        className={`relative block overflow-visible ${anim} ${className}`}
        style={{ width: size, height: size * (140 / 120) }}
      >
        <img
          src={charPortraitSrc(id, mood)}
          alt=""
          aria-hidden
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </span>
    );
  }

  const left = f.cx - f.side / 2;
  const top = f.cy - f.side / 2;
  return (
    <span
      className={`relative block overflow-hidden ${anim} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={charPortraitSrc(id, mood)}
        alt=""
        aria-hidden
        draggable={false}
        style={{
          position: 'absolute', left: 0, top: 0,
          width: `${(f.w / f.side) * 100}%`, height: 'auto', maxWidth: 'none',
          transform: `translate(${-(left / f.w) * 100}%, ${-(top / f.h) * 100}%)`,
        }}
      />
    </span>
  );
}
