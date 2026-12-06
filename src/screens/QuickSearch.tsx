import { useEffect, useState } from 'react';
import { Button } from '../ui/kit';
import { Character } from '../art/Characters';
import { CHARS } from '../game/data';
import type { CharId } from '../game/data';
import type { OnlineRoomDoc } from '../online/rooms';
import { countryOf } from '../game/countries';

/** صفحة «بندوّر على لاعب»: رادار متحرك، كارتك قصاد خانة الخصم، عدّاد، نصايح، إلغاء، وكشف الخصم قبل ما المباراة تبدأ. */
const TIPS = [
  'اشتري الأحياء اللي بتكمّل مجموعة الألوان: الإيجار بيتضاعف.',
  'خلّي معاك سيولة كفاية قبل ما تدخل المزاد.',
  'الكروت الأسطورية بتتحفظ في جيبك وتلعبها في الوقت المناسب.',
  'الرهن بيوقف الإيجار على العقار، فاستخدمه في الضيق بس.',
  'المنافس شايف لوحة بنفس القواعد لكن كروته وقراراته بتاعته هو.',
  'لو الشخصية اللي اخترتها واخداها خصمك، هتلاقي لاعب تاني.',
];
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function Fighter({ name, charId, level, you, hidden, color }: { name: string; charId?: string; level?: number; you?: boolean; hidden?: boolean; color?: string }) {
  const c = CHARS.find((x) => x.id === charId);
  const col = color ?? c?.color ?? '#888'; const dark = `color-mix(in srgb, ${col} 62%, black)`;
  return (
    <div className="flex w-[148px] flex-col items-center gap-2 rounded-3xl px-3 pb-4 pt-4 text-white sm:w-[170px]"
      style={{ background: hidden ? 'var(--g-white-007)' : `linear-gradient(160deg, ${col}, ${dark})`, boxShadow: hidden ? '0 0 0 2px var(--g-white-18) inset' : `0 0 0 4px #fff, 0 8px 0 ${dark}`, animation: hidden ? 'qs-breathe 2s ease-in-out infinite' : 'qs-pop .5s cubic-bezier(.2,1.4,.4,1) both' }}>
      <div className="grid h-[122px] place-items-center">
        {hidden
          ? <span className="font-display text-[length:var(--g-fs-64)] font-extrabold leading-none text-white/35" style={{ animation: 'qs-blink 1.4s ease-in-out infinite' }}>؟</span>
          : <Character id={charId as CharId} mood={you ? 'idle' : 'cheer'} size={100} />}
      </div>
      <div className="max-w-full truncate font-display text-[length:var(--g-fs-20)] font-extrabold leading-none">{hidden ? 'بندوّر...' : name}</div>
      <div className="whitespace-nowrap rounded-full bg-black/25 px-2.5 py-0.5 text-[length:var(--g-fs-11)] font-black">{hidden ? 'لاعب مجهول' : `${you ? 'أنت' : 'الخصم'} · مستوى ${level ?? 1}`}</div>
    </div>
  );
}

