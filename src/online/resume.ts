import type { Settings, State } from '../game/engine';
import type { MatchSave } from '../game/save';

/** لقطة المزامنة (State) → حفظة مباراة (MatchSave) عشان محرك مضيف جديد يكمل منها.
    القرارات المفتوحة (شراء/مزاد/كارت) بتتلغي والدور بيرجع لـ«ارمي النرد». */
export function stateToResume(json: string, settings: Settings): MatchSave | null {
  try {
    const s = JSON.parse(json) as State;
    if (!s || !Array.isArray(s.players) || s.players.length < 2 || s.phase === 'over') return null;
    return {
      v: 1, savedAt: Date.now(), countryId: settings.countryId ?? '', currencyCode: '',
      settings: {} as MatchSave['settings'],
      players: s.players as unknown as MatchSave['players'],
      props: s.props as unknown as MatchSave['props'],
      round: s.round, total: s.total, turn: s.turn, marks: s.marks,
      ledger: s.ledger as unknown as MatchSave['ledger'], rentTaxRate: s.rentTaxRate, alliances: s.alliances,
    };
  } catch { return null; }
}

const KEY = 'bh.online.room.v1';
export const rememberRoom = (code: string) => { try { localStorage.setItem(KEY, code); } catch { /* ignore */ } };
export const forgetRoom = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
export const rememberedRoom = (): string => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
