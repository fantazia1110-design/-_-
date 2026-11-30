import { useEffect, useState } from 'react';
import { StageCtx } from './ui/kit';
import { Gallery, MainMenu, Setup } from './screens/Menus';
import { Match } from './screens/Match';
import type { Settings } from './game/engine';

type Screen = 'menu' | 'setup' | 'match' | 'gallery';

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

export default function App() {
  const vp = useViewport();
  const [screen, setScreen] = useState<Screen>('menu');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [matchKey, setMatchKey] = useState(0);

  // On phones held in portrait the match is rotated so the board always plays in landscape.
  const rotate = screen === 'match' && vp.h > vp.w && vp.w < 900;
  const stage = rotate ? { w: vp.h, h: vp.w } : vp;
  const style = rotate
    ? { position: 'fixed' as const, top: 0, left: vp.w, width: vp.h, height: vp.w, transformOrigin: '0 0', transform: 'rotate(90deg)' }
    : { position: 'fixed' as const, inset: 0 };

  return (
    <StageCtx.Provider value={stage}>
      <div style={style} className="overflow-hidden">
        {screen === 'menu' && <MainMenu onPlay={() => setScreen('setup')} onGallery={() => setScreen('gallery')} />}
        {screen === 'setup' && (
          <Setup onBack={() => setScreen('menu')} onStart={(s) => { setSettings(s); setMatchKey((k) => k + 1); setScreen('match'); }} />
        )}
        {screen === 'gallery' && <Gallery onBack={() => setScreen('menu')} />}
        {screen === 'match' && settings && (
          <Match key={matchKey} settings={settings} onExit={() => setScreen('menu')} onRestart={() => { setSettings({ ...settings }); setMatchKey((k) => k + 1); }} />
        )}
      </div>
    </StageCtx.Provider>
  );
}
