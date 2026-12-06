import { Title3D } from '../ui/Title3D';
import { rememberedRoom, forgetRoom } from '../online/resume';
import { useEffect, useRef, useState } from 'react';
import { Button, Card, Chip, IconButton, ProgressBar, Toggle } from '../ui/kit';
import { CartoonBackdrop } from '../ui/CartoonBackdrop';
import { CountrySelect } from '../ui/CountrySelect';
import { RegionGroups, regionCount } from '../ui/RegionGroups';
import { CHARS, fmtNum } from '../game/data';
import type { CharId } from '../game/data';
import type { SeatConfig, BotLevel } from '../game/modes';
import { auth } from '../online/firebase';
import { countryOf, nice } from '../game/countries';
import { useOnline, providerEnabled, PRIZES, DAILY_CYCLE, TASKS, xpForLevel, taskStateFor, taskProgress, social, rooms } from '../online';
import type { OnlineRoomDoc, RoomCfg } from '../online/rooms';
import { Character } from '../art/Characters';
import { QuickSearch } from './QuickSearch';
import { ColorSwatches } from '../ui/ColorSwatches';
import { sfx } from '../game/sfx';
import { OIcon, IconCoin } from '../art/OnlineIcons';
import type { OnlineIconName } from '../art/OnlineIcons';
import { FlagBadge } from '../art/Flags';

type Tab = 'me' | 'friends' | 'play';
const TABS: [Tab, string, OnlineIconName][] = [['play', 'الغرف', 'online'], ['friends', 'أصحابي', 'friends'], ['me', 'حسابي', 'profile']];
const PRIZE_ICON: OnlineIconName[] = ['dice', 'crown', 'level', 'gift', 'level', 'level', 'users'];
const TASK_ICON: Record<string, OnlineIconName> = { 't-play': 'dice', 't-win': 'crown', 't-gift': 'gift' };
/** زرار موف بنفس الحد التحتاني والهالة زي «ابدأ اللعب» */
const BTN3D = { background: 'linear-gradient(180deg,#8b5cf6,#5b21b6)', color: '#fff', boxShadow: '0 0 0 10px rgba(139,92,246,.13), 0 6px 0 #2a1160' } as const;
const Coins = ({ k }: { k: number }) => <span className="inline-flex items-center gap-1"><IconCoin size={16} />{fmt(k / 1000)}ك</span>;
/** عنوان كارت بأيقونة 3D */
const Head = ({ icon, children, right }: { icon: OnlineIconName; children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="mb-3 flex items-center gap-2"><OIcon name={icon} size={30} /><div className="flex-1"><Title3D size="md">{children}</Title3D></div>{right}</div>
);
/** hub = المركز كله بتابات · profile / friends = صفحات مستقلة تتفتح من القائمة الرئيسية */
export type HubView = 'hub' | 'profile' | 'friends' | 'quick';
const VIEW_TITLE: Record<HubView, string> = { hub: 'الغرف', quick: 'أونلاين', profile: 'حسابي', friends: 'أصحابي' };
/* تنسيق موحّد مع باقي اللعبة: أرقام لاتينية + فاصل آلاف (كان ar-EG بيطلع أرقام عربية-هندية) */
const fmt = (n: number) => fmtNum(n);
const hhmm = (ms: number) => { const m = Math.ceil(ms / 60000); return `${Math.floor(m / 60)}س ${m % 60}د`; };

function Face({ name, photo, size = 38, charId }: { name: string; photo: string; size?: number; charId?: string }) {
  if (charId && CHARS.some((c) => c.id === charId)) {
    return (
      <span className="grid place-items-center overflow-hidden rounded-full bg-[#2a1a66] ring-2 ring-[var(--c-gold)]" style={{ width: size, height: size }}>
        <Character id={charId as CharId} crop="face" size={size - 6} still />
      </span>
    );
  }
  return photo
    ? <img src={photo} alt="" referrerPolicy="no-referrer" className="rounded-full object-cover ring-2 ring-[var(--c-gold)]" style={{ width: size, height: size }} />
    : <span className="grid place-items-center rounded-full bg-[var(--c-panel)] font-black text-white" style={{ width: size, height: size }}>{name.slice(0, 1)}</span>;
}

export function OnlineHub({ onBack, onStart, view = 'hub' }: { onBack: () => void; onStart: (seats: SeatConfig[], roomCode: string, cfg?: RoomCfg) => void; view?: HubView }) {
  const o = useOnline();
  const [tab, setTab] = useState<Tab>(view === 'profile' ? 'me' : view === 'friends' ? 'friends' : 'play');
  const [msg, setMsg] = useState('');
  const p = o.profile;
  const say = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 3500); };

  return (
    <div className="scroll-y absolute inset-0 overflow-x-hidden" dir="rtl" style={{ background: '#1c0733' }}>
      <CartoonBackdrop />
      <div className="relative mx-auto flex min-h-full w-full max-w-[520px] flex-col gap-5 px-5 py-6 md:max-w-[860px] md:justify-center">
        <div className="flex items-center gap-2">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <Title3D className="min-w-0 flex-1">{VIEW_TITLE[view]}</Title3D>
        </div>

        {view === 'hub' && <div className="flex gap-2 overflow-x-auto">
          {TABS.map(([t, l, ic]) => (
            <Button key={t} size="sm" variant={tab === t ? 'gold' : 'primary'} onClick={() => { sfx.click(); setTab(t); }}><span className="flex items-center gap-1.5"><OIcon name={ic} size={22} />{l}</span></Button>
          ))}
        </div>}

        {msg && <div className="rounded-2xl bg-[#2a1a66] px-4 py-2 text-center text-[length:var(--g-fs-14)] font-black text-white">{msg}</div>}
        {o.error && <div className="rounded-2xl bg-[var(--c-red)] px-4 py-2 text-center text-[length:var(--g-fs-14)] font-black text-white">{o.error}</div>}

        {tab === 'me' && <MeTab o={o} say={say} />}
        {tab === 'play' && <PlayTab o={o} say={say} onStart={onStart} quickOnly={view === 'quick'} />}
        {tab === 'friends' && <FriendsTab o={o} say={say} />}
        <div className="h-4 shrink-0" aria-hidden />
        <span className="hidden">{p.uid}</span>
      </div>
    </div>
  );
}

