import { useEffect, useMemo, useState } from 'react';
import { Character } from '../art/Characters';
import { Glyph } from '../art/OnlineIcons';
import { Avatar, Button, Card, Chip, Dialog, IconButton } from '../ui/kit';
import { AutoFitText } from '../ui/AutoFit';
import { CHARS } from '../game/data';
import type { CharId } from '../game/data';
import { BOT_LEVELS, isValidRoomCode, normalizeRoomCode } from '../game/modes';
import type { BotLevel, SeatConfig } from '../game/modes';
import { MULTIPLAYER_URL, createMultiplayerClient, isMultiplayerConfigured } from '../net/multiplayer';
import type { ConnectionState, RoomSnapshot } from '../net/multiplayer';
import { sfx } from '../game/sfx';

const STATE_TEXT: Record<ConnectionState, { text: string; color: string }> = {
  unconfigured: { text: 'غير متصل — لا يوجد خادم', color: 'var(--c-red)' },
  idle: { text: 'جاهز — اضغط إنشاء أو انضمام', color: 'var(--k-8a7fbb)' },
  connecting: { text: 'بيحاول يتصل…', color: 'var(--c-gold-deep2)' },
  connected: { text: 'متصل بالخادم', color: 'var(--c-green2)' },
  error: { text: 'فشل الاتصال بالخادم', color: 'var(--c-red)' },
};

function Requirements({ onClose }: { onClose: () => void }) {
  const steps: [string, string][] = [
    ['1', 'شغّل خادم WebSocket حقيقي (Node/Socket.IO أو أي خدمة Realtime) على استضافة تدعم العمليات المستمرة — مثل Render أو Railway أو Fly.io أو VPS. GitHub Pages لا تشغّل خوادم.'],
    ['2', 'الخادم يستقبل رسائلك JSON: create_room / join_room / ready / add_bot / start / action، ويرد بـ room / error / game_start / state (التعريف موجود في src/net/multiplayer.ts).'],
    ['3', 'الخادم هو المرجع الوحيد للحالة: الغرفة، الأدوار، النرد، الشراء، المزاد. لا تُحسب النتائج على العميل.'],
    ['4', 'اضبط متغير البيئة VITE_MULTIPLAYER_URL=wss://your-server.example.com  قبل البناء أو التشغيل.'],
    ['5', 'فعّل wss (TLS) وCORS/Origin المناسب لموقع اللعبة، وحد 4 لاعبين لكل غرفة.'],
  ];
  return (
    <Dialog dw={720} dh={470} z={60}>
      <div dir="rtl" className="flex h-full w-full flex-col rounded-[var(--g-r-30)] border-[5px] border-[var(--th)] bg-[var(--c-cream)] p-5 text-[var(--c-ink)] shadow-[0_10px_0_var(--g-night-50)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[length:var(--g-fs-28)] font-extrabold">تشغيل الأونلاين — المتطلبات</h2>
          <button onClick={onClose} className="btn-3d grid h-9 w-9 place-items-center rounded-full bg-[var(--th)] text-lg font-black text-white">✕</button>
        </div>
        <div className="scroll-y mt-2 flex flex-1 flex-col gap-2 overflow-y-auto pl-1">
          {steps.map(([i, t]) => (
            <div key={t} className="flex items-start gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[var(--c-lav)]">
              <span className="text-[length:var(--g-fs-20)] leading-none">{i}</span>
              <span className="text-[length:var(--g-fs-13)] font-extrabold leading-snug">{t}</span>
            </div>
          ))}
        </div>
        <Button variant="gold" size="md" onClick={onClose} className="mt-3 w-full">تمام</Button>
      </div>
    </Dialog>
  );
}

