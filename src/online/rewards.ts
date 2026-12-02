import type { PrizeDef } from './types';

/** دورة 7 أيام للهدية اليومية (عملات اللعبة الخارجية، مش فلوس المباراة). */
export const DAILY_CYCLE = [50, 75, 100, 150, 200, 300, 500].map((n) => n * 1000);
export const DAILY_COOLDOWN_MS = 20 * 3600 * 1000;
export const STREAK_BREAK_MS = 48 * 3600 * 1000;
export const MAX_REWARD_PER_WRITE = 1_000_000; // نفس الحد في firestore.rules

export const dailyDayIndex = (streak: number) => ((Math.max(1, streak) - 1) % 7);
export const dailyRewardFor = (streak: number) => DAILY_CYCLE[dailyDayIndex(streak)];

export const levelFor = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 100));
export const xpForLevel = (lv: number) => (lv - 1) ** 2 * 100;

export const MATCH_REWARD = { win: { coins: 120_000, xp: 120 }, play: { coins: 30_000, xp: 40 } };

export const PRIZES: PrizeDef[] = [
  { id: 'first-game', title: 'أول مباراة', desc: 'خلّص مباراة واحدة', coins: 50_000, icon: '🎲', check: (p) => p.games >= 1 },
  { id: 'first-win', title: 'أول فوزة', desc: 'كسب مباراة', coins: 100_000, icon: '🏆', check: (p) => p.wins >= 1 },
  { id: 'five-wins', title: 'دلال محترف', desc: '5 انتصارات', coins: 250_000, icon: '🔨', check: (p) => p.wins >= 5 },
  { id: 'streak-3', title: 'مواظب', desc: '3 أيام دخول ورا بعض', coins: 80_000, icon: '🔥', check: (p) => p.streak >= 3 },
  { id: 'streak-7', title: 'أسبوع كامل', desc: '7 أيام دخول ورا بعض', coins: 300_000, icon: '🌟', check: (p) => p.streak >= 7 },
  { id: 'level-5', title: 'مستوى 5', desc: 'وصّل مستوى 5', coins: 200_000, icon: '⭐', check: (p) => p.level >= 5 },
  { id: 'ten-games', title: 'لاعب دايم', desc: '10 مباريات', coins: 150_000, icon: '🎯', check: (p) => p.games >= 10 },
];
