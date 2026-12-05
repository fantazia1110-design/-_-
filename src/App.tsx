import { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './art/OnlineIcons';
import { StageCtx } from './ui/kit';
import { Gallery, MainMenu, Setup } from './screens/Menus';
import { Modes } from './screens/Modes';
import { OnlineHub } from './screens/OnlineHub';
import { useOnline } from './online';
import { Match } from './screens/Match';
import type { MatchRemote } from './screens/Match';
import * as rooms from './online/rooms';
import { stateToResume, rememberRoom, forgetRoom } from './online/resume';
import type { MatchSave } from './game/save';
import type { State as EngineState } from './game/engine';
import { CountryScreen } from './screens/Country';
import { SettingsScreen } from './screens/Settings';
import type { Settings } from './game/engine';
import type { GameMode, SeatConfig } from './game/modes';
import { DEFAULT_COUNTRY_ID, countryOf } from './game/countries';
import { RENT_GROWTH_PCT } from './game/data';
import type { Country } from './game/countries';
import { clearSave, readSave } from './game/save';
import { applyPrefs } from './game/prefs';

type Screen = 'menu' | 'modes' | 'online' | 'quick' | 'profile' | 'friends' | 'country' | 'setup' | 'match' | 'gallery' | 'settings';

const COUNTRY_KEY = 'bank-elhaz-country';
const readCountryId = () => {
  try { return localStorage.getItem(COUNTRY_KEY) || DEFAULT_COUNTRY_ID; } catch { return DEFAULT_COUNTRY_ID; }
};
const writeCountryId = (id: string) => { try { localStorage.setItem(COUNTRY_KEY, id); } catch { /* ignore */ } };

/** بوابة مباراة الأونلاين: بتحدد مقعد اللاعب ودوره (مضيف/ضيف) من الغرفة،
    وتبني قناة المزامنة (أكشنات + لقطات) وتمررها للماتش. */
function OnlineMatchGate({ settings, uid, onExit, onRestart, onGameOver }: {
  settings: Settings; uid: string;
  onExit: () => void; onRestart: () => void; onGameOver: (won: boolean) => void;
}) {
  const code = settings.roomCode!;
  const [seatInfo, setSeatInfo] = useState<{ seat: number; host: boolean } | null>(null);
  const [snap, setSnap] = useState<EngineState | null>(null);
  const verRef = useRef(0);
  const [gone, setGone] = useState(false);

  const hostIdRef = useRef('');
  const playersRef = useRef<rooms.RoomPlayer[]>([]);
  const absentRef = useRef<(uid: string, ms?: number) => boolean>(() => false);
  // undefined = لسه بنجهز المضيف، null = مباراة جديدة، غير كده = كمّل من لقطة (مضيف جديد/راجع)
  const [resume, setResume] = useState<MatchSave | null | undefined>(undefined);
  const matchSettings = useMemo(() => (resume ? { ...settings, resume } : settings), [settings, resume]);

  useEffect(() => { rememberRoom(code); }, [code]);
  useEffect(() => rooms.watchRoom(code, (r) => {
    if (!r) return;
    hostIdRef.current = r.hostId; playersRef.current = r.players;
    const idx = r.players.findIndex((pl) => pl.uid === uid);
    if (idx >= 0) setSeatInfo((cur) => (cur && cur.seat === idx && cur.host === (r.hostId === uid) ? cur : { seat: idx, host: r.hostId === uid }));
  }), [code, uid]);

  const isHost = seatInfo?.host ?? false;
  const mySeat = seatInfo?.seat ?? -1;

  /* مضيف (أصلي، جديد، أو راجع): جهّز المحرك من آخر لقطة لو موجودة، وامسح الأكشنات القديمة، وابدأ النبض */
  useEffect(() => {
    if (!seatInfo?.host) { setResume(undefined); return; }
    let live = true; let goneTimer = 0; let stopBeat = () => {}; let stopPresence = () => {};
    void (async () => {
      const json = await rooms.getStateJson(code);
      if (json) await rooms.clearActions(code);
      if (!live) return;
      setResume(json ? stateToResume(json, settings) : null);
      setGone(false);
      goneTimer = window.setInterval(() => {
        const others = playersRef.current.filter((pl) => !pl.isBot && pl.uid !== uid);
        setGone(others.length > 0 && others.every((pl) => absentRef.current(pl.uid, rooms.QUIET_MS)));
      }, 4000);
      stopBeat = rooms.startHostBeat(code);
      stopPresence = rooms.watchPresence(code, (f) => {
        absentRef.current = f;
        const others = playersRef.current.filter((pl) => !pl.isBot && pl.uid !== uid);
        setGone(others.length > 0 && others.every((pl) => f(pl.uid, rooms.QUIET_MS)));
      });
    })();
    return () => { live = false; window.clearInterval(goneTimer); stopBeat(); stopPresence(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, isHost]);

  /* ضيف: نبضة حضور + لو المضيف وقع (مفيش لقطة جديدة 40 ث) أول ضيف بالترتيب ياخد المضيفية */
  useEffect(() => {
    if (!seatInfo || seatInfo.host) return;
    const stopPresence = rooms.startPresence(code, uid);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stopWatch = rooms.watchHostStale(code, (stale) => {
      if (timer) { clearTimeout(timer); timer = undefined; }
      if (!stale) return;
      const dead = hostIdRef.current;
      timer = setTimeout(() => { void rooms.claimHost(code, uid, dead); }, 1500 * Math.max(1, mySeat));
    });
    const stopQuiet = rooms.watchHostStale(code, (q) => setGone(q), rooms.QUIET_MS);
    return () => { stopPresence(); stopWatch(); stopQuiet(); if (timer) clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, uid, isHost, mySeat]);

  /* الضيوف بس اللي بيستقبلوا اللقطات — المضيف بيبث */
  useEffect(() => {
    if (!seatInfo || seatInfo.host) return;
    return rooms.watchState(code, (json) => {
      try { setSnap(JSON.parse(json) as EngineState); } catch { /* لقطة مكسورة تتجاهل */ }
    });
  }, [code, seatInfo]);

  if (!seatInfo) {
    return (
      <div className="grid h-full place-items-center bg-[#14101d]" dir="rtl">
        <div className="a-pop rounded-3xl bg-[#1d1826] px-8 py-5 text-center ring-2 ring-white/25">
          <div className="text-[26px]"><Glyph name="globe" size={26} /></div>
          <div className="mt-1 font-display text-[20px] font-extrabold text-[var(--c-gold)]">بنجهز الغرفة…</div>
        </div>
      </div>
    );
  }

  if (seatInfo.host && resume === undefined) {
    return (
      <div className="grid h-full place-items-center bg-[#14101d]" dir="rtl">
        <div className="a-pop rounded-3xl bg-[#1d1826] px-8 py-5 text-center ring-2 ring-white/25">
          <div className="text-[26px]"><Glyph name="globe" size={26} /></div>
          <div className="mt-1 font-display text-[20px] font-extrabold text-[var(--c-gold)]">بنكمّل المباراة…</div>
        </div>
      </div>
    );
  }
  const remote: MatchRemote = {
    host: seatInfo.host,
    seat: seatInfo.seat,
    push: (a) => { void rooms.sendAction(code, uid, { ...a, seat: seatInfo.seat }); },
    pushState: (st) => rooms.pushState(code, JSON.stringify(st), ++verRef.current),
    watchActions: (cb) => rooms.watchActions(code, (sa) => cb(sa.seat, sa as import('./game/engine').RemoteAction)),
    state: snap,
    opponentGone: gone,
    isAbsent: (seat) => { const pl = playersRef.current[seat]; return !!pl && !pl.isBot && pl.uid !== uid && absentRef.current(pl.uid); },
  };
  return <Match settings={matchSettings} remote={remote} onExit={() => { rooms.signalLeft(code, uid, seatInfo.host); forgetRoom(); onExit(); }} onRestart={onRestart} onGameOver={(w) => { forgetRoom(); onGameOver(w); }} />;
}

/** تلميح لف الموبايل: بيظهر ٥ ثواني أول ما الماتش يبدأ والموبايل واقف بالطول */
function RotateHint() {
  const [on, setOn] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setOn(false), 5000); return () => clearTimeout(t); }, []);
  if (!on) return null;
  return (
    <button
      onClick={() => setOn(false)}
      className="absolute left-1/2 top-2 z-[90] -translate-x-1/2 rounded-full px-4 py-1.5 text-[13px] font-black text-white shadow-lg ring-1 ring-white/30"
      style={{ background: 'rgba(20,10,50,.88)' }}
    >
      لف الموبايل بالعرض عشان اللعب يبقى أوسع
    </button>
  );
}

function useViewport() {
  /* visualViewport أدق على الموبايل: بيحسب المساحة الظاهرة فعلًا بعد شريط المتصفح،
     وده اللي بيمنع النوافذ تتقص من فوق على الموبايل */
  const read = () => {
    const vv = window.visualViewport;
    return vv ? { w: Math.round(vv.width), h: Math.round(vv.height) } : { w: window.innerWidth, h: window.innerHeight };
  };
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    window.visualViewport?.addEventListener('resize', on);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
      window.visualViewport?.removeEventListener('resize', on);
    };
  }, []);
  return vp;
}

