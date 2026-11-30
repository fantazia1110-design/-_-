import { useEffect, useState } from 'react';
import { StageCtx } from './ui/kit';
import { Gallery, MainMenu, Setup } from './screens/Menus';
import { Modes } from './screens/Modes';
import { OnlineRoom } from './screens/Online';
import { Match } from './screens/Match';
import type { Settings } from './game/engine';
import type { GameMode, SeatConfig } from './game/modes';

type Screen = 'menu' | 'modes' | 'online' | 'setup' | 'match' | 'gallery';

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); };
  }, []);
  return vp;
}

/** إعدادات مباراة الأونلاين — بتُبنى من مقاعد الغرفة الحقيقية بعد اتصال الخادم */
const ONLINE_DEFAULTS = { rounds: 30, startCash: 20_000_000, installments: true, auctions: true };

export default function App() {
  const vp = useViewport();
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('bots');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  // On phones held in portrait the match is rotated so the board always plays in landscape.
  const rotate = screen === 'match' && vp.h > vp.w && vp.w < 900;
  const stage = rotate ? { w: vp.h, h: vp.w } : vp;
  const style = rotate
    ? { position: 'fixed' as const, top: 0, left: vp.w, width: vp.h, height: vp.w, transformOrigin: '0 0', transform: 'rotate(90deg)' }
    : { position: 'fixed' as const, inset: 0 };

  const startMatch = (s: Settings) => {
    setSettings(s);
    setMatchKey((k) => k + 1);
    setScreen('match');
  };

  const startOnline = (seats: SeatConfig[], roomCode: string) => {
    startMatch({ ...ONLINE_DEFAULTS, mode: 'online', roomCode, humanId: seats[0].id, seats });
  };

  return (
    <StageCtx.Provider value={stage}>
      <div style={style} className="overflow-hidden">
        <div key={screen} className="h-full w-full a-fade">
          {screen === 'menu' && <MainMenu onPlay={() => setScreen('modes')} onGallery={() => setScreen('gallery')} />}
          {screen === 'modes' && (
            <Modes
              onBack={() => setScreen('menu')}
              onPick={(m) => { setMode(m); setScreen(m === 'online' ? 'online' : 'setup'); }}
            />
          )}
          {screen === 'online' && <OnlineRoom onBack={() => setScreen('modes')} onStart={startOnline} />}
          {screen === 'setup' && <Setup mode={mode} onBack={() => setScreen('modes')} onStart={startMatch} />}
          {screen === 'gallery' && <Gallery onBack={() => setScreen('menu')} />}
          {screen === 'match' && settings && (
            <Match key={matchKey} settings={settings} onExit={() => setScreen('menu')} onRestart={() => { setSettings({ ...settings }); setMatchKey((k) => k + 1); }} />
          )}
        </div>
      </div>
    </StageCtx.Provider>
  );
}
