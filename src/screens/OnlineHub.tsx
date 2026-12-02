import { rememberedRoom, forgetRoom } from '../online/resume';
import { useEffect, useState } from 'react';
import { Button, Card, Chip, IconButton, ProgressBar } from '../ui/kit';
import { CHARS } from '../game/data';
import type { CharId } from '../game/data';
import type { SeatConfig, BotLevel } from '../game/modes';
import { auth } from '../online/firebase';
import { COUNTRIES, countryOf } from '../game/countries';
import { useOnline, providerEnabled, PRIZES, DAILY_CYCLE, TASKS, xpForLevel, taskStateFor, taskProgress, social, rooms } from '../online';
import type { OnlineRoomDoc, RoomCfg } from '../online/rooms';
import { Character } from '../art/Characters';
import { sfx } from '../game/sfx';

type Tab = 'me' | 'friends' | 'play';
const TABS: [Tab, string][] = [['play', '🎮 العب أونلاين'], ['friends', '👥 أصحابي'], ['me', '🏠 حسابي']];
/** hub = المركز كله بتابات · profile / friends = صفحات مستقلة تتفتح من القائمة الرئيسية */
export type HubView = 'hub' | 'profile' | 'friends';
const VIEW_TITLE: Record<HubView, string> = { hub: 'أونلاين', profile: 'حسابي', friends: 'أصحابي' };
const fmt = (n: number) => n.toLocaleString('ar-EG');
const hhmm = (ms: number) => { const m = Math.ceil(ms / 60000); return `${Math.floor(m / 60)}س ${m % 60}د`; };

function Face({ name, photo, size = 38, charId }: { name: string; photo: string; size?: number; charId?: string }) {
  if (charId && CHARS.some((c) => c.id === charId)) {
    return (
      <span className="grid place-items-center overflow-hidden rounded-full bg-[#FFF8E8] ring-2 ring-[#FFD23F]" style={{ width: size, height: size }}>
        <Character id={charId as CharId} crop="face" size={size - 6} still />
      </span>
    );
  }
  return photo
    ? <img src={photo} alt="" referrerPolicy="no-referrer" className="rounded-full object-cover ring-2 ring-[#FFD23F]" style={{ width: size, height: size }} />
    : <span className="grid place-items-center rounded-full bg-[#1d2a8a] font-black text-white" style={{ width: size, height: size }}>{name.slice(0, 1)}</span>;
}

export function OnlineHub({ onBack, onStart, view = 'hub' }: { onBack: () => void; onStart: (seats: SeatConfig[], roomCode: string, cfg?: RoomCfg) => void; view?: HubView }) {
  const o = useOnline();
  const [tab, setTab] = useState<Tab>(view === 'profile' ? 'me' : view === 'friends' ? 'friends' : 'play');
  const [msg, setMsg] = useState('');
  const p = o.profile;
  const say = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 3500); };

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      <div className="relative mx-auto flex min-h-full w-full max-w-[900px] flex-col gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <h2 className="font-display min-w-0 flex-1 text-[30px] font-extrabold leading-none text-[#FFD23F] drop-shadow-[0_3px_0_#7a1fb3]">{VIEW_TITLE[view]}</h2>
          <Chip color={o.signedIn ? '#1c9a49' : '#8a7fbb'}>{o.signedIn ? 'مسجّل' : 'ضيف'}</Chip>
        </div>

        {view === 'hub' && <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map(([t, l]) => (
            <Button key={t} size="sm" variant={tab === t ? 'gold' : 'primary'} onClick={() => { sfx.click(); setTab(t); }}>{l}</Button>
          ))}
        </div>}

        {msg && <div className="rounded-2xl bg-[#FFF8E8] px-4 py-2 text-center text-[14px] font-black text-[#1b1147]">{msg}</div>}
        {o.error && <div className="rounded-2xl bg-[#d6334a] px-4 py-2 text-center text-[14px] font-black text-white">{o.error}</div>}

        {tab === 'me' && <MeTab o={o} say={say} />}
        {tab === 'play' && <PlayTab o={o} say={say} onStart={onStart} />}
        {tab === 'friends' && <FriendsTab o={o} say={say} />}
        <div className="h-4 shrink-0" aria-hidden />
        <span className="hidden">{p.uid}</span>
      </div>
    </div>
  );
}