/** إعدادات مباراة الأونلاين — بتُبنى من مقاعد الغرفة الحقيقية بعد اتصال الخادم */
const ONLINE_DEFAULTS = { rounds: 30, startCash: 15_000_000, installments: true, auctions: true, countryId: DEFAULT_COUNTRY_ID, rentGrowthPct: RENT_GROWTH_PCT };

export default function App() {
  const vp = useViewport();
  // تطبيق تفضيلات الصوت/الحركة المحفوظة قبل أول رسم
  useEffect(() => { applyPrefs(); }, []);
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('bots');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [matchKey, setMatchKey] = useState(0);
  const [countryId, setCountryId] = useState<string>(() => readCountryId());
  const [save, setSave] = useState(() => readSave());
  const online = useOnline();
  const country: Country = countryOf(countryId);

  // On phones held in portrait the match is rotated so the board always plays in landscape.
  const rotate = screen === 'match' && vp.h > vp.w && vp.w < 900;
  const stage = rotate ? { w: vp.h, h: vp.w } : vp;
  const style = rotate
    ? { position: 'fixed' as const, top: 0, left: vp.w, width: vp.h, height: vp.w, transformOrigin: '0 0', transform: 'rotate(90deg)' }
    : { position: 'fixed' as const, inset: 0 };

  /* سحب القوائم في وضع الدوران (موبايل بالعرض): المتصفح مش بيحوّل اتجاه السحب جوه العنصر المدوّر،
     فالسحب الطبيعي على طول المحتوى كان بيضيع (أو بيطلع كإيماءة تنقل للمتصفح).
     هنا بنحوّل دلتا اللمس لإحداثيات المسرح ونمرّر أقرب قائمة قابلة للتمرير يدويًا. */
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !rotate) return;
    let lastX = 0, lastY = 0;
    let scroller: HTMLElement | null = null;
    let mode: 'undecided' | 'scroll' | 'pass' = 'undecided';
    const findScroller = (t: EventTarget | null): HTMLElement | null => {
      let n = t as HTMLElement | null;
      while (n && n !== el) {
        if (n.scrollHeight > n.clientHeight + 8) {
          const oy = getComputedStyle(n).overflowY;
          if (oy === 'auto' || oy === 'scroll') return n;
        }
        n = n.parentElement;
      }
      return null;
    };
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      lastX = t.clientX; lastY = t.clientY;
      scroller = findScroller(e.target);
      mode = 'undecided';
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      const dx = t.clientX - lastX;
      const dy = t.clientY - lastY;
      /* تحويل لإحداثيات المسرح المدوّر ٩٠°: محور الشاشة X هو محور المسرح Y (معكوس) */
      const stageDY = -dx;
      const stageDX = dy;
      if (mode === 'undecided') {
        if (Math.hypot(stageDX, stageDY) < 7) return;
        if (scroller && Math.abs(stageDY) > Math.abs(stageDX)) {
          const canUp = scroller.scrollTop > 0;
          const canDown = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
          mode = (stageDY > 0 && canUp) || (stageDY < 0 && canDown) ? 'scroll' : 'pass';
        } else mode = 'pass';
        if (mode !== 'scroll') return;
      }
      if (mode === 'scroll' && scroller) {
        if (e.cancelable) e.preventDefault();
        scroller.scrollTop -= stageDY;
        lastX = t.clientX; lastY = t.clientY;
      }
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    return () => { el.removeEventListener('touchstart', onStart); el.removeEventListener('touchmove', onMove); };
  }, [rotate]);

  const startMatch = (s: Settings) => {
    setSettings(s);
    setMatchKey((k) => k + 1);
    setScreen('match');
    setSave(null);
  };

  const continueMatch = () => {
    const saved = readSave();
    if (!saved) { setSave(null); return; }
    setCountryId(saved.countryId);
    startMatch({ ...saved.settings, countryId: saved.countryId, resume: saved });
  };

  const startOnline = (seats: SeatConfig[], roomCode: string, cfg?: Partial<Settings>) => {
    // إعدادات الغرفة (الطور/الجولات/الرصيد…) بيحددها صاحب الغرفة وبتوصل لكل اللاعبين من مستند الغرفة
    startMatch({ ...ONLINE_DEFAULTS, ...(cfg ?? {}), mode: 'online', roomCode, humanId: seats[0].id, seats });
  };

  return (
    <StageCtx.Provider value={stage}>
      <div ref={stageRef} style={style} className="overflow-hidden">
        {rotate && <RotateHint key={matchKey} />}
        <div key={screen} data-screen={screen} className="h-full w-full a-fade">
          {screen === 'menu' && (
            <MainMenu
              onPlay={() => setScreen('modes')}
              onOnline={() => setScreen('online')}
              onProfile={() => setScreen('profile')}
              onFriends={() => setScreen('friends')}
              onGallery={() => setScreen('gallery')}
              onSettings={() => setScreen('settings')}
              onContinue={save ? continueMatch : undefined}
              saveInfo={save ? { countryId: save.countryId, nameAr: countryOf(save.countryId).nameAr, round: save.round, total: save.total } : null}
              onNewSave={save ? () => { clearSave(); setSave(null); } : undefined}
            />
          )}
          {screen === 'modes' && (
            <Modes
              onBack={() => setScreen('menu')}
              onPick={(m) => { if (m === 'quick') { setScreen('quick'); return; } setMode(m); setScreen(m === 'online' ? 'online' : 'country'); }}
            />
          )}
          {screen === 'online' && <OnlineHub onBack={() => setScreen('modes')} onStart={startOnline} />}
          {screen === 'quick' && <OnlineHub view="quick" onBack={() => setScreen('modes')} onStart={startOnline} />}
          {screen === 'profile' && <OnlineHub view="profile" onBack={() => setScreen('menu')} onStart={startOnline} />}
          {screen === 'friends' && <OnlineHub view="friends" onBack={() => setScreen('menu')} onStart={startOnline} />}
          {screen === 'country' && (
            <CountryScreen
              currentId={countryId}
              onBack={() => setScreen('modes')}
              onConfirm={(c) => { setCountryId(c.id); writeCountryId(c.id); setScreen('setup'); }}
            />
          )}
          {screen === 'setup' && (
            <Setup
              mode={mode}
              country={country}
              onBack={() => setScreen('modes')}
              onChangeCountry={(c) => { setCountryId(c.id); writeCountryId(c.id); }}
              onStart={startMatch}
            />
          )}
          {screen === 'gallery' && <Gallery onBack={() => setScreen('menu')} />}
          {screen === 'settings' && <SettingsScreen onBack={() => setScreen('menu')} />}
          {screen === 'match' && settings && (
            settings.mode === 'online' && settings.roomCode && online.profile ? (
              <OnlineMatchGate
                key={matchKey}
                settings={settings}
                uid={online.profile.uid}
                onGameOver={(won) => { void online.matchDone(won); }}
                onExit={() => { setSave(readSave()); setScreen('menu'); }}
                onRestart={() => { setSettings({ ...settings, resume: null }); setMatchKey((k) => k + 1); }}
              />
            ) : (
              <Match onGameOver={(won) => { void online.matchDone(won); }}
                key={matchKey}
                settings={settings}
                onExit={() => { setSave(readSave()); setScreen('menu'); }}
                onRestart={() => { setSettings({ ...settings, resume: null }); setMatchKey((k) => k + 1); }}
              />
            )
          )}
        </div>
      </div>
    </StageCtx.Provider>
  );
}
