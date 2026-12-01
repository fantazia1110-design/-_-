import { useEffect, useState } from 'react';
import { StageCtx } from './ui/kit';
import { Gallery, MainMenu, Setup } from './screens/Menus';
import { Modes } from './screens/Modes';
import { OnlineRoom } from './screens/Online';
import { Match } from './screens/Match';
import { CountryScreen } from './screens/Country';
import { SettingsScreen } from './screens/Settings';
import type { Settings } from './game/engine';
import type { GameMode, SeatConfig } from './game/modes';
import { DEFAULT_COUNTRY_ID, countryOf } from './game/countries';
import type { Country } from './game/countries';
import { clearSave, readSave } from './game/save';
import { applyPrefs } from './game/prefs';

type Screen = 'menu' | 'modes' | 'online' | 'country' | 'setup' | 'match' | 'gallery' | 'settings';

const COUNTRY_KEY = 'bank-elhaz-country';
const readCountryId = () => {
  try { return localStorage.getItem(COUNTRY_KEY) || DEFAULT_COUNTRY_ID; } catch { return DEFAULT_COUNTRY_ID; }
};
const writeCountryId = (id: string) => { try { localStorage.setItem(COUNTRY_KEY, id); } catch { /* ignore */ } };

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
const ONLINE_DEFAULTS = { rounds: 30, startCash: 15_000_000, installments: true, auctions: true, countryId: DEFAULT_COUNTRY_ID };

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
  const country: Country = countryOf(countryId);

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
    setSave(null);
  };

  const continueMatch = () => {
    const saved = readSave();
    if (!saved) { setSave(null); return; }
    setCountryId(saved.countryId);
    startMatch({ ...saved.settings, countryId: saved.countryId, resume: saved });
  };

  const startOnline = (seats: SeatConfig[], roomCode: string) => {
    startMatch({ ...ONLINE_DEFAULTS, mode: 'online', roomCode, humanId: seats[0].id, seats });
  };

  return (
    <StageCtx.Provider value={stage}>
      <div style={style} className="overflow-hidden">
        <div key={screen} className="h-full w-full a-fade">
          {screen === 'menu' && (
            <MainMenu
              onPlay={() => setScreen('modes')}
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
              onPick={(m) => { setMode(m); setScreen(m === 'online' ? 'online' : 'country'); }}
            />
          )}
          {screen === 'online' && <OnlineRoom onBack={() => setScreen('modes')} onStart={startOnline} />}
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
            <Match
              key={matchKey}
              settings={settings}
              onExit={() => { setSave(readSave()); setScreen('menu'); }}
              onRestart={() => { setSettings({ ...settings, resume: null }); setMatchKey((k) => k + 1); }}
            />
          )}
        </div>
      </div>
    </StageCtx.Provider>
  );
}
