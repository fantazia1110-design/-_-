import { rememberedRoom, forgetRoom } from '../online/resume';
import { useEffect, useState } from 'react';
import { Button, Card, Chip, IconButton, ProgressBar } from '../ui/kit';
import { CHARS } from '../game/data';
import type { CharId } from '../game/data';
import type { SeatConfig, BotLevel } from '../game/modes';
import { useOnline, providerEnabled, PRIZES, DAILY_CYCLE, TASKS, xpForLevel, taskStateFor, taskProgress, social, rooms } from '../online';
import type { NearbyPlayer } from '../online';
import type { OnlineRoomDoc } from '../online/rooms';
import { Character } from '../art/Characters';
import { sfx } from '../game/sfx';

type Tab = 'me' | 'friends' | 'nearby' | 'rooms';
const TABS: [Tab, string][] = [['me', '🏠 حسابي'], ['rooms', '🚪 الغرف'], ['friends', '👥 أصحابي'], ['nearby', '📍 قريبين']];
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

export function OnlineHub({ onBack, onStart }: { onBack: () => void; onStart: (seats: SeatConfig[], roomCode: string) => void }) {
  const o = useOnline();
  const [tab, setTab] = useState<Tab>('me');
  const [msg, setMsg] = useState('');
  const p = o.profile;
  const say = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 3500); };

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      <div className="relative mx-auto flex min-h-full w-full max-w-[900px] flex-col gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <h2 className="font-display min-w-0 flex-1 text-[30px] font-extrabold leading-none text-[#FFD23F] drop-shadow-[0_3px_0_#7a1fb3]">أونلاين</h2>
          <Chip color={o.signedIn ? '#1c9a49' : '#8a7fbb'}>{o.signedIn ? 'مسجّل' : 'ضيف'}</Chip>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map(([t, l]) => (
            <Button key={t} size="sm" variant={tab === t ? 'gold' : 'primary'} onClick={() => { sfx.click(); setTab(t); }}>{l}</Button>
          ))}
        </div>

        {msg && <div className="rounded-2xl bg-[#FFF8E8] px-4 py-2 text-center text-[14px] font-black text-[#1b1147]">{msg}</div>}
        {o.error && <div className="rounded-2xl bg-[#d6334a] px-4 py-2 text-center text-[14px] font-black text-white">{o.error}</div>}

        {tab === 'me' && <MeTab o={o} say={say} />}
        {tab === 'rooms' && <RoomsTab o={o} say={say} onStart={onStart} />}
        {tab === 'friends' && <FriendsTab o={o} say={say} />}
        {tab === 'nearby' && <NearbyTab o={o} say={say} />}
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

function NearbyTab({ o, say }: Props) {
  const [list, setList] = useState<NearbyPlayer[] | null>(null);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!o.signedIn) return <Card className="p-4"><p className="text-[15px] font-black text-[#1b1147]">سجّل دخولك الأول عشان تشوف اللاعبين القريبين.</p></Card>;
  const p = o.profile;
  const run = async () => {
    setBusy(true);
    try { const { pos } = await social.shareNearby(p); setOn(true); setList(await social.findNearby(p, pos)); }
    catch (e) { say((e as GeolocationPositionError)?.code === 1 ? 'لازم تسمح بالموقع عشان نلاقي القريبين.' : 'مقدرناش نحدد موقعك.'); }
    setBusy(false);
  };
  return (
    <Card className="p-4">
      <h3 className="mb-1 text-[18px] font-black text-[#1b1147]">📍 لاعبين قريبين منك</h3>
      <p className="mb-2 text-[12px] font-bold text-[#6b5fa3]">بنشارك منطقتك التقريبية بس (خلية حوالي 5 كم)، مش مكانك بالظبط. تقدر توقف المشاركة في أي وقت.</p>
      <div className="flex gap-2">
        <Button variant="gold" disabled={busy} onClick={() => void run()}>{on ? 'حدّث' : 'اسمح وابحث'}</Button>
        {on && <Button variant="primary" onClick={async () => { await social.stopNearby(p.uid); setOn(false); setList(null); say('وقفنا مشاركة موقعك'); }}>أوقف المشاركة</Button>}
      </div>
      {list && list.length === 0 && <p className="mt-3 text-[13px] font-bold text-[#6b5fa3]">مفيش لاعبين قريبين دلوقتي.</p>}
      {list?.map((n) => (
        <div key={n.uid} className="mt-2 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
          <Face name={n.name} photo={n.photoURL} /><span className="flex-1 text-[14px] font-black text-[#1b1147]">{n.name} · مستوى {n.level} · تقريبًا {Math.max(1, Math.round(n.distanceKm))} كم</span>
          <Button size="xs" variant="gold" onClick={async () => { try { await social.sendFriendRequest(p, n.uid); say('اتبعت الطلب'); } catch { say('مقدرناش نبعت'); } }}>إضافة</Button>
        </div>
      ))}
    </Card>
  );
}

