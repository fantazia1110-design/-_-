import { useEffect, useState } from 'react';
import { Character } from '../art/Characters';
import { Card, IconButton, useStage } from '../ui/kit';
import { BOT_LEVELS } from '../game/modes';
import type { GameMode } from '../game/modes';
import { isMultiplayerConfigured } from '../net/multiplayer';
import type { CharId } from '../game/data';
import { sfx } from '../game/sfx';

function ModeCard({
  mode, title, subtitle, icon, characters, tint, badge, bullets, onPick, delay,
}: {
  mode: GameMode;
  title: string;
  subtitle: string;
  icon: string;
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
      className="a-pop group relative flex w-full flex-col items-center gap-2 overflow-hidden rounded-[30px] border-[4px] border-white/25 p-4 text-center text-white shadow-[0_10px_0_rgba(30,10,90,.55),0_18px_30px_rgba(0,0,0,.35)] transition-transform duration-200 hover:-translate-y-1.5 hover:border-white/50 active:translate-y-0"
      style={{ background: `linear-gradient(165deg, ${tint[0]}, ${tint[1]})`, animationDelay: `${delay}ms` }}
    >
      {/* لمعان علوي */}
      <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/15" />
      <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-white/40" />

      {badge && (
        <span
          className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-[0_2px_0_rgba(0,0,0,.25)]"
          style={{ background: badge.tone === 'ok' ? '#1c9a49' : '#8a6d1f', color: '#fff' }}
        >
          {badge.text}
        </span>
      )}

      <span
        className="a-float-sm grid h-[70px] w-[70px] place-items-center rounded-2xl text-[34px] shadow-[0_6px_0_rgba(0,0,0,.25)]"
        style={{ background: 'rgba(255,255,255,.18)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.35), 0 6px 0 rgba(0,0,0,.22)' }}
      >
        {icon}
      </span>

      <h3 className="font-display text-[26px] font-extrabold leading-tight drop-shadow-[0_2px_0_rgba(0,0,0,.35)]">{title}</h3>
      <p className="text-[13px] font-extrabold leading-snug text-white/85">{subtitle}</p>

      <ul className="flex w-full flex-col gap-1 text-right">
        {bullets.map((b) => (
          <li key={b} className="flex items-center gap-1.5 rounded-xl bg-black/20 px-2 py-1 text-[11.5px] font-bold text-white/90">
            <span className="text-[10px]">◆</span>{b}
          </li>
        ))}
      </ul>

      <div className="mt-1 flex items-end justify-center gap-0.5">
        {characters.map((c, i) => (
          <span key={c} style={{ transform: `rotate(${i % 2 ? 4 : -4}deg)` }}>
            <Character id={c} mood={i % 2 ? 'cheer' : 'idle'} size={44} />
          </span>
        ))}
      </div>

      <span className="shine relative mt-1 w-full overflow-hidden rounded-xl bg-[#FFC928] py-1.5 font-display text-[17px] font-extrabold text-[#3a2200] shadow-[0_4px_0_#b27400]">
        <span className="relative z-10">يلا نختار ◀</span>
      </span>
    </button>
  );
}

export function Modes({ onBack, onPick }: { onBack: () => void; onPick: (m: GameMode) => void }) {
  const short = useStage().h < 470;
  const [tick, setTick] = useState(0);
  const onlineReady = isMultiplayerConfigured();
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      {/* نجوم الخلفية */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[[6, 14], [88, 18], [16, 78], [80, 72], [46, 8], [60, 88]].map(([x, y], i) => (
          <span key={i} className="a-twinkle absolute text-xl" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.45}s` }}>✨</span>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1120px] flex-col gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <div className="min-w-0">
            <h2 className={`font-display font-extrabold leading-none text-[#FFD23F] drop-shadow-[0_3px_0_#7a1fb3] ${short ? 'text-[30px]' : 'text-[38px] sm:text-[44px]'}`}>اختار نمط اللعب</h2>
            <p className="text-[12px] font-extrabold text-white/75 sm:text-sm">بنك الحظ 2027 — ثلاث طرق للعب على نفس اللوحة والقواعد</p>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ModeCard
            mode="online"
            title="أونلاين"
            subtitle="غرفة خاصة بكود — العب مع أصحابك من أي مكان"
            icon="🌐"
            characters={['karim', 'mona']}
            tint={['#3f7cf0', '#1b3fa0']}
            badge={onlineReady ? { text: 'خادم مكوّن', tone: 'ok' } : { text: 'يحتاج خادم', tone: 'warn' }}
            bullets={['غرفة بكود فريد 6 حروف', '2 – 4 لاعبين + بوتات للفراغ', 'مزامنة النرد والفلوس والعقارات']}
            onPick={onPick}
            delay={0}
          />
          <ModeCard
            mode="bots"
            title="ضد الكمبيوتر"
            subtitle="بدون إنترنت — تحدّى ذكاء اصطناعي بثلاث مستويات"
            icon="🤖"
            characters={tick % 2 ? ['layla', 'youssef'] : ['youssef', 'layla']}
            tint={['#7a4be0', '#4a22c4']}
            badge={{ text: 'أوفلاين', tone: 'ok' }}
            bullets={['من 1 إلى 3 لاعبين كمبيوتر', 'سهل / متوسط / صعب', 'بيزايد وبيشتري وبيبني لوحده']}
            onPick={onPick}
            delay={90}
          />
          <ModeCard
            mode="local"
            title="لاعبين على نفس الجهاز"
            subtitle="مرّر الموبايل — كل واحد بيلعب دوره بالتبادل"
            icon="👥"
            characters={['mona', 'karim']}
            tint={['#2aa86a', '#127a45']}
            badge={{ text: 'أوفلاين', tone: 'ok' }}
            bullets={['من 2 إلى 4 لاعبين', 'أدوار متتابعة على نفس الشاشة', 'اسم وشخصية صاحب الدور ظاهرين']}
            onPick={onPick}
            delay={180}
          />
        </div>

        <Card tone="glass" className="flex items-center gap-3 p-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#FFC928] text-[22px] text-[#3a2200]">💡</span>
          <p className="text-[12.5px] font-extrabold leading-snug text-white/85">
            {onlineReady
              ? 'خادم المباريات مكوّن — افتح شاشة الأونلاين واعمل غرفة أو انضم بكود.'
              : 'الأونلاين محتاج خادم مباريات (WebSocket) — اللعبة منشورة على GitHub Pages وهي استضافة ثابتة لا تشغّل خوادم. تقدر تجهّز الواجهة وتشوف المتطلبات من شاشة الأونلاين، أو تلعب أوفلاين فورًا.'}
          </p>
        </Card>

        <p className="pb-1 text-center text-[11px] font-bold text-white/45">
          {isMultiplayerConfigured() ? 'الخادم مربوط عبر VITE_MULTIPLAYER_URL' : 'الوضعان الأوفلاين يعملان بدون إنترنت بالكامل'} · {BOT_LEVELS.length} مستويات ذكاء
        </p>
      </div>
    </div>
  );
}