type Props = { o: ReturnType<typeof useOnline>; say: (t: string) => void };

/* شاشة الدخول الموحّدة قبل تسجيل الدخول: رسمة كبيرة + سطر واحد + طرق الدخول تحت بعض بنفس المقاس */
function SignInGate({ o, icon, title, line }: { o: Props['o']; icon: OnlineIconName; title: string; line: string }) {
  return (
    <Card tone="glass" className="my-auto p-5">
      <div className="flex flex-col items-center text-center">
        <span className="grid h-24 w-24 place-items-center rounded-full ring-4 ring-white/70" style={{ background: 'var(--th-head-grad)', boxShadow: '0 8px 0 var(--g-night-25)' }}>
          <OIcon name={icon} size={54} />
        </span>
        <h3 className="mt-3 text-[length:var(--g-fs-20)] font-black text-white">{title}</h3>
        <p className="mt-1 max-w-[34ch] text-[length:var(--g-fs-14)] font-bold leading-relaxed text-white/80">{line}</p>
        {!o.configured && <p className="mt-2 text-[length:var(--g-fs-12)] font-bold text-[var(--c-red)]">الأونلاين مش متصل دلوقتي. لسه تقدر تلعب كضيف.</p>}
        <div className="mt-4 flex w-full max-w-[300px] flex-col gap-2">
          <Button variant="gold" className="w-full" disabled={o.busy || !providerEnabled('google')} onClick={() => { sfx.click(); void o.login('google'); }}>سجّل الدخول بجوجل</Button>
          <Button variant="primary" className="w-full" disabled={o.busy || !providerEnabled('facebook')} onClick={() => { sfx.click(); void o.login('facebook'); }}>{providerEnabled('facebook') ? 'سجّل الدخول بفيسبوك' : 'فيسبوك قريبًا'}</Button>
        </div>
      </div>
    </Card>
  );
}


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
      {!o.signedIn && <SignInGate o={o} icon="profile" title="حسابك" line="سجّل دخولك عشان تحفظ تقدمك وعملاتك وتلعب مع صحابك من أي جهاز." />}
      <div className="relative overflow-hidden rounded-3xl border-[4px] border-[var(--k-ffc22e)] p-4 text-white shadow-[0_8px_0_var(--g-night-45)]" style={{ background: 'var(--th-head-grad)' }}>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"><div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[#2a1a66] blur-2xl" /></div>
        <div className="relative flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { sfx.click(); setPicking((v) => !v); }} aria-label="غيّر شخصيتك" className="shrink-0">
              <span className="block rounded-full bg-gradient-to-b from-[var(--k-ffe58a)] to-[var(--k-d98a00)] p-0.5 shadow-[0_4px_0_var(--g-night-40)]"><Face name={p.name} photo={p.photoURL} size={64} charId={p.charId} /></span>
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[length:var(--g-fs-22)] font-black leading-tight">{p.name}</div>
              {o.signedIn && auth?.currentUser?.email && <div dir="ltr" className="truncate text-right text-[length:var(--g-fs-12)] font-bold text-white/85">{auth.currentUser.email}</div>}
            </div>
            <button type="button" onClick={() => { sfx.click(); setPicking((v) => !v); }} aria-label="غيّر شخصيتك" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--c-panel)] ring-2 ring-[var(--k-ffc22e)]">
              <OIcon name="edit" size={20} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="relative grid shrink-0 place-items-center"><OIcon name="level" size={40} /><b className="absolute text-[length:var(--g-fs-14)] font-black text-white" style={{ top: 10 }}>{p.level}</b></span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 text-[length:var(--g-fs-11)] font-extrabold text-white">مستوى {p.level} · {fmt(p.xp - lvStart)} / {fmt(Math.max(1, lvEnd - lvStart))} خبرة</div>
              <ProgressBar value={p.xp - lvStart} max={Math.max(1, lvEnd - lvStart)} h={9} />
            </div>
          </div>
        </div>
        <div className="relative mt-3 grid grid-cols-3 gap-2">
          {([['coin', 'العملات', fmt(p.coins)], ['crown', 'فوز', fmt(p.wins)], ['dice', 'مباريات', fmt(p.games)]] as [OnlineIconName, string, string][]).map(([ic, l, v]) => (
            <div key={l} className="flex flex-col items-center rounded-2xl bg-[#1b1340] px-1 py-2 ring-1 ring-white"><OIcon name={ic} size={30} /><b className="text-[length:var(--g-fs-17)] font-black leading-none text-[var(--k-ffe58a)]">{v}</b><span className="mt-0.5 text-[length:var(--g-fs-11)] font-bold text-white/85">{l}</span></div>
          ))}
        </div>
        {o.signedIn && (
          <div className="relative mt-3 flex items-center gap-2 rounded-2xl bg-[#1b1340] px-3 py-2 ring-1 ring-white">
            <div className="min-w-0 flex-1"><div className="text-[length:var(--g-fs-11)] font-bold text-white/85">كود صاحبك</div><b className="text-[length:var(--g-fs-20)] tracking-[.25em] text-[var(--k-ffe58a)]">{p.friendCode}</b></div>
            <Button size="xs" variant="gold" onClick={() => { sfx.click(); void copyCode(); }}><span className="flex items-center gap-1"><OIcon name="copy" size={16} />{copied ? 'اتنسخ' : 'انسخ'}</span></Button>
            <Button size="xs" variant="primary" onClick={() => void o.logout()}>خروج</Button>
          </div>
        )}
        {picking && (
          <div className="relative mt-3 grid grid-cols-4 gap-2">
            {CHARS.map((c) => (
              <button key={c.id} type="button" onClick={() => void pickChar(c.id)}
                className={`flex flex-col items-center gap-1 rounded-2xl bg-[#2a1a66] px-1 py-2 ring-2 transition ${p.charId === c.id ? 'ring-[var(--c-orange)] bg-[#2a1a66]' : 'ring-white/35'}`}>
                <Character id={c.id} crop="face" size={44} still />
                <span className="text-[length:var(--g-fs-13)] font-black text-white">{c.name}</span>
                {p.charId === c.id && <span className="text-[length:var(--g-fs-10)] font-black text-[var(--c-green2)]">شخصيتك</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <Card tone="glass" className="p-4">
        <Head icon="gift" right={<Chip color="var(--k-96550a)">{fmt(p.streak)} يوم ورا بعض</Chip>}>هدية الدخول اليومية</Head>
        <div className="grid grid-cols-7 gap-1.5">
          {DAILY_CYCLE.map((c, i) => (
            <div key={i} className={`rounded-xl px-1 py-2 text-center text-[length:var(--g-fs-11)] font-black ring-2 ${i === day && st.ready ? 'bg-[var(--c-gold)] ring-[var(--c-orange)] a-glow' : i < (st.ready ? day : p.streak % 7 || 7) ? 'bg-[#2f7d52] ring-[var(--c-green2)]' : 'bg-[#2a1a66] ring-white/35'}`}>
              <div>يوم {i + 1}</div><div className="flex justify-center"><IconCoin size={20} /></div><div>{fmt(c / 1000)}ك</div>
            </div>
          ))}
        </div>
        <Button className="mt-3 w-full" variant={st.ready ? 'gold' : 'primary'} disabled={!st.ready} shine={st.ready}
          onClick={async () => { sfx.click(); const r = await o.daily(); say(r.ok ? `خدت هدية اليوم ${r.day}: ${fmt(r.coins)} عملة` : 'خدت هدية النهارده. ارجع بعد شوية.'); }}>
          {st.ready ? 'استلم هديتك' : `الهدية الجاية بعد ${hhmm(st.nextInMs)}`}
        </Button>
      </Card>

      <Card tone="glass" className="p-4">
        <Head icon="tasks">مهام النهارده</Head>
        <div className="flex flex-col gap-2">
          {TASKS.map((t) => {
            const pr = taskProgress(p, tasks, t.id);
            const can = !pr.claimed && pr.have >= pr.need;
            return (
              <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-[#2a1a66] px-3 py-2 ring-1 ring-white/35">
                <OIcon name={TASK_ICON[t.id] ?? 'level'} size={34} />
                <div className="min-w-0 flex-1"><div className="text-[length:var(--g-fs-14)] font-black text-white">{t.title}</div><div className="text-[length:var(--g-fs-12)] font-bold text-[#c9b6ff]">{t.desc}</div></div>
                <Button size="xs" variant={can ? 'gold' : 'primary'} disabled={!can}
                  onClick={async () => { sfx.click(); await o.task(t.id); say(`مهمة خلصت: استلمت ${fmt(t.coins)} عملة`); }}>
                  {pr.claimed ? 'اتعملت' : can ? <span className="flex items-center gap-1">استلم <Coins k={t.coins} /></span> : <span className="flex items-center gap-1">{Math.min(pr.have, pr.need)}/{pr.need} · <Coins k={t.coins} /></span>}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card tone="glass" className="p-4">
        <Head icon="level">الجوائز</Head>
        <div className="flex flex-col gap-2">
          {PRIZES.map((z, zi) => {
            const done = p.claimedPrizes.includes(z.id), can = z.check(p);
            return (
              <div key={z.id} className="flex items-center gap-2 rounded-2xl bg-[#2a1a66] px-3 py-2 ring-1 ring-white/35">
                <OIcon name={PRIZE_ICON[zi % PRIZE_ICON.length]} size={34} />
                <div className="min-w-0 flex-1"><div className="text-[length:var(--g-fs-14)] font-black text-white">{z.title}</div><div className="text-[length:var(--g-fs-12)] font-bold text-[#c9b6ff]">{z.desc}</div></div>
                <Button size="xs" variant={can && !done ? 'gold' : 'primary'} disabled={done || !can}
                  onClick={async () => { sfx.click(); await o.prize(z.id); say(`استلمت ${fmt(z.coins)} عملة`); }}>
                  {done ? 'اتاخدت' : can ? <span className="flex items-center gap-1">استلم <Coins k={z.coins} /></span> : <Coins k={z.coins} />}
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
  if (!o.signedIn) return <SignInGate o={o} icon="friends" title="أصحابك" line="سجّل دخولك عشان تضيف أصحاب بكود، وتشوف مستواهم وتلعبوا مع بعض." />;
  const p = o.profile;
  const link = social.inviteLink(p.friendCode);
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: 'بنك الحظ', text: 'تعالى العب معايا بنك الحظ', url: link }); else { await navigator.clipboard.writeText(link); say('اتنسخ رابط الدعوة'); } } catch { /* cancelled */ }
  };
  return (
    <>
      <Card tone="glass" className="p-4">
        <Head icon="friends">ضيف صاحب</Head>
        <div className="flex gap-2">
          <input dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))} placeholder="كود الصاحب"
            className="min-w-0 flex-1 rounded-xl border-2 border-white/60 bg-[#2a1a66] px-3 py-2 text-center text-[length:var(--g-fs-18)] font-black tracking-widest text-white" />
          <Button variant="gold" onClick={async () => { try { const f = await social.findByFriendCode(code); setFound(f); if (!f) say('مفيش لاعب بالكود ده'); } catch { say('حصلت مشكلة في البحث'); } }}>بحث</Button>
        </div>
        {found && (
          <div className="mt-2 flex items-center gap-2 rounded-2xl bg-[#2a1a66] px-3 py-2">
            <Face name={found.name} photo={found.photoURL} /><span className="flex-1 text-[length:var(--g-fs-15)] font-black text-white">{found.name} · مستوى {found.level}</span>
            <Button size="sm" variant="gold" onClick={async () => { try { await social.sendFriendRequest(p, found.uid); say('اتبعت الطلب'); setFound(null); } catch { say('مقدرناش نبعت الطلب'); } }}>إضافة</Button>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between text-[length:var(--g-fs-13)] font-extrabold text-white">
          <span>كودك: <b className="tracking-widest">{p.friendCode}</b></span><Button size="xs" variant="primary" onClick={() => void share()}>شارك الدعوة</Button>
        </div>
        <p className="mt-2 text-[length:var(--g-fs-11)] font-bold text-[#c9b6ff]">أصحاب فيسبوك اللي بيلعبوا اللعبة هيظهروا لما يسجلوا بنفس الطريقة. فيسبوك مش بيسمح بقايمة الأصحاب كاملة، فالدعوة بالرابط أو الكود.</p>
      </Card>
      {o.requests.length > 0 && (
        <Card tone="glass" className="p-4">
          <Head icon="users">طلبات صداقة</Head>
          {o.requests.map((r) => (
            <div key={r.id} className="mb-1 flex items-center gap-2 rounded-2xl bg-[#2a1a66] px-3 py-2">
              <Face name={r.fromName} photo={r.fromPhoto} /><span className="flex-1 text-[length:var(--g-fs-14)] font-black text-white">{r.fromName}</span>
              <Button size="xs" variant="gold" onClick={() => void social.respondRequest(p, r, true)}>قبول</Button>
              <Button size="xs" variant="primary" onClick={() => void social.respondRequest(p, r, false)}>رفض</Button>
            </div>
          ))}
        </Card>
      )}
      <Card tone="glass" className="p-4">
        <Head icon="friends">أصحابي ({o.friends.length})</Head>
        {o.friends.length === 0 && <p className="text-[length:var(--g-fs-13)] font-bold text-[#c9b6ff]">لسه مفيش أصحاب. ابعت الكود أو الرابط.</p>}
        {o.friends.map((f) => (
          <div key={f.uid} className="mb-1 flex items-center gap-2 rounded-2xl bg-[#2a1a66] px-3 py-2">
            <Face name={f.name} photo={f.photoURL} /><span className="flex-1 text-[length:var(--g-fs-14)] font-black text-white">{f.name}</span>
            <Button size="xs" variant="primary" onClick={() => void social.removeFriend(p, f.uid)}>حذف</Button>
          </div>
        ))}
      </Card>
    </>
  );
}

/** محادثة اللوبي: تشاور قبل المباراة (رسائل نص بين اللاعبين في الغرفة). */
function ChatBox({ code, meUid, meName }: { code: string; meUid: string; meName: string }) {
  const [msgs, setMsgs] = useState<rooms.ChatMsg[]>([]);
  const [txt, setTxt] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => rooms.watchChat(code, setMsgs), [code]);
  useEffect(() => { const e = box.current; if (e) e.scrollTop = e.scrollHeight; }, [msgs.length]);
  const send = () => { const t = txt.trim(); if (!t) return; setTxt(''); void rooms.sendChat(code, { uid: meUid, name: meName }, t); };
  return (
    <Card tone="glass" className="flex flex-col gap-2 p-4">
      <div className="text-sm font-black">محادثة اللوبي</div>
      <div ref={box} className="flex h-[150px] flex-col gap-1.5 overflow-y-auto rounded-2xl bg-black/20 p-2.5" aria-live="polite">
        {msgs.length === 0 && <p className="m-auto text-center text-[length:var(--g-fs-12)] font-bold text-white/85">اتشاوروا هنا قبل ما تبدأوا: الشخصيات والإعدادات.</p>}
        {msgs.map((m, i) => (
          <div key={`${m.uid}${m.at}${i}`} className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-[length:var(--g-fs-13)] font-bold leading-snug ${m.uid === meUid ? 'self-start bg-[var(--c-gold2)] text-[var(--c-brown)]' : 'self-end bg-[#1b1340] text-white'}`}>
            {m.uid !== meUid && <div className="text-[length:var(--g-fs-10-5)] font-black text-[#c9b6ff]">{m.name}</div>}{m.t}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={txt} onChange={(e) => setTxt(e.target.value.slice(0, 200))} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} placeholder="اكتب رسالة..." aria-label="رسالة"
          className="min-w-0 flex-1 rounded-xl bg-[#1b1340] px-3 py-2 text-[length:var(--g-fs-14)] font-bold text-white outline-none placeholder:text-white/50 focus:ring-2 focus:ring-[var(--c-gold2)]" />
        <Button variant="primary" onClick={send}>إرسال</Button>
      </div>
    </Card>
  );
}

/** اللعب العشوائي (اللعبة بتجمع لاعبين ميعرفوش بعض) لسه متبنيش كطور: الأونلاين دلوقتي غرف بس. الكود جاهز ورا العلم ده. */
const MATCHMAKING = false; // اللعب العشوائي: rooms.quickMatch / watchOpenRooms جاهزين، لسه مفيش واجهة ليهم

const defaultCfg = (countryId = 'eg'): RoomCfg => ({ countryId, rounds: 30, endMode: 'timed', startCash: countryOf(countryId).economy.startingBalance, installments: true, auctions: true });
const cfgOf = (r: OnlineRoomDoc): RoomCfg => r.cfg ?? defaultCfg();

function Seg<T extends number | string | boolean>({ value, set, opts, disabled, cols }: { value: T; set: (v: T) => void; opts: [T, string][]; disabled?: boolean; cols?: number }) {
  const equal = cols !== undefined; /* شبكة متساوية لأزرار عدد اللاعبين بس */
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols ?? opts.length}, minmax(0,1fr))` }}>
      {opts.map(([v, l]) => (
        <button key={String(v)} tabIndex={disabled ? -1 : 0} onClick={() => { sfx.click(); set(v); }}
          aria-pressed={value === v}
          className={equal
            ? `btn-3d flex h-9 items-center justify-center whitespace-nowrap rounded-xl text-[length:var(--g-fs-13)] font-black ${disabled ? 'pointer-events-none' : ''} ${value === v ? 'bg-[var(--c-gold2)] text-[var(--c-brown)] shadow-[0_4px_0_var(--k-b27400)] ring-2 ring-[var(--c-gold)]' : 'bg-[var(--g-white-15)] text-white shadow-[0_4px_0_rgba(0,0,0,.35)] ring-2 ring-[rgba(245,185,20,0.55)]'} ${disabled && value !== v ? 'opacity-50' : ''}`
            : `btn-3d rounded-xl px-2 py-2 text-sm font-black ${disabled ? 'pointer-events-none' : ''} ${value === v ? 'bg-[var(--c-gold2)] text-[var(--c-brown)] shadow-[0_4px_0_var(--k-b27400)]' : 'bg-[var(--g-white-15)] text-white ring-1 ring-white/20'} ${disabled && value !== v ? 'opacity-50' : ''}`}>{l}</button>
      ))}
    </div>
  );
}
const Label = ({ children }: { children: React.ReactNode }) => <span className="text-[length:var(--g-fs-12-5)] font-black text-white sm:text-[length:var(--g-fs-13-5)]">{children}</span>;

/** شاشة الدولة/المحافظات بنفس شكل النسخة المحلية. صاحب الغرفة بس بيغيّر. */
function CountryBlock({ countryId, onChange, readOnly }: { countryId: string; onChange?: (id: string) => void; readOnly?: boolean }) {
  const country = countryOf(countryId);
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label>{readOnly ? 'الدولة (صاحب الغرفة بيحددها)' : 'اختر الدولة'}</Label>
        {readOnly
          ? <div className="flex items-center gap-3 rounded-2xl bg-[#2a1a66] px-4 py-3 ring-1 ring-white"><FlagBadge id={country.id} size={28} /><div><div className="text-[length:var(--g-fs-15)] font-black text-white">{country.nameAr}</div><div className="text-[length:var(--g-fs-11)] font-bold text-white/85">{country.currency.symbol} · {country.currency.nameAr}</div></div></div>
          : <CountrySelect value={country.id} onChange={(c) => onChange?.(c.id)} ariaLabel="اختر الدولة" />}
      </div>
      <div className="flex min-h-0 flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <Label>{country.adminUnit.many}</Label>
          <span className="rounded-full bg-[#3b2796] px-2.5 py-0.5 text-[length:var(--g-fs-10-5)] font-black text-white/85">{regionCount(country)}</span>
        </div>
        <RegionGroups country={country} />
      </div>
    </>
  );
}

/** إعدادات الغرفة بشكل إعدادات الدخول المحلي. اللي بيعدّل فيها صاحب الغرفة بس؛ الباقي بيشوفها للقراءة. */
function SettingsPanel({ max, cfg, onChange, readOnly }: { max: number; cfg: RoomCfg; onChange: (max: number, cfg: RoomCfg) => void; readOnly?: boolean }) {
  const base = countryOf(cfg.countryId).economy.startingBalance;
  const cash: [number, string][] = [0.6, 1, 1.5].map((k) => { const v = nice(base * k); return [v, `${parseFloat((v / (v >= 1_000_000 ? 1_000_000 : 1000)).toFixed(v >= 1_000_000 ? 1 : 0))} ${v >= 1_000_000 ? 'مليون' : 'ألف'}`]; });
  if (!cash.some(([v]) => v === cfg.startCash)) cash.push([cfg.startCash, fmt(cfg.startCash)]);
  const row = (label: string, body: React.ReactNode) => <div><div className="mb-2 text-sm font-black text-white">{label}</div>{body}</div>;
  const lock = readOnly ? 'pointer-events-none opacity-70' : '';
  return (
    <Card tone="glass" className="flex flex-col gap-5 p-5">
      {row('عدد اللاعبين', <Seg cols={4} value={max} disabled={readOnly} set={(n) => onChange(n, cfg)} opts={[[2, '2 لاعبين'], [3, '3 لاعبين'], [4, '4 لاعبين'], [5, '5 لاعبين'], [6, '6 لاعبين'], [7, '7 لاعبين'], [8, '8 لاعبين']]} />)}
      {row('نهاية المباراة', <Seg value={cfg.endMode} disabled={readOnly} set={(m) => onChange(max, { ...cfg, endMode: m })} opts={[['timed', 'جولات محددة'], ['open', 'مفتوحة لحد الإفلاس']]} />)}
      {cfg.endMode === 'timed' && row('عدد الجولات', <Seg value={cfg.rounds} disabled={readOnly} set={(n) => onChange(max, { ...cfg, rounds: n })} opts={[[20, '20 جولة'], [30, '30 جولة'], [45, '45 جولة']]} />)}
      {row('الرصيد الابتدائي', <Seg value={cfg.startCash} disabled={readOnly} set={(n) => onChange(max, { ...cfg, startCash: n })} opts={cash} />)}
      <div className={lock}><Toggle on={cfg.installments} onChange={(v) => onChange(max, { ...cfg, installments: v })} label="التقسيط" hint="مقدّم 30% + 4 أقساط مع كل لفة" /></div>
      <div className={lock}><Toggle on={cfg.auctions} onChange={(v) => onChange(max, { ...cfg, auctions: v })} label="المزادات" hint="العقار اللي ما اتشتراش بيتباع بالمزاد" /></div>
    </Card>
  );
}


function PlayTab({ o, say, onStart, quickOnly }: Props & { onStart: (s: SeatConfig[], c: string, cfg?: RoomCfg) => void; quickOnly?: boolean }) {
  const p = o.profile;
  const [code, setCode] = useState('');
  const [join, setJoin] = useState('');
  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [char, setChar] = useState<CharId>(CHARS.some((c) => c.id === p.charId) ? (p.charId as CharId) : 'youssef');
  const [myName, setMyName] = useState(p.name);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pub, setPub] = useState(false);
  const [searching, setSearching] = useState(false);
  const [max, setMax] = useState(4);
  const [cfg, setCfg] = useState<RoomCfg>(() => defaultCfg());
  const nameEdited = useRef(false);
  // الاسم يتبع حساب الدخول لحد ما اللاعب يعدّله بنفسه (الملف بيتحمّل بعد أول رسم)
  useEffect(() => { if (p.name && !nameEdited.current) setMyName(p.name); }, [p.name]);
  const named = { ...p, name: myName.trim().slice(0, 16) || p.name };

  useEffect(() => { if (!code) return; return rooms.watchRoom(code, (r) => { setRoom(r); if (!r) { setCode(''); forgetRoom(); } }); }, [code]);
  const saved = rememberedRoom();
  const isHost = room?.hostId === p.uid;
  // صاحب الغرفة بيجدد نبضة اللوبي عشان الغرفة تفضل ظاهرة للي بيدوّر
  useEffect(() => {
    if (!code || !isHost || room?.status !== 'lobby') return;
    const t = window.setInterval(() => { void rooms.touchRoom(code); }, rooms.LOBBY_BEAT_MS);
    return () => window.clearInterval(t);
  }, [code, isHost, room?.status]);
  const [entered, setEntered] = useState(false);
  useEffect(() => { if (!room || room.players.length < room.maxPlayers) setEntered(false); }, [room?.players.length, room?.maxPlayers, !room]); // eslint-disable-line react-hooks/exhaustive-deps
  // لو اتنين دوّروا مع بعض وفتحوا غرفتين، واحد منهم ينتقل للتاني
  useEffect(() => {
    if (!searching || !room || !isHost || room.players.length !== 1 || room.status !== 'lobby') return;
    const t = window.setInterval(() => { void rooms.mergeQuick(named, room.code, char).then((c) => { if (c) enter(c); }).catch(() => {}); }, 6000);
    return () => window.clearInterval(t);
  }, [searching, room, isHost]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (room && room.players.length > 1) setSearching(false); }, [room]);
  useEffect(() => {
    if (!room || room.status !== 'playing' || started) return;
    setStarted(true);
    // المقاعد = اللي في الغرفة فعلًا بشخصياتهم اللي اختاروها. مفيش تعبئة ولا اختيار تلقائي.
    const seats: SeatConfig[] = room.players.map((x) => ({ id: x.charId as CharId, kind: x.isBot ? ('bot' as const) : ('human' as const), level: x.isBot ? ('medium' as BotLevel) : undefined, label: x.isBot ? undefined : x.name, color: x.color }));
    onStart(seats, room.code, cfgOf(room));
  }, [room, started, onStart]);

  if (!o.signedIn) return <SignInGate o={o} icon="room" title="الغرف" line="سجّل دخولك عشان تعمل غرفة بكود 6 حروف أو تنضم لغرفة أصحابك." />;
  const err = (e: unknown) => say({ 'not-found': 'مفيش غرفة بالكود ده', full: 'الغرفة مليانة', started: 'المباراة بدأت', 'char-taken': 'الشخصية دي واخدها لاعب تاني. اختار غيرها.' }[(e as Error).message] ?? 'حصلت مشكلة');
  const me = room?.players.find((x) => x.uid === p.uid);
  const canStart = !!room && isHost && room.players.length >= 2 && room.players.every((x) => x.ready || x.isBot);
  const enter = (c: string) => { setStarted(false); setCode(c); };
  const quick = async () => {
    sfx.click(); setBusy(true); setSearching(true);
    try { const r = await rooms.quickMatch(named, char, { maxPlayers: rooms.QUICK_MAX, cfg: defaultCfg() }); enter(r.code); }
    catch (e) { setSearching(false); err(e); }
    setBusy(false);
  };
  const cancelQuick = () => { if (room) void rooms.leaveRoom(room.code, p.uid); forgetRoom(); setCode(''); setRoom(null); setSearching(false); };
  const pickChar = (id: CharId) => {
    sfx.click(); setChar(id); if (code) void rooms.setRoomChar(code, p.uid, id);
  };

  const nameCard = (
    <Card tone="glass" className="flex items-center gap-4 p-4">
      <OIcon name="edit" size={26} />
      <div className="min-w-0 flex-1">
        <div className="mb-2 text-[length:var(--g-fs-15)] font-black text-[var(--c-gold)]">اسمك في اللعبة</div>
        <input value={myName} onChange={(e) => { nameEdited.current = true; setMyName(e.target.value.slice(0, 16)); }} placeholder="أنت" maxLength={16} aria-label="اسمك في اللعبة"
          className="w-full rounded-2xl border-2 border-white bg-[#1b1340] px-3 py-2.5 text-[length:var(--g-fs-20)] font-black text-white outline-none placeholder:text-white/50 focus:ring-2 focus:ring-[var(--c-gold2)]" />
        <p className="mt-2 text-[length:var(--g-fs-11)] font-bold text-white/85">الشخصية واللون والإعدادات بتتحدد جوه الغرفة مع اللاعبين.</p>
      </div>
    </Card>
  );
  /** اختيار الشخصية واللون جوه اللوبي. الشخصية ممكن تتكرر، بس اللون لازم يفرق. */
  const charPicker = !room ? null : (
    <>
      <div className="flex flex-col gap-2">
        <Title3D size="md">اختار شخصيتك ولونك</Title3D>
        <p className="text-[length:var(--g-fs-12)] font-extrabold text-white/85">تقدر تختار نفس شخصية لاعب تاني، بس لونك لازم يختلف عنه</p>
      </div>
      <div className="grid grid-cols-2 gap-4 pt-2">
        {CHARS.map((c) => {
          const on = c.id === (me?.charId ?? char);
          const by = room.players.find((x) => x.uid !== p.uid && x.charId === c.id);
          const col = on ? (me?.color ?? c.color) : c.color;
          return (
            <button key={c.id} onClick={() => pickChar(c.id)} className="btn-3d relative flex w-full flex-col items-center gap-3 rounded-3xl p-3 text-white transition"
              style={{ background: on ? `linear-gradient(160deg, ${col}, ${c.dark})` : '#241255', boxShadow: on ? `0 0 0 4px var(--c-white), 0 8px 0 ${c.dark}` : '0 0 0 2px #4b32a0', transform: on ? 'translateY(-4px)' : undefined }}>
              {on && <span className="absolute right-2 top-1.5 rounded-full bg-[#1b1340] px-2 text-[length:var(--g-fs-11)] font-black text-white ring-1 ring-white/60">✔ مختار</span>}
              {by && <span className="absolute left-2 top-1.5 max-w-[60%] truncate rounded-full bg-[#1b1340] px-2 text-[length:var(--g-fs-10-5)] font-black text-white ring-1 ring-white/40">مع {by.name}</span>}
              <span className="flex w-full items-center justify-center leading-none"><Character id={c.id} mood={on ? 'cheer' : 'idle'} size={88} /></span>
              <span className="font-display text-xl font-extrabold">{c.name}</span>
              <span className="text-[length:var(--g-fs-11)] font-bold leading-tight text-white">{c.bio}</span>
            </button>
          );
        })}
      </div>
      <Card tone="glass" className="flex flex-col gap-3 p-4">
        <ColorSwatches label="لون لاعبك (بيظهر على القطعة والملكية)" value={me?.color} taken={room.players.filter((x) => x.uid !== p.uid).map((x) => x.color)}
          onChange={(hex) => { void rooms.setRoomColor(room.code, p.uid, hex); }} />
      </Card>
    </>
  );

  const lobby = !!room && (room.public && room.status === 'lobby' && !entered ? <QuickSearch room={room} myUid={p.uid} onCancel={cancelQuick} onEnter={() => setEntered(true)} /> : (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display min-w-0 flex-1 whitespace-nowrap text-[length:var(--g-fs-20)] font-extrabold leading-none text-[var(--c-gold)]">غرفة <b className="tracking-widest">{room.code}</b></h3>
        <Chip color="var(--c-panel)">{room.players.length}/{room.maxPlayers} لاعبين</Chip>
        <button type="button" onClick={() => { void rooms.leaveRoom(room.code, p.uid); forgetRoom(); setCode(''); setRoom(null); }} className="inline-flex items-center rounded-full px-3 py-0.5 text-xs font-extrabold" style={{ background: 'var(--c-white)', color: '#5b21b6', border: '1.5px solid #5b21b633' }}>خروج</button>
      </div>
      <Card tone="glass" className="flex flex-col gap-2 p-4">
        {room.players.map((x) => (
          <div key={x.uid} className="flex items-center gap-3 rounded-2xl bg-[#2a1a66] px-3 py-2 ring-1 ring-white/12">
            <span className="rounded-full p-0.5" style={{ background: x.color ?? '#fff' }}><Face name={x.name} photo={x.photoURL} charId={x.charId} /></span>
            <span className="min-w-0 flex-1 truncate text-[length:var(--g-fs-14)] font-black text-white">{x.uid === room.hostId && <span className="ml-1 inline-block align-middle"><OIcon name="crown" size={20} /></span>}{x.name}{x.uid === p.uid ? ' (أنت)' : ''} <span className="text-[length:var(--g-fs-11)] font-bold text-white/85">· {CHARS.find((c) => c.id === x.charId)?.name}</span></span>
            <Chip color={x.ready || x.isBot ? 'var(--c-green)' : 'var(--k-6b5fa0)'}>{x.ready || x.isBot ? 'جاهز' : 'مش جاهز'}</Chip>
          </div>
        ))}
        {isHost && <button type="button" disabled={room.players.length >= room.maxPlayers} onClick={() => void rooms.addBotToRoom(room.code, p.uid, CHARS.map((c) => c.id).find((c) => !room.players.some((x) => x.charId === c)) ?? 'mona')} className="w-full rounded-2xl border-2 border-dashed px-3 py-3 text-[length:var(--g-fs-15)] font-black disabled:opacity-55" style={{ borderColor: 'var(--c-gold)', background: '#2b1a66', color: 'var(--c-gold)' }}>＋ أضف كمبيوتر</button>}
      </Card>
      {charPicker}
      <ChatBox code={room.code} meUid={p.uid} meName={me?.name ?? p.name} />
      <div className="flex flex-col gap-2">
        <Title3D size="md">{isHost ? 'إعدادات الغرفة (انت اللي بتحدد)' : 'إعدادات الغرفة (صاحب الغرفة بيحددها)'}</Title3D>
      </div>
      <CountryBlock countryId={cfgOf(room).countryId} readOnly={!isHost}
        onChange={(id) => { void rooms.updateRoomSettings(room.code, p.uid, { maxPlayers: room.maxPlayers, cfg: { ...cfgOf(room), countryId: id, startCash: countryOf(id).economy.startingBalance } }); }} />
      <SettingsPanel max={room.maxPlayers} cfg={cfgOf(room)} readOnly={!isHost}
        onChange={(m, c) => { void rooms.updateRoomSettings(room.code, p.uid, { maxPlayers: m, cfg: c }); }} />
      {isHost && MATCHMAKING && <Seg value={!!room.public} set={(v) => { void rooms.updateRoomSettings(room.code, p.uid, { public: v }); }} opts={[[true, 'مفتوحة لأي لاعب'], [false, 'خاصة بالكود']]} />}
      <div className="h-2 shrink-0" aria-hidden />
      <div className="flex flex-col gap-2 py-4">
        {!isHost && <Button variant="gold" size="xl" glow onClick={() => void rooms.setReady(room.code, p.uid, !me?.ready)}>{me?.ready ? 'مش جاهز' : 'أنا جاهز'}</Button>}
        {isHost && (canStart
          ? <Button variant="gold" size="xl" glow shine onClick={() => void rooms.startRoom(room.code, p.uid)}>ابدأ المباراة</Button>
          : <Button variant="primary" size="xl" disabled className="cursor-not-allowed">استنى اللاعبين يجهزوا</Button>)}
        <p className="text-center text-xs font-bold text-white drop-shadow-[0_1px_3px_rgba(10,4,32,.75)]">{isHost ? 'تبدأ المباراة لما كل اللاعبين يبقوا جاهزين' : 'اختار شخصيتك وادوس «أنا جاهز». المباراة بتبدأ لما صاحب الغرفة يبدأ'}</p>
      </div>
    </>
  ));

  return (
    <>
      {room ? lobby : (
        <>
          {nameCard}
          {saved && <Button className="w-full" variant="primary" style={BTN3D} onClick={() => { sfx.click(); enter(saved); }}>رجّعني للمباراة ({saved})</Button>}
          {quickOnly ? (
            <>
          <Button variant="gold" size="xl" glow shine className="w-full" disabled={busy} onClick={() => void quick()}><span className="flex items-center justify-center gap-2"><OIcon name="room" size={26} />العب مع ناس غريبة</span></Button>
          <p className="-mt-2 text-center text-[length:var(--g-fs-11)] font-bold text-white/85">من غير كود. بتتحط مع لاعب تاني (مصر، 30 جولة) وتبدأ لوحدها</p>
            </>
          ) : (
            <>
          <Card tone="glass" className="flex flex-col gap-2 p-4">
            <Title3D size="md">انضم بكود غرفة</Title3D>
            <div className="flex gap-2">
              <input dir="ltr" value={join} onChange={(e) => setJoin(e.target.value.toUpperCase().slice(0, 6))} placeholder="كود الغرفة"
                className="min-w-0 flex-1 rounded-xl bg-[#1b1340] px-3 py-2 text-center text-[length:var(--g-fs-18)] font-black tracking-widest text-white outline-none placeholder:text-white/50 focus:ring-2 focus:ring-[var(--c-gold2)]" />
              <Button variant="primary" style={BTN3D} onClick={async () => { sfx.click(); try { await rooms.joinRoom(named, join, char); enter(join); } catch (e) { err(e); } }}>انضم</Button>
            </div>
          </Card>
          {!creating ? (
            <Button variant="gold" size="xl" glow className="w-full" onClick={() => { sfx.click(); setCreating(true); }}><span className="flex items-center justify-center gap-2"><OIcon name="room" size={26} />إنشاء غرفة بإعداداتي</span></Button>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <Title3D size="md">دولتك ومحافظتك</Title3D>
                <p className="text-[length:var(--g-fs-12)] font-extrabold text-white/85">انت اللي بتحدد كل إعدادات الغرفة</p>
              </div>
              <CountryBlock countryId={cfg.countryId} onChange={(id) => setCfg({ ...cfg, countryId: id, startCash: countryOf(id).economy.startingBalance })} />
              <SettingsPanel max={max} cfg={cfg} onChange={(m, c) => { setMax(m); setCfg(c); }} />
              {MATCHMAKING && <Seg value={pub} set={setPub} opts={[[true, 'مفتوحة لأي لاعب'], [false, 'خاصة بالكود']]} />}
              <div className="py-4">
                <Button variant="gold" size="xl" glow shine className="w-full" disabled={busy} onClick={async () => { sfx.click(); setBusy(true); try { enter(await rooms.createRoom(named, char, [], { public: pub, maxPlayers: max, cfg })); setCreating(false); } catch (e) { err(e); } setBusy(false); }}>إنشاء الغرفة</Button>
              </div>
            </>
          )}
            </>
          )}
        </>
      )}
    </>
  );
}