function RoomsTab({ o, say, onStart }: Props & { onStart: (s: SeatConfig[], c: string) => void }) {
  const p = o.profile;
  const [code, setCode] = useState('');
  const [join, setJoin] = useState('');
  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [char, setChar] = useState<CharId>(CHARS.some((c) => c.id === p.charId) ? (p.charId as CharId) : 'youssef');
  const [started, setStarted] = useState(false);

  useEffect(() => { if (!code) return; return rooms.watchRoom(code, (r) => { setRoom(r); if (!r) { setCode(''); forgetRoom(); } }); }, [code]);
  const saved = rememberedRoom();
  useEffect(() => {
    if (!room || room.status !== 'playing' || started) return;
    setStarted(true);
    const used = new Set(room.players.map((x) => x.charId as CharId));
    const fill = CHARS.map((c) => c.id).filter((c) => !used.has(c)).slice(0, Math.max(0, 4 - room.players.length));
    const seats: SeatConfig[] = [
      ...room.players.map((x) => ({ id: x.charId as CharId, kind: x.isBot ? ('bot' as const) : ('human' as const), level: x.isBot ? ('medium' as BotLevel) : undefined })),
      ...fill.map((id, i) => ({ id, kind: 'bot' as const, level: 'medium' as BotLevel, label: `كمبيوتر ${i + 1}` })),
    ];
    onStart(seats, room.code);
  }, [room, started, onStart]);

  if (!o.signedIn) return <Card className="p-4"><p className="text-[15px] font-black text-[#1b1147]">سجّل دخولك الأول عشان تعمل غرفة أو تدخل غرفة صاحبك.</p></Card>;
  const err = (e: unknown) => say({ 'not-found': 'مفيش غرفة بالكود ده', full: 'الغرفة مليانة', started: 'المباراة بدأت' }[(e as Error).message] ?? 'حصلت مشكلة');
  const me = room?.players.find((x) => x.uid === p.uid);
  const isHost = room?.hostId === p.uid;
  const canStart = !!room && isHost && room.players.length >= 2 && room.players.every((x) => x.ready || x.isBot);

  return (
    <>
      <Card className="p-4">
        <h3 className="mb-2 text-[16px] font-black text-[#1b1147]">اختار شخصيتك</h3>
        <div className="flex flex-wrap gap-2">
          {CHARS.map((c) => <Button key={c.id} size="xs" variant={char === c.id ? 'gold' : 'primary'} onClick={() => { setChar(c.id); if (code) void rooms.setRoomChar(code, p.uid, c.id); }}>{c.name}</Button>)}
        </div>
      </Card>
      {!room ? (
        <Card className="p-4">
          {saved && <Button className="mb-3 w-full" variant="primary" onClick={() => { sfx.click(); setStarted(false); setCode(saved); }}>رجّعني للمباراة ({saved})</Button>}
          <Button className="w-full" variant="gold" onClick={async () => { sfx.click(); try { setStarted(false); setCode(await rooms.createRoom(p, char)); } catch (e) { err(e); } }}>إنشاء غرفة جديدة</Button>
          <div className="mt-3 flex gap-2">
            <input dir="ltr" value={join} onChange={(e) => setJoin(e.target.value.toUpperCase().slice(0, 6))} placeholder="كود الغرفة"
              className="min-w-0 flex-1 rounded-xl border-2 border-[#1d2a8a] bg-white px-3 py-2 text-center text-[18px] font-black tracking-widest text-[#1b1147]" />
            <Button variant="primary" onClick={async () => { sfx.click(); try { await rooms.joinRoom(p, join, char); setStarted(false); setCode(join); } catch (e) { err(e); } }}>انضم</Button>
          </div>
        </Card>
      ) : (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between"><h3 className="text-[18px] font-black text-[#1b1147]">غرفة <b className="tracking-widest">{room.code}</b></h3>
            <Button size="xs" variant="primary" onClick={() => { void rooms.leaveRoom(room.code, p.uid); setCode(''); setRoom(null); }}>خروج</Button></div>
          {room.players.map((x) => (
            <div key={x.uid} className="mb-1 flex items-center gap-2 rounded-2xl bg-white px-3 py-2">
              <Face name={x.name} photo={x.photoURL} /><span className="flex-1 text-[14px] font-black text-[#1b1147]">{x.name}{x.uid === room.hostId ? ' 👑' : ''}</span>
              <Chip color={x.ready ? '#1c9a49' : '#8a7fbb'}>{x.ready ? 'جاهز' : 'مش جاهز'}</Chip>
            </div>
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => void rooms.setReady(room.code, p.uid, !me?.ready)}>{me?.ready ? 'مش جاهز' : 'أنا جاهز'}</Button>
            {isHost && <Button variant="primary" disabled={room.players.length >= 4} onClick={() => void rooms.addBotToRoom(room.code, p.uid, CHARS.map((c) => c.id).find((c) => !room.players.some((x) => x.charId === c)) ?? 'mona')}>أضف كمبيوتر</Button>}
            {isHost && <Button variant="gold" disabled={!canStart} onClick={() => void rooms.startRoom(room.code, p.uid)}>ابدأ المباراة</Button>}
          </div>
          <p className="mt-2 text-[11px] font-bold text-[#6b5fa3]">شارك الكود مع صحابك. المباراة بتبدأ عند الكل لما صاحب الغرفة يبدأ.</p>
        </Card>
      )}
    </>
  );
}