export function OnlineRoom({
  onBack, onStart,
}: {
  onBack: () => void;
  onStart: (seats: SeatConfig[], roomCode: string) => void;
}) {
  const client = useMemo(() => createMultiplayerClient(), []);
  const configured = isMultiplayerConfigured();

  const [conn, setConn] = useState<ConnectionState>(client ? 'idle' : 'unconfigured');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [youId, setYouId] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState('لاعب');
  const [char, setChar] = useState<CharId>('youssef');
  const [joinCode, setJoinCode] = useState('');
  const [botLevel, setBotLevel] = useState<BotLevel>('medium');
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (!client) return;
    const offS = client.onState(setConn);
    const offR = client.onSnapshot((r, id) => { setRoom(r); setYouId(id); setError(''); });
    const offE = client.onError(setError);
    return () => { offS(); offR(); offE(); client.leave(); };
  }, [client]);

  const noServer = (msg: string) => setError(msg);
  const createRoom = () => {
    sfx.click();
    if (!client) return noServer('لا يمكن إنشاء غرفة: مفيش خادم مباريات مكوّن. اضبط VITE_MULTIPLAYER_URL الأول.');
    client.createRoom(name.trim() || 'لاعب', char);
  };
  const joinRoom = () => {
    sfx.click();
    const code = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(code)) return setError('كود الغرفة لازم يكون 6 حروف/أرقام');
    if (!client) return noServer('لا يمكن الانضمام: مفيش خادم مباريات مكوّن.');
    client.joinRoom(code, name.trim() || 'لاعب', char);
  };
  const addBot = () => {
    sfx.click();
    if (!client || !room) return noServer('إضافة بوتات متاحة بعد الاتصال بغرفة حقيقية على الخادم.');
    const used = new Set(room.players.map((p) => p.charId));
    const free = CHARS.map((c) => c.id).find((c) => !used.has(c)) ?? 'mona';
    client.addBot(free, botLevel);
  };

  const isHost = !!room && room.players.some((p) => p.id === youId && p.isHost);
  const me = room?.players.find((p) => p.id === youId);
  const canStart = !!room && isHost && room.players.length >= 2 && room.players.every((p) => p.ready || p.isBot);

  const start = () => {
    if (!canStart || !room) return;
    if (!client) return;
    client.start();
    // عند وجود خادم حقيقي: الخادم هو اللي يوزّع حالة البداية، وهنا نبني المقاعد من الغرفة
    const lack = 4 - room.players.length;
    const used = new Set(room.players.map((p) => p.charId));
    const bots: SeatConfig[] = CHARS.map((c) => c.id)
      .filter((c) => !used.has(c))
      .slice(0, Math.max(0, lack))
      .map((id, i) => ({ id, kind: 'bot' as const, level: 'medium' as BotLevel, label: `كمبيوتر ${i + 1}` }));
    const seats: SeatConfig[] = [
      ...room.players.map((p) => ({ id: p.charId, kind: p.isBot ? ('bot' as const) : ('human' as const), level: p.isBot ? ('medium' as BotLevel) : undefined })),
      ...bots,
    ];
    onStart(seats, room.code);
  };

  const state = STATE_TEXT[conn];

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[[10, 16], [86, 22], [24, 82], [72, 70]].map(([x, y], i) => (
          <span key={i} className="a-twinkle absolute text-lg" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.5}s` }}><Glyph name="star" size={16} /></span>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1080px] flex-col gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[length:var(--g-fs-32)] font-extrabold leading-none text-[var(--c-gold)] drop-shadow-[0_3px_0_var(--k-7a1fb3)]">اللعب أونلاين</h2>
            <p className="text-[length:var(--g-fs-12)] font-extrabold text-white/70">غرفة خاصة بكود — من 2 إلى 4 لاعبين</p>
          </div>
          <span className="rounded-full px-3 py-1 text-[length:var(--g-fs-12)] font-black text-white shadow-[0_3px_0_var(--g-black-30)]" style={{ background: state.color }}>{state.text}</span>
        </div>

        {/* تنبيه صريح عندما لا يوجد خادم */}
        {!configured && (
          <div className="a-pop rounded-3xl border-[3px] border-[var(--c-gold)] bg-gradient-to-b from-[var(--k-3a1a10)]/95 to-[var(--k-2a1208)]/95 p-3 text-white shadow-[0_8px_0_var(--g-black-35)]">
            <div className="flex items-start gap-2">
              <span className="text-[length:var(--g-fs-26)]"><Glyph name="close" size={26} className="text-[var(--c-red)]" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[length:var(--g-fs-20)] font-extrabold text-[var(--c-gold)]">اللعب الجماعي غير متاح حاليًا</div>
                <p className="mt-0.5 text-[length:var(--g-fs-12-5)] font-extrabold leading-snug text-white/85">
                  اللعبة منشورة على GitHub Pages (استضافة ثابتة) — لا يمكنها استضافة خادم مباريات.
                  الواجهة والبروتوكول جاهزين في الكود، لكن <b>لا يوجد اتصال حقيقي</b>، ولذلك أزرار الإنشاء والانضمام والبدء معطّلة.
                </p>
              </div>
              <Button variant="gold" size="sm" onClick={() => setHelp(true)} className="shrink-0 !px-3 !py-1 !text-[length:var(--g-fs-13)]">المتطلبات</Button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[var(--c-red)]/90 px-3 py-2 text-[length:var(--g-fs-12-5)] font-black text-white shadow-[0_3px_0_var(--g-black-30)]"><Glyph name="bolt" size={14} className="inline-block align-[-2px]" /> {error}</div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-[1.05fr_1fr]">
          {/* إنشاء / انضمام */}
          <div className="flex flex-col gap-3">
            <Card tone="glass" className="flex flex-col gap-2 p-3">
              <div className="text-sm font-black text-white">بياناتك</div>
              <div className="flex gap-2">
                <input
                  value={name} onChange={(e) => setName(e.target.value.slice(0, 12))} placeholder="اسمك"
                  className="min-w-0 flex-1 rounded-xl border-2 border-white/25 bg-[var(--g-light-95)] px-3 py-1.5 text-[length:var(--g-fs-15)] font-black text-[var(--c-ink)] outline-none focus:border-[var(--c-gold2)]"
                />
                <select
                  value={char} onChange={(e) => setChar(e.target.value as CharId)} aria-label="شخصيتك"
                  className="rounded-xl border-2 border-white/25 bg-[var(--g-light-95)] px-2 py-1.5 text-[length:var(--g-fs-14)] font-black text-[var(--c-ink)] outline-none"
                >
                  {CHARS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Avatar id={char} size={38} mood="cheer" still={false} />
                <div className="text-[length:var(--g-fs-11-5)] font-bold text-white/70">هتظهر بالشخصية دي لأصحابك داخل الغرفة</div>
              </div>
            </Card>

            <Card tone="glass" className="flex flex-col gap-2 p-3">
              <div className="text-sm font-black text-white">غرفة جديدة</div>
              <Button variant="gold" size="md" disabled={!configured} onClick={createRoom} className="w-full">إنشاء غرفة خاصة</Button>
              <p className="text-[length:var(--g-fs-11)] font-bold text-white/60">الكود بيتم توليده على الخادم لضمان إنه فريد — مش على المتصفح.</p>
            </Card>

            <Card tone="glass" className="flex flex-col gap-2 p-3">
              <div className="text-sm font-black text-white">الانضمام بكود</div>
              <div className="flex gap-2">
                <input
                  value={joinCode} onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))} placeholder="ABC123" dir="ltr"
                  className="min-w-0 flex-1 rounded-xl border-2 border-white/25 bg-[var(--g-light-95)] px-3 py-1.5 text-center font-mono text-[length:var(--g-fs-18)] font-black tracking-[4px] text-[var(--c-ink)] outline-none focus:border-[var(--c-gold2)] disabled:opacity-60"
                  disabled={!configured}
                />
                <Button variant="green" size="md" disabled={!configured || !isValidRoomCode(joinCode)} onClick={joinRoom} className="!px-4">دخول</Button>
              </div>
              <p className="text-[length:var(--g-fs-11)] font-bold text-white/60">6 حروف/أرقام — من غير حروف ملتبسة (بدون O/0/I/1).</p>
            </Card>
          </div>

          {/* اللوبي */}
          <Card tone="dark" className="flex min-h-[280px] flex-col gap-2 p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-black text-white">اللاعبون {room ? `${room.players.length}/${room.maxPlayers}` : '0/4'}</div>
              {room && <span className="rounded-lg bg-[var(--g-white-15)] px-2 py-0.5 font-mono text-[length:var(--g-fs-13)] font-black text-white">{room.code}</span>}
            </div>

            <div className="flex flex-1 flex-col gap-2">
              {room ? room.players.map((p) => (
                <div key={p.id} className="flex items-center gap-2 rounded-2xl bg-[var(--g-white-10)] px-2 py-1.5 ring-1 ring-white/15">
                  <Avatar id={p.charId} size={34} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <AutoFitText text={`${p.name}${p.id === youId ? ' (أنت)' : ''}`} max={14} min={10} className="font-black text-white" />
                    <div className="text-[length:var(--g-fs-10-5)] font-bold text-white/60">{p.isBot ? 'كمبيوتر' : p.isHost ? 'صاحب الغرفة' : 'لاعب'}</div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[length:var(--g-fs-10-5)] font-black ${p.isBot || p.ready ? 'bg-[var(--c-green2)] text-white' : 'bg-[var(--g-white-20)] text-white/80'}`}>
                    {p.isBot ? 'بوت' : p.ready ? 'جاهز' : 'مش جاهز'}
                  </span>
                </div>
              )) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/20 p-4 text-center">
                  <span className="text-[length:var(--g-fs-38)] opacity-70"><Glyph name="users" size={38} /></span>
                  <div className="text-[length:var(--g-fs-13)] font-black text-white/80">لا توجد غرفة بعد</div>
                  <p className="text-[length:var(--g-fs-11-5)] font-bold leading-snug text-white/55">
                    {configured ? 'اعمل غرفة أو انضم بكود، وهتلاقي اللاعبين هنا بحالة الجاهزية.' : 'مافيش بيانات وهمية — اللاعبون هيظهروا هنا فقط بعد اتصال حقيقي بالخادم.'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="white" size="sm" disabled={!room || !me} onClick={() => { sfx.click(); client?.setReady(!me?.ready); }} className="!px-3">
                {me?.ready ? '✔ جاهز' : 'أنا جاهز'}
              </Button>
              <div className="flex items-center gap-1">
                <select
                  value={botLevel} onChange={(e) => setBotLevel(e.target.value as BotLevel)} aria-label="مستوى البوت"
                  className="rounded-lg bg-[var(--g-light-95)] px-1.5 py-1 text-[length:var(--g-fs-12)] font-black text-[var(--c-ink)]"
                >
                  {BOT_LEVELS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <Button variant="dark" size="sm" disabled={!room || !isHost || room.players.length >= 4} onClick={addBot} className="!px-2.5"><span className="inline-flex items-center gap-1"><Glyph name="bot" size={16} />بوت</span></Button>
              </div>
              <Button
                variant="gold" size="sm" disabled={!canStart} onClick={start}
                className="!px-3 !text-[length:var(--g-fs-13)]"
              >
                ابدأ المباراة
              </Button>
            </div>
            <div className="text-[length:var(--g-fs-10-5)] font-bold text-white/50">
              {!room ? 'ابدأ بعد إنشاء/الانضمام لغرفة على الخادم.' : !isHost ? 'صاحب الغرفة فقط هو اللي يبدأ.' : room.players.length < 2 ? 'محتاج لاعب تاني على الأقل.' : 'كل اللاعبين جاهزين — تقدر تبدأ.'}
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-1">
          <Chip color="var(--c-violet2)">مزامنة: النرد · الحركة · الشراء · الفلوس · الأدوار · الأحداث</Chip>
          <span className="rounded-full bg-[var(--g-white-10)] px-2 py-0.5 font-mono text-[length:var(--g-fs-10-5)] font-bold text-white/60" dir="ltr">
            VITE_MULTIPLAYER_URL {MULTIPLAYER_URL ? `= ${MULTIPLAYER_URL}` : 'غير مضبوط'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 pb-2">
          {CHARS.slice(0, 4).map((c) => <Character key={c.id} id={c.id} size={40} mood="idle" />)}
          <span className="text-[length:var(--g-fs-11)] font-bold text-white/45">حد أقصى 4 لاعبين لكل غرفة</span>
        </div>
      </div>

      {help && <Requirements onClose={() => setHelp(false)} />}
    </div>
  );
}