export function QuickSearch({ room, myUid, onCancel, onEnter }: { room: OnlineRoomDoc; myUid: string; onCancel: () => void; onEnter: () => void }) {
  const [sec, setSec] = useState(0);
  const [tip, setTip] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setSec((x) => x + 1), 1000); return () => window.clearInterval(t); }, []);
  useEffect(() => { const t = window.setInterval(() => setTip((x) => (x + 1) % TIPS.length), 5500); return () => window.clearInterval(t); }, []);
  const me = room.players.find((p) => p.uid === myUid) ?? room.players[0];
  const opp = room.players.find((p) => p.uid !== myUid);
  const found = !!opp && room.players.length >= room.maxPlayers;
  const cfg = room.cfg;
  // لما الخصم يتلاقي نعدّ 3 تنازلي قبل ما المباراة تبدأ (المضيف بيبدأها بعد المهلة دي)
  const [count, setCount] = useState(3);
  useEffect(() => {
    if (!found) { setCount(3); return; }
    const t = window.setInterval(() => setCount((x) => Math.max(0, x - 1)), 1000);
    return () => window.clearInterval(t);
  }, [found]);

  useEffect(() => { if (found && count === 0) { const t = window.setTimeout(onEnter, 700); return () => window.clearTimeout(t); } }, [found, count]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="bg-app scroll-y fixed inset-0 z-[80] overflow-x-hidden" dir="rtl">
      <style>{`
        @keyframes qs-ring { 0% { transform: scale(.25); opacity: .75 } 100% { transform: scale(1); opacity: 0 } }
        @keyframes qs-sweep { to { transform: rotate(360deg) } }
        @keyframes qs-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.03) } }
        @keyframes qs-blink { 0%,100% { opacity: .25 } 50% { opacity: .7 } }
        @keyframes qs-pop { 0% { transform: scale(.6) translateY(20px); opacity: 0 } 100% { transform: none; opacity: 1 } }
        @keyframes qs-tip { 0% { opacity: 0; transform: translateY(6px) } 12%,88% { opacity: 1; transform: none } 100% { opacity: 0 } }
        @keyframes qs-found { 0% { transform: scale(.5); opacity: 0 } 60% { transform: scale(1.12) } 100% { transform: scale(1); opacity: 1 } }
      `}</style>
      <div className="mx-auto flex min-h-full w-full max-w-[520px] flex-col items-center gap-6 px-5 py-8">
        <div className="text-center">
          <h2 className="font-display text-[length:var(--g-fs-28)] font-extrabold leading-none text-[var(--c-gold)]">{found ? 'لقينا لاعب!' : 'بندوّر لك على لاعب'}</h2>
          <p className="mt-2 text-[length:var(--g-fs-12-5)] font-bold text-white/70">{found ? 'ندخل اللوبي نختار الشخصية واللون ونتشاور' : 'من غير كود. أول لاعب يدخل بنبدأ معاه'}</p>
        </div>

        {/* الرادار */}
        <div className="relative grid h-[190px] w-[190px] place-items-center">
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute inset-0 rounded-full" style={{ border: `2px solid ${found ? 'var(--k-3acb6b)' : 'var(--c-gold)'}`, animation: found ? undefined : `qs-ring 3s ease-out ${i}s infinite`, opacity: found ? 0.35 : undefined }} />
          ))}
          {!found && <span className="absolute inset-3 rounded-full" style={{ background: 'conic-gradient(from 0deg, var(--g-rgb-255-210-63-45), var(--g-rgb-255-210-63-00) 35%)', animation: 'qs-sweep 2.2s linear infinite' }} />}
          <span className="absolute inset-10 rounded-full bg-black/30 ring-2 ring-[rgba(245,185,20,0.45)]" />
          <div className="relative text-center">
            {found
              ? <div className="font-display text-[length:var(--g-fs-72)] font-extrabold leading-none text-[var(--k-3acb6b)]" style={{ animation: 'qs-found .5s both' }}>{count > 0 ? count : '▶'}</div>
              : <><div className="font-display text-[length:var(--g-fs-38)] font-extrabold leading-none tabular-nums text-white" dir="ltr">{mmss(sec)}</div><div className="mt-1 text-[length:var(--g-fs-10-5)] font-black text-white/60">وقت البحث</div></>}
          </div>
        </div>

        {/* كارتك قصاد الخصم */}
        <div className="flex items-center justify-center gap-2">
          <Fighter name={me.name} charId={me.charId} level={me.level} color={me.color} you />
          <div className="font-display text-[length:var(--g-fs-34)] font-extrabold text-[var(--c-gold)] drop-shadow-[0_3px_0_var(--k-7a1fb3)]">VS</div>
          {found && opp ? <Fighter name={opp.name} charId={opp.charId} level={opp.level} color={opp.color} /> : <Fighter name="" hidden />}
        </div>

        {cfg && (
          <div className="flex flex-wrap justify-center gap-2 text-[length:var(--g-fs-11-5)] font-black text-white/80">
            {[countryOf(cfg.countryId).nameAr, `${cfg.rounds} جولة`, `${room.maxPlayers} لاعبين`, 'تقسيط ومزادات'].map((t) => <span key={t} className="rounded-full bg-[var(--g-white-12)] px-3 py-1 ring-1 ring-[rgba(245,185,20,0.45)]">{t}</span>)}
          </div>
        )}

        {!found && (
          <>
            <div key={tip} className="min-h-[56px] w-full rounded-2xl bg-[var(--g-white-10)] px-4 py-3 text-center ring-1 ring-[rgba(245,185,20,0.45)]" style={{ animation: 'qs-tip 5.5s ease both' }}>
              <div className="text-[length:var(--g-fs-10-5)] font-black text-[var(--c-gold)]">نصيحة</div>
              <p className="mt-0.5 text-[length:var(--g-fs-13)] font-bold leading-snug text-white">{TIPS[tip]}</p>
            </div>
            {sec >= 45 && <p className="text-center text-[length:var(--g-fs-12)] font-bold text-white/65">لسه مفيش حد متاح دلوقتي. سيب الصفحة مفتوحة وهنبدأ أول ما حد يدخل، أو ألغي وجرب بعدين.</p>}
            <Button variant="primary" size="lg" className="w-full" onClick={onCancel}>إلغاء البحث</Button>
          </>
        )}
      </div>
    </div>
  );
}
