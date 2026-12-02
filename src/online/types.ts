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
  /** أساس مهام اليوم: بيتجدد أول مرة يتسجّل فيها تقدم في يوم جديد */
  tasks?: TaskState;
}

export interface TaskState {
  /** مفتاح اليوم المحلي YYYY-MM-DD */
  day: string;
  /** عدّادات أول اليوم: التقدم = الحالي - دول */
  games: number;
  wins: number;
  /** مهام النهارده اللي اتسلّمت */
  done: string[];
}

export interface TaskDef { id: string; title: string; desc: string; coins: number; icon: string; }

export interface FriendEntry { uid: string; name: string; photoURL: string; level: number; }
export interface FriendRequest { id: string; from: string; to: string; fromName: string; fromPhoto: string; status: 'pending' | 'accepted' | 'declined'; }
export interface NearbyPlayer { uid: string; name: string; photoURL: string; level: number; distanceKm: number; }

export interface DailyResult { ok: boolean; reason?: 'already' | 'offline'; day: number; coins: number; streak: number; nextInMs: number; }

export interface PrizeDef { id: string; title: string; desc: string; coins: number; icon: string; check: (p: PlayerProfile) => boolean; }
