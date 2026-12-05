import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Character } from '../art/Characters';
import { Glyph } from '../art/OnlineIcons';
import { Card, IconButton, useStage } from '../ui/kit';
import { BOT_LEVELS } from '../game/modes';
import type { GameMode } from '../game/modes';
import type { CharId } from '../game/data';
import { sfx } from '../game/sfx';

function ModeCard({
  mode, title, subtitle, icon, characters, tint, badge, bullets, onPick, delay,
}: {
  mode: GameMode;
  title: string;
  subtitle: string;
  icon: ReactNode;
  characters: CharId[];
  tint: [string, string];
  badge: { text: string; tone: 'ok' | 'warn' } | null;
  bullets: string[];
  onPick: (m: GameMode) => void;
  delay: number;
}) {
  return (
    <button
      onClick={() => { sfx.click(); onPick(mode); }}
      className="a-pop group relative flex h-full w-full flex-col items-center gap-2 overflow-hidden rounded-[var(--g-r-30)] border-[4px] border-white/25 p-4 text-center text-white shadow-[0_10px_0_var(--g-rgb-30-10-90-055),0_18px_30px_var(--g-black-35)] transition-transform duration-200 hover:-translate-y-1.5 hover:border-white/50 active:translate-y-0"
      style={{ background: `linear-gradient(165deg, ${tint[0]}, ${tint[1]})`, animationDelay: `${delay}ms` }}
    >
      {/* لمعان علوي */}
      <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[var(--g-white-15)]" />
      <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[var(--g-light-40)]" />

      {badge && (
        <span
          className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[length:var(--g-fs-11)] font-black shadow-[0_2px_0_var(--g-black-25)]"
          style={{ background: badge.tone === 'ok' ? 'var(--c-green)' : 'var(--k-8a6d1f)', color: 'var(--c-white)' }}
        >
          {badge.text}
        </span>
      )}

      <span
        className="a-float-sm grid h-[70px] w-[70px] place-items-center rounded-2xl text-[length:var(--g-fs-34)] shadow-[0_6px_0_var(--g-black-25)]"
        style={{ background: 'var(--g-white-18)', boxShadow: 'inset 0 0 0 2px var(--g-white-35), 0 6px 0 var(--g-black-22)' }}
      >
        {icon}
      </span>

      <h3 className="font-display text-[length:var(--g-fs-26)] font-extrabold leading-tight drop-shadow-[0_2px_0_var(--g-black-35)]">{title}</h3>
      <p className="text-[length:var(--g-fs-13)] font-extrabold leading-snug text-white/85">{subtitle}</p>

      <ul className="flex w-full flex-col gap-1 text-right">
        {bullets.map((b) => (
          <li key={b} className="flex items-center gap-1.5 rounded-xl bg-black/20 px-2 py-1 text-[length:var(--g-fs-11-5)] font-bold text-white/90">
            <span className="text-[length:var(--g-fs-10)]">◆</span>{b}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-end justify-center gap-0.5 pt-1">
        {characters.map((c, i) => (
          <span key={c} style={{ transform: `rotate(${i % 2 ? 4 : -4}deg)` }}>
            <Character id={c} mood={i % 2 ? 'cheer' : 'idle'} size={44} />
          </span>
        ))}
      </div>

      <span className="shine relative mt-1 w-full overflow-hidden rounded-xl bg-[var(--c-gold2)] py-1.5 font-display text-[length:var(--g-fs-17)] font-extrabold text-[var(--c-brown)] shadow-[0_4px_0_var(--k-b27400)]">
        <span className="relative z-10">يلا نختار ◀</span>
      </span>
    </button>
  );
}

export function Modes({ onBack, onPick }: { onBack: () => void; onPick: (m: GameMode) => void }) {
  const short = useStage().h < 470;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      {/* نجوم الخلفية */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[[6, 14], [88, 18], [16, 78], [80, 72], [46, 8], [60, 88]].map(([x, y], i) => (
          <span key={i} className="a-twinkle absolute text-xl" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.45}s` }}><Glyph name="star" size={16} /></span>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1120px] flex-col gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <div className="min-w-0">
            <h2 className={`font-display font-extrabold leading-none text-[var(--c-gold)] drop-shadow-[0_3px_0_var(--k-7a1fb3)] ${short ? 'text-[length:var(--g-fs-30)]' : 'text-[length:var(--g-fs-38)] sm:text-[length:var(--g-fs-44)]'}`}>اختار نمط اللعب</h2>
            <p className="text-[length:var(--g-fs-12)] font-extrabold text-white/75 sm:text-sm">بنك الحظ 2027 — أربع طرق للعب على نفس اللوحة والقواعد</p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ModeCard
            mode="online"
            title="الغرف"
            subtitle="غرفة خاصة بكود — العب مع أصحابك من أي مكان"
            icon={<Glyph name="globe" size={34} />}
            characters={['karim', 'mona']}
            tint={['var(--k-3f7cf0)', 'var(--k-1b3fa0)']}
            badge={{ text: 'غرف بكود', tone: 'ok' }}
            bullets={['غرفة بكود فريد 6 حروف', 'من 2 لـ4 لاعبين + بوتات للفراغ', 'مزامنة النرد والفلوس والعقارات']}
            onPick={onPick}
            delay={0}
          />
          <ModeCard
            mode="quick"
            title="أونلاين"
            subtitle="من غير كود — بندوّر لك على لاعب وتبدأ لوحدها"
            icon={<Glyph name="dice" size={34} />}
            characters={['youssef', 'karim']}
            tint={['var(--k-f08a3f)', 'var(--k-b4501a)']}
            badge={{ text: 'أونلاين', tone: 'ok' }}
            bullets={['بحث سريع بضغطة واحدة', 'لاعبين اتنين على لوحة مصر', 'بتبدأ أول ما لاعب يدخل']}
            onPick={onPick}
            delay={45}
          />
          <ModeCard
            mode="bots"
            title="ضد الكمبيوتر"
            subtitle="بدون إنترنت — تحدّى ذكاء اصطناعي بثلاث مستويات"
            icon={<Glyph name="bot" size={34} />}
            characters={tick % 2 ? ['layla', 'youssef'] : ['youssef', 'layla']}
            tint={['var(--k-7a4be0)', 'var(--k-4a22c4)']}
            badge={{ text: 'أوفلاين', tone: 'ok' }}
            bullets={['من 1 إلى 3 لاعبين كمبيوتر', 'سهل / متوسط / صعب', 'بيزايد وبيشتري وبيبني لوحده']}
            onPick={onPick}
            delay={90}
          />
          <ModeCard
            mode="local"
            title="لاعبين على نفس الجهاز"
            subtitle="مرّر الموبايل — كل واحد بيلعب دوره بالتبادل"
            icon={<Glyph name="users" size={34} />}
            characters={['mona', 'karim']}
            tint={['var(--k-2aa86a)', 'var(--k-127a45)']}
            badge={{ text: 'أوفلاين', tone: 'ok' }}
            bullets={['من 2 إلى 8 لاعبين', 'أدوار متتابعة على نفس الشاشة', 'اسم وشخصية صاحب الدور ظاهرين']}
            onPick={onPick}
            delay={180}
          />
        </div>

        <Card tone="glass" className="flex items-center gap-3 p-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--c-gold2)] text-[length:var(--g-fs-22)] text-[var(--c-brown)]"><Glyph name="bolt" size={22} /></span>
          <p className="text-[length:var(--g-fs-12-5)] font-extrabold leading-snug text-white/85">
            الغرف شغالة: اعمل غرفة وخد كود من 6 حروف وابعته لأصحابك، أو انضم لغرفتهم بالكود، أو ادوس «أونلاين» وهنلاقيلك لاعب.
          </p>
        </Card>

        <p className="pb-1 text-center text-[length:var(--g-fs-11)] font-bold text-white/45">
          الأونلاين (الغرف والغرباء) بيتزامن لحظيًا عبر السحابة · الوضعان الأوفلاين يعملان بدون إنترنت بالكامل · {BOT_LEVELS.length} مستويات ذكاء
        </p>
      </div>
    </div>
  );
}