type Props = { o: ReturnType<typeof useOnline>; say: (t: string) => void };

function MeTab({ o, say }: Props) {
  const p = o.profile;
  const st = o.dailyStatus;
  const lvStart = xpForLevel(p.level), lvEnd = xpForLevel(p.level + 1);
  const day = ((st.nextStreak - 1) % 7);
  const [picking, setPicking] = useState(false);
  const [copied, setCopied] = useState(false);
  const tasks = taskStateFor(p);
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(p.friendCode); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { say('مقدرناش ننسخ الكود'); }
  };
  const pickChar = async (id: CharId) => {
    sfx.click(); setPicking(false); await o.setChar(id); say(`شخصيتك بقت ${CHARS.find((c) => c.id === id)?.name}`);
  };
  return (
    <>
      {!o.signedIn && (
        <Card className="p-4">
          <p className="mb-2 text-[15px] font-black text-[#1b1147]">سجّل دخولك عشان تحفظ تقدمك وتلعب مع صحابك من أي جهاز.</p>
          {!o.configured && <p className="mb-2 text-[13px] font-bold text-[#d6334a]">الأونلاين مش متصل دلوقتي. لسه تقدر تلعب كضيف.</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="gold" disabled={o.busy || !providerEnabled('google')} onClick={() => { sfx.click(); void o.login('google'); }}>دخول بجوجل</Button>
            <Button variant="primary" disabled={o.busy || !providerEnabled('facebook')} onClick={() => { sfx.click(); void o.login('facebook'); }}>
              {providerEnabled('facebook') ? 'دخول بفيسبوك' : 'فيسبوك قريبًا'}
            </Button>
          </div>
        </Card>
      )}
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => { sfx.click(); setPicking((v) => !v); }} aria-label="غيّر شخصيتك" className="relative shrink-0">
            <Face name={p.name} photo={p.photoURL} size={56} charId={p.charId} />
            <span className="absolute -bottom-1 -left-1 grid h-5 w-5 place-items-center rounded-full bg-[#FFD23F] text-[11px] ring-2 ring-white">✏️</span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[20px] font-black text-[#1b1147]">{p.name}</div>
            {o.signedIn && auth?.currentUser?.email && <div dir="ltr" className="truncate text-right text-[12px] font-bold text-[#6b5fa3]">{auth.currentUser.email}</div>}
            <div className="text-[12px] font-extrabold text-[#6b5fa3]">مستوى {p.level} · {fmt(p.wins)} فوز من {fmt(p.games)} مباراة</div>
            <ProgressBar value={p.xp - lvStart} max={Math.max(1, lvEnd - lvStart)} h={8} />
          </div>
          <div className="text-center"><div className="text-[11px] font-bold text-[#6b5fa3]">العملات</div><div className="text-[20px] font-black text-[#B06A00]">🪙 {fmt(p.coins)}</div></div>
        </div>
        {picking && (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {CHARS.map((c) => (
              <button key={c.id} type="button" onClick={() => void pickChar(c.id)}
                className={`flex flex-col items-center gap-1 rounded-2xl bg-white px-1 py-2 ring-2 transition ${p.charId === c.id ? 'ring-[#FF9A1F] bg-[#FFF8E8]' : 'ring-[#e3dcf5]'}`}>
                <Character id={c.id} crop="face" size={44} still />
                <span className="text-[13px] font-black text-[#1b1147]">{c.name}</span>
                {p.charId === c.id && <span className="text-[10px] font-black text-[#1c9a49]">شخصيتك ✓</span>}
              </button>
            ))}
          </div>
        )}
        {o.signedIn && <div className="mt-2 flex items-center justify-between text-[13px] font-extrabold text-[#1b1147]">
          <span>كود صاحبك: <b className="tracking-widest">{p.friendCode}</b>
            <Button size="xs" variant="primary" className="mr-2" onClick={() => { sfx.click(); void copyCode(); }}>{copied ? 'اتنسخ ✓' : 'انسخ'}</Button>
          </span>
          <Button size="xs" variant="primary" onClick={() => void o.logout()}>خروج</Button>
        </div>}
      </Card>

      <Card className="p-4">
        <div className="mb-2 flex items-center justify-between"><h3 className="text-[18px] font-black text-[#1b1147]">🎁 هدية الدخول اليومية</h3><Chip color="#FF9A1F">{fmt(p.streak)} يوم ورا بعض</Chip></div>
        <div className="grid grid-cols-7 gap-1.5">
          {DAILY_CYCLE.map((c, i) => (
            <div key={i} className={`rounded-xl px-1 py-2 text-center text-[11px] font-black ring-2 ${i === day && st.ready ? 'bg-[#FFD23F] ring-[#FF9A1F] a-glow' : i < (st.ready ? day : p.streak % 7 || 7) ? 'bg-[#d6f5de] ring-[#1c9a49]' : 'bg-white ring-[#e3dcf5]'}`}>
              <div>يوم {i + 1}</div><div className="text-[13px]">🪙</div><div>{fmt(c / 1000)}ك</div>
            </div>
          ))}
        </div>
        <Button className="mt-3 w-full" variant={st.ready ? 'gold' : 'primary'} disabled={!st.ready} shine={st.ready}
          onClick={async () => { sfx.click(); const r = await o.daily(); say(r.ok ? `خدت هدية اليوم ${r.day}: ${fmt(r.coins)} عملة` : 'خدت هدية النهارده. ارجع بعد شوية.'); }}>
          {st.ready ? 'استلم هديتك' : `الهدية الجاية بعد ${hhmm(st.nextInMs)}`}
        </Button>
      </Card>

      <Card className="p-4">
        <h3 className="mb-2 text-[18px] font-black text-[#1b1147]">📋 مهام النهارده</h3>
        <div className="flex flex-col gap-2">
          {TASKS.map((t) => {
            const pr = taskProgress(p, tasks, t.id);
            const can = !pr.claimed && pr.have >= pr.need;
            return (
              <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[#e3dcf5]">
                <span className="text-[24px]">{t.icon}</span>
                <div className="min-w-0 flex-1"><div className="text-[14px] font-black text-[#1b1147]">{t.title}</div><div className="text-[12px] font-bold text-[#6b5fa3]">{t.desc}</div></div>
                <Button size="xs" variant={can ? 'gold' : 'primary'} disabled={!can}
                  onClick={async () => { sfx.click(); await o.task(t.id); say(`مهمة خلصت: استلمت ${fmt(t.coins)} عملة`); }}>
                  {pr.claimed ? 'اتعملت ✓' : can ? `استلم 🪙${fmt(t.coins / 1000)}ك` : `${Math.min(pr.have, pr.need)}/${pr.need} · 🪙${fmt(t.coins / 1000)}ك`}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="mb-2 text-[18px] font-black text-[#1b1147]">🏅 الجوائز</h3>
        <div className="flex flex-col gap-2">
          {PRIZES.map((z) => {
            const done = p.claimedPrizes.includes(z.id), can = z.check(p);
            return (
              <div key={z.id} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[#e3dcf5]">
                <span className="text-[24px]">{z.icon}</span>
                <div className="min-w-0 flex-1"><div className="text-[14px] font-black text-[#1b1147]">{z.title}</div><div className="text-[12px] font-bold text-[#6b5fa3]">{z.desc}</div></div>
                <Button size="xs" variant={can && !done ? 'gold' : 'primary'} disabled={done || !can}
                  onClick={async () => { sfx.click(); await o.prize(z.id); say(`استلمت ${fmt(z.coins)} عملة`); }}>
                  {done ? 'اتاخدت ✓' : can ? `استلم 🪙${fmt(z.coins / 1000)}ك` : `🪙${fmt(z.coins / 1000)}ك`}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}

function FriendsTab({ o, say }: Props) {
  const [code, setCode] = useState(social.friendCodeFromUrl() ?? '');
  const [found, setFound] = useState<{ uid: string; name: string; photoURL: string; level: number } | null>(null);
  if (!o.signedIn) return <Card className="p-4"><p className="text-[15px] font-black text-[#1b1147]">سجّل دخولك الأول عشان تضيف أصحاب.</p></Card>;
  const p = o.profile;
  const link = social.inviteLink(p.friendCode);
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: 'بنك الحظ', text: 'تعالى العب معايا بنك الحظ', url: link }); else { await navigator.clipboard.writeText(link); say('اتنسخ رابط الدعوة'); } } catch { /* cancelled */ }
  };
  return (
    <>
      <Card className="p-4">
        <h3 className="mb-2 text-[18px] font-black text-[#1b1147]">ضيف صاحب</h3>
        <div className="flex gap-2">
          <input dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))} placeholder="كود الصاحب"
            className="min-w-0 flex-1 rounded-xl border-2 border-[#1d2a8a] bg-white px-3 py-2 text-center text-[18px] font-black tracking-widest text-[#1b1147]" />
          <Button variant="gold" onClick={async () => { try { const f = await social.findByFriendCode(code); setFound(f); if (!f) say('مفيش لاعب بالكود ده'); } catch { say('حصلت مشكلة في البحث'); } }}>بحث</Button>
        </div>
        {found && (
          <div className="mt-2 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
            <Face name={found.name} photo={found.photoURL} /><span className="flex-1 text-[15px] font-black text-[#1b1147]">{found.name} · مستوى {found.level}</span>
            <Button size="sm" variant="gold" onClick={async () => { try { await social.sendFriendRequest(p, found.uid); say('اتبعت الطلب'); setFound(null); } catch { say('مقدرناش نبعت الطلب'); } }}>إضافة</Button>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between text-[13px] font-extrabold text-[#1b1147]">
          <span>كودك: <b className="tracking-widest">{p.friendCode}</b></span><Button size="xs" variant="primary" onClick={() => void share()}>شارك الدعوة</Button>
        </div>
        <p className="mt-2 text-[11px] font-bold text-[#6b5fa3]">أصحاب فيسبوك اللي بيلعبوا اللعبة هيظهروا لما يسجلوا بنفس الطريقة. فيسبوك مش بيسمح بقايمة الأصحاب كاملة، فالدعوة بالرابط أو الكود.</p>
      </Card>
      {o.requests.length > 0 && (
        <Card className="p-4">
          <h3 className="mb-2 text-[18px] font-black text-[#1b1147]">طلبات صداقة</h3>
          {o.requests.map((r) => (
            <div key={r.id} className="mb-1 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
              <Face name={r.fromName} photo={r.fromPhoto} /><span className="flex-1 text-[14px] font-black text-[#1b1147]">{r.fromName}</span>
              <Button size="xs" variant="gold" onClick={() => void social.respondRequest(p, r, true)}>قبول</Button>
              <Button size="xs" variant="primary" onClick={() => void social.respondRequest(p, r, false)}>رفض</Button>
            </div>
          ))}
        </Card>
      )}
      <Card className="p-4">
        <h3 className="mb-2 text-[18px] font-black text-[#1b1147]">أصحابي ({o.friends.length})</h3>
        {o.friends.length === 0 && <p className="text-[13px] font-bold text-[#6b5fa3]">لسه مفيش أصحاب. ابعت الكود أو الرابط.</p>}
        {o.friends.map((f) => (
          <div key={f.uid} className="mb-1 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
            <Face name={f.name} photo={f.photoURL} /><span className="flex-1 text-[14px] font-black text-[#1b1147]">{f.name}</span>
            <Button size="xs" variant="primary" onClick={() => void social.removeFriend(p, f.uid)}>حذف</Button>
          </div>
        ))}
      </Card>
    </>
  );
}

/** اللعب العشوائي (اللعبة بتجمع لاعبين ميعرفوش بعض) لسه متبنيش كطور: الأونلاين دلوقتي غرف بس. الكود جاهز ورا العلم ده. */
const MATCHMAKING = false;

const defaultCfg = (countryId = 'eg'): RoomCfg => ({ countryId, rounds: 30, endMode: 'timed', startCash: countryOf(countryId).economy.startingBalance, installments: true, auctions: true });
const cfgOf = (r: OnlineRoomDoc): RoomCfg => r.cfg ?? defaultCfg();

function Seg<T extends number | string | boolean>({ value, set, opts, disabled }: { value: T; set: (v: T) => void; opts: [T, string][]; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map(([v, l]) => (
        <Button key={String(v)} size="xs" variant={value === v ? 'gold' : 'primary'} disabled={disabled} onClick={() => { sfx.click(); set(v); }}>{l}</Button>
      ))}
    </div>
  );
}

/** إعدادات الغرفة. اللي بيعدّل فيها صاحب الغرفة بس؛ الباقي بيشوفها للقراءة. */
function SettingsPanel({ max, cfg, onChange, readOnly }: { max: number; cfg: RoomCfg; onChange: (max: number, cfg: RoomCfg) => void; readOnly?: boolean }) {
  const base = countryOf(cfg.countryId).economy.startingBalance;
  const cash: [number, string][] = [[Math.round(base / 2), fmt(Math.round(base / 2))], [base, fmt(base)], [base * 2, fmt(base * 2)]];
  const row = (label: string, body: React.ReactNode) => <div className="mb-2"><div className="mb-1 text-[13px] font-black text-[#1b1147]">{label}</div>{body}</div>;
  return (
    <div>
      {row('الطور', <Seg value={cfg.countryId} disabled={readOnly} set={(id) => onChange(max, { ...cfg, countryId: id, startCash: countryOf(id).economy.startingBalance })}
        opts={COUNTRIES.map((c) => [c.id, `${c.flag} ${c.nameAr}`] as [string, string])} />)}
      {row('عدد اللاعبين', <Seg value={max} disabled={readOnly} set={(n) => onChange(n, cfg)} opts={[[2, '2 لاعبين'], [3, '3 لاعبين'], [4, '4 لاعبين']]} />)}
      {row('نهاية المباراة', <Seg value={cfg.endMode} disabled={readOnly} set={(m) => onChange(max, { ...cfg, endMode: m })} opts={[['timed', 'جولات محددة'], ['open', 'مفتوحة لحد الإفلاس']]} />)}
      {cfg.endMode === 'timed' && row('عدد الجولات', <Seg value={cfg.rounds} disabled={readOnly} set={(n) => onChange(max, { ...cfg, rounds: n })} opts={[[20, '20 جولة'], [30, '30 جولة'], [45, '45 جولة']]} />)}
      {row('الرصيد الابتدائي', <Seg value={cfg.startCash} disabled={readOnly} set={(n) => onChange(max, { ...cfg, startCash: n })} opts={cash} />)}
      {row('التقسيط', <Seg value={cfg.installments} disabled={readOnly} set={(v) => onChange(max, { ...cfg, installments: v })} opts={[[true, 'شغّال'], [false, 'مقفول']]} />)}
      {row('المزادات', <Seg value={cfg.auctions} disabled={readOnly} set={(v) => onChange(max, { ...cfg, auctions: v })} opts={[[true, 'شغّالة'], [false, 'مقفولة']]} />)}
    </div>
  );
}

const cfgLine = (c: RoomCfg) => `${countryOf(c.countryId).flag} ${countryOf(c.countryId).nameAr} · ${c.endMode === 'open' ? 'مفتوحة' : `${c.rounds} جولة`} · رصيد ${fmt(c.startCash)}`;

function PlayTab({ o, say, onStart }: Props & { onStart: (s: SeatConfig[], c: string, cfg?: RoomCfg) => void }) {
  const p = o.profile;
  const [code, setCode] = useState('');
  const [join, setJoin] = useState('');
  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [open, setOpen] = useState<OnlineRoomDoc[] | null>(null);
  const [char, setChar] = useState<CharId>(CHARS.some((c) => c.id === p.charId) ? (p.charId as CharId) : 'youssef');
  const [myName, setMyName] = useState(p.name);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pub, setPub] = useState(false);
  const [max, setMax] = useState(4);
  const [cfg, setCfg] = useState<RoomCfg>(() => defaultCfg());
  useEffect(() => { if (p.name && !myName) setMyName(p.name); }, [p.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const named = { ...p, name: myName.trim().slice(0, 16) || p.name };

  useEffect(() => { if (!code) return; return rooms.watchRoom(code, (r) => { setRoom(r); if (!r) { setCode(''); forgetRoom(); } }); }, [code]);
  useEffect(() => { if (!MATCHMAKING || !o.signedIn || code) return; return rooms.watchOpenRooms(setOpen); }, [o.signedIn, code]);
  const saved = rememberedRoom();
  const isHost = room?.hostId === p.uid;
  // صاحب الغرفة بيجدد نبضة اللوبي عشان الغرفة تفضل ظاهرة للي بيدوّر
  useEffect(() => {
    if (!code || !isHost || room?.status !== 'lobby') return;
    const t = window.setInterval(() => { void rooms.touchRoom(code); }, rooms.LOBBY_BEAT_MS);
    return () => window.clearInterval(t);
  }, [code, isHost, room?.status]);
  useEffect(() => {
    if (!room || room.status !== 'playing' || started) return;
    setStarted(true);
    // المقاعد = اللي في الغرفة فعلًا بشخصياتهم اللي اختاروها. مفيش تعبئة ولا اختيار تلقائي.
    const seats: SeatConfig[] = room.players.map((x) => ({ id: x.charId as CharId, kind: x.isBot ? ('bot' as const) : ('human' as const), level: x.isBot ? ('medium' as BotLevel) : undefined, label: x.isBot ? undefined : x.name }));
    onStart(seats, room.code, cfgOf(room));
  }, [room, started, onStart]);

  if (!o.signedIn) return <Card className="p-4"><p className="text-[15px] font-black text-[#1b1147]">سجّل دخولك الأول (من «حسابي») عشان تدوّر على لاعبين أو تعمل غرفة.</p></Card>;
  const err = (e: unknown) => say({ 'not-found': 'مفيش غرفة بالكود ده', full: 'الغرفة مليانة', started: 'المباراة بدأت', 'char-taken': 'الشخصية دي واخدها لاعب تاني. اختار غيرها.' }[(e as Error).message] ?? 'حصلت مشكلة');
  const me = room?.players.find((x) => x.uid === p.uid);
  const canStart = !!room && isHost && room.players.length >= 2 && room.players.every((x) => x.ready || x.isBot);
  const takenIn = (r: OnlineRoomDoc | null, id: string) => !!r?.players.some((x) => x.uid !== p.uid && x.charId === id);
  const enter = (c: string) => { setStarted(false); setCode(c); };
  const searchNow = async () => {
    sfx.click(); setBusy(true);
    try {
      const r = await rooms.quickMatch(named, char, { maxPlayers: max, cfg });
      enter(r.code); say(r.created ? 'مفيش حد متاح دلوقتي. فتحنا غرفة وبنستنى لاعبين…' : 'لقينا لاعبين! انضميت للغرفة');
    } catch (e) { err(e); }
    setBusy(false);
  };
  const pickChar = (id: CharId) => {
    if (takenIn(room, id)) return;
    sfx.click(); setChar(id); if (code) void rooms.setRoomChar(code, p.uid, id);
  };

  const charPicker = (
    <Card className="p-4">
      <h3 className="mb-2 text-[16px] font-black text-[#1b1147]">اسمك وشخصيتك في اللعبة</h3>
      <input value={myName} onChange={(e) => setMyName(e.target.value.slice(0, 16))} placeholder="اكتب اسمك" disabled={!!room}
        className="mb-2 w-full rounded-xl border-2 border-[#1d2a8a] bg-white px-3 py-2 text-center text-[16px] font-black text-[#1b1147] disabled:opacity-60" />
      <div className="grid grid-cols-4 gap-2">
        {CHARS.map((c) => {
          const taken = takenIn(room, c.id);
          const by = room?.players.find((x) => x.uid !== p.uid && x.charId === c.id);
          return (
            <button key={c.id} type="button" disabled={taken} onClick={() => pickChar(c.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2 ring-2 transition ${taken ? 'bg-[#e8e4f3] opacity-50 ring-[#c9c1e6]' : char === c.id ? 'bg-[#FFF8E8] ring-[#FF9A1F]' : 'bg-white ring-[#e3dcf5]'}`}>
              <Character id={c.id} crop="face" size={44} still />
              <span className="text-[13px] font-black text-[#1b1147]">{c.name}</span>
              {taken && <span className="max-w-full truncate text-[10px] font-black text-[#d6334a]">واخدها {by?.name}</span>}
              {!taken && char === c.id && <span className="text-[10px] font-black text-[#1c9a49]">اختيارك ✓</span>}
            </button>
          );
        })}
      </div>
    </Card>
  );

  return (
    <>
      {charPicker}
      {!room ? (
        <>
          {MATCHMAKING ? (
            <>
            <Card className="p-4">
              <Button className="w-full" variant="gold" size="lg" glow disabled={busy} onClick={() => void searchNow()}>🔍 دوّر على لاعبين دلوقتي</Button>
              <p className="mt-2 text-[11px] font-bold text-[#6b5fa3]">بينضمك لغرفة مفتوحة فيها مكان وشخصيتك فاضية. لو مفيش، بيفتح غرفة باسمك وبيستنى لاعبين.</p>
              {saved && <Button className="mt-3 w-full" variant="primary" onClick={() => { sfx.click(); enter(saved); }}>رجّعني للمباراة ({saved})</Button>}
            </Card>
            <Card className="p-4">
              <h3 className="mb-2 text-[17px] font-black text-[#1b1147]">🟢 لاعبين متاحين دلوقتي</h3>
              {open === null && <p className="text-[13px] font-bold text-[#6b5fa3]">بندوّر…</p>}
              {open?.length === 0 && <p className="text-[13px] font-bold text-[#6b5fa3]">مفيش غرف مفتوحة دلوقتي. افتح غرفة وصحابك هيلاقوها هنا.</p>}
              {open?.map((r) => {
                const host = r.players.find((x) => x.uid === r.hostId) ?? r.players[0];
                const clash = r.players.some((x) => x.charId === char);
                return (
                  <div key={r.code} className="mb-1.5 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
                    <Face name={host.name} photo={host.photoURL} charId={host.charId} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-black text-[#1b1147]">{host.name} · مستوى {host.level}</div>
                      <div className="truncate text-[11px] font-bold text-[#6b5fa3]">{cfgLine(cfgOf(r))} · {r.players.length}/{r.maxPlayers} لاعبين</div>
                    </div>
                    <Button size="xs" variant="gold" disabled={busy || clash} onClick={async () => { sfx.click(); setBusy(true); try { await rooms.joinRoom(named, r.code, char, true); enter(r.code); } catch (e) { err(e); } setBusy(false); }}>
                      {clash ? 'شخصيتك واخداها' : 'العب'}
                    </Button>
                  </div>
                );
              })}
            </Card>
            </>
          ) : (
            <>
              {saved && <Card className="p-4"><Button className="w-full" variant="primary" onClick={() => { sfx.click(); enter(saved); }}>رجّعني للمباراة ({saved})</Button></Card>}
              <Card className="p-4">
                <Button className="w-full" variant="primary" disabled>🎲 لعب عشوائي مع لاعبين متاحين — قريبًا</Button>
                <p className="mt-2 text-[11px] font-bold text-[#6b5fa3]">دلوقتي الأونلاين بالغرف: صاحب الغرفة بيحدد كل حاجة وصحابك بيدخلوا بالكود.</p>
              </Card>
            </>
          )}
          <Card className="p-4">
            {!creating ? (
              <Button className="w-full" variant="primary" onClick={() => { sfx.click(); setCreating(true); }}>➕ إنشاء غرفة بإعداداتي</Button>
            ) : (
              <>
                <h3 className="mb-2 text-[17px] font-black text-[#1b1147]">إعدادات الغرفة (انت اللي بتحدد)</h3>
                <SettingsPanel max={max} cfg={cfg} onChange={(m, c) => { setMax(m); setCfg(c); }} />
                {MATCHMAKING && <div className="mb-2"><div className="mb-1 text-[13px] font-black text-[#1b1147]">مين يشوف الغرفة؟</div>
                  <Seg value={pub} set={setPub} opts={[[true, 'مفتوحة لأي لاعب'], [false, 'خاصة بالكود']]} /></div>}
                <Button className="w-full" variant="gold" disabled={busy} onClick={async () => { sfx.click(); setBusy(true); try { enter(await rooms.createRoom(named, char, [], { public: pub, maxPlayers: max, cfg })); setCreating(false); } catch (e) { err(e); } setBusy(false); }}>إنشاء الغرفة</Button>
              </>
            )}
            <div className="mt-3 flex gap-2">
              <input dir="ltr" value={join} onChange={(e) => setJoin(e.target.value.toUpperCase().slice(0, 6))} placeholder="كود الغرفة"
                className="min-w-0 flex-1 rounded-xl border-2 border-[#1d2a8a] bg-white px-3 py-2 text-center text-[18px] font-black tracking-widest text-[#1b1147]" />
              <Button variant="primary" onClick={async () => { sfx.click(); try { await rooms.joinRoom(named, join, char); enter(join); } catch (e) { err(e); } }}>انضم</Button>
            </div>
          </Card>
        </>
      ) : (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between"><h3 className="text-[18px] font-black text-[#1b1147]">غرفة <b className="tracking-widest">{room.code}</b>{MATCHMAKING ? (room.public ? ' · مفتوحة' : ' · خاصة') : ''}</h3>
            <Button size="xs" variant="primary" onClick={() => { void rooms.leaveRoom(room.code, p.uid); forgetRoom(); setCode(''); setRoom(null); }}>خروج</Button></div>
          <p className="mb-2 text-[12px] font-extrabold text-[#6b5fa3]">{cfgLine(cfgOf(room))} · {room.players.length}/{room.maxPlayers} لاعبين</p>
          {room.players.map((x) => (
            <div key={x.uid} className="mb-1 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
              <Face name={x.name} photo={x.photoURL} charId={x.charId} />
              <span className="flex-1 text-[14px] font-black text-[#1b1147]">{x.name}{x.uid === room.hostId ? ' 👑' : ''}{x.uid === p.uid ? ' (أنت)' : ''} <span className="text-[11px] text-[#6b5fa3]">· {CHARS.find((c) => c.id === x.charId)?.name}</span></span>
              <Chip color={x.ready ? '#1c9a49' : '#8a7fbb'}>{x.ready ? 'جاهز' : 'مش جاهز'}</Chip>
            </div>
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            {!isHost && <Button variant="primary" onClick={() => void rooms.setReady(room.code, p.uid, !me?.ready)}>{me?.ready ? 'مش جاهز' : 'أنا جاهز'}</Button>}
            {isHost && <Button variant="primary" disabled={room.players.length >= room.maxPlayers} onClick={() => void rooms.addBotToRoom(room.code, p.uid, CHARS.map((c) => c.id).find((c) => !room.players.some((x) => x.charId === c)) ?? 'mona')}>أضف كمبيوتر</Button>}
            {isHost && <Button variant="gold" disabled={!canStart} onClick={() => void rooms.startRoom(room.code, p.uid)}>ابدأ المباراة</Button>}
          </div>
          <details className="mt-3" open={isHost}>
            <summary className="cursor-pointer text-[14px] font-black text-[#1b1147]">{isHost ? 'إعدادات الغرفة (انت اللي بتحدد)' : 'إعدادات الغرفة (صاحب الغرفة بيحددها)'}</summary>
            <div className="mt-2">
              <SettingsPanel max={room.maxPlayers} cfg={cfgOf(room)} readOnly={!isHost}
                onChange={(m, c) => { void rooms.updateRoomSettings(room.code, p.uid, { maxPlayers: m, cfg: c }); }} />
              {isHost && MATCHMAKING && <Seg value={!!room.public} set={(v) => { void rooms.updateRoomSettings(room.code, p.uid, { public: v }); }} opts={[[true, 'مفتوحة لأي لاعب'], [false, 'خاصة بالكود']]} />}
            </div>
          </details>
          <p className="mt-2 text-[11px] font-bold text-[#6b5fa3]">{isHost ? 'صاحب الغرفة بيبدأ المباراة لما الكل يبقى جاهز.' : 'اختار شخصيتك وادوس «أنا جاهز». المباراة بتبدأ لما صاحب الغرفة يبدأ.'}</p>
        </Card>
      )}
    </>
  );
}
