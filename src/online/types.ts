export type ProviderId = 'google' | 'facebook';

export interface PlayerProfile {
  uid: string;
  name: string;
  photoURL: string;
  provider: ProviderId | 'guest';
  friendCode: string;
  charId: string;
  coins: number;
  xp: number;
  level: number;
  wins: number;
  games: number;
  streak: number;
  /** ms epoch لآخر هدية يومية (محلي) أو من الخادم */
  lastDailyMs: number;
  claimedPrizes: string[];
}

export interface FriendEntry { uid: string; name: string; photoURL: string; level: number; }
export interface FriendRequest { id: string; from: string; to: string; fromName: string; fromPhoto: string; status: 'pending' | 'accepted' | 'declined'; }
export interface NearbyPlayer { uid: string; name: string; photoURL: string; level: number; distanceKm: number; }

export interface DailyResult { ok: boolean; reason?: 'already' | 'offline'; day: number; coins: number; streak: number; nextInMs: number; }

export interface PrizeDef { id: string; title: string; desc: string; coins: number; icon: string; check: (p: PlayerProfile) => boolean; }
