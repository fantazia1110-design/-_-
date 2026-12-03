import type { CharId } from './data';

/* =========================================================================
   أنماط اللعب — Game modes
   ========================================================================= */

export type GameMode = 'online' | 'quick' | 'bots' | 'local';
export type BotLevel = 'easy' | 'medium' | 'hard';

export interface SeatConfig {
  id: CharId;
  kind: 'human' | 'bot';
  level?: BotLevel;
  /** وسم اختياري يظهر بجانب اللاعب (مثال: "لاعب 2") */
  label?: string;
  /** لون اللاعب (hex). مش موجود = لون الشخصية الأصلي */
  color?: string;
}

export const MODE_NAME: Record<GameMode, string> = {
  online: 'الغرف',
  quick: 'أونلاين',
  bots: 'ضد الكمبيوتر',
  local: 'لاعبين على نفس الجهاز',
};

/* ---------------------------- مستويات الذكاء ---------------------------- */
export interface BotAI {
  /** الحد الأدنى اللي بيسيبه الكمبيوتر في رصيده قبل ما يشتري كاش */
  cashBuffer: number;
  /** احتمالية الشراء الكاش لو الرصيد يسمح */
  buyChance: number;
  /** احتمالية اللجوء للتقسيط لو الكاش مش كفاية */
  installChance: number;
  /** احتمالية البناء لما يقف على عقاره */
  buildChance: number;
  /** احتياطي مالي قبل البناء */
  buildReserve: number;
  /** جسارة المزاد (أعلى من 1 = يزايد فوق سعر العقار) */
  auctionFactor: number;
  /** دفعة إضافية لو الشراء هيكمّل مجموعة كاملة */
  groupBoost: number;
}

export const BOT_AI: Record<BotLevel, BotAI> = {
  easy: {
    cashBuffer: 3_500_000, buyChance: 0.55, installChance: 0.2,
    buildChance: 0.35, buildReserve: 6_000_000, auctionFactor: 0.8, groupBoost: 0.05,
  },
  medium: {
    cashBuffer: 1_500_000, buyChance: 0.88, installChance: 0.6,
    buildChance: 0.65, buildReserve: 4_000_000, auctionFactor: 1.0, groupBoost: 0.12,
  },
  hard: {
    cashBuffer: 800_000, buyChance: 0.97, installChance: 0.78,
    buildChance: 0.88, buildReserve: 2_500_000, auctionFactor: 1.15, groupBoost: 0.2,
  },
};

export const BOT_LEVELS: { id: BotLevel; name: string; icon: string; desc: string; color: string }[] = [
  { id: 'easy', name: 'سهل', icon: '🙂', desc: 'بيشتري بحرص ويسيب مزادات كتير', color: '#3DBE5C' },
  { id: 'medium', name: 'متوسط', icon: '🎯', desc: 'بيوازن بين الكاش والتقسيط والبناء', color: '#F5B700' },
  { id: 'hard', name: 'صعب', icon: '🔥', desc: 'عدواني في المزاد وبيبني بسرعة', color: '#EF3E4A' },
];

export const LEVEL_NAME: Record<BotLevel, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

/* ------------------------------- المقاعد ------------------------------- */

/** لاعبو الكمبيوتر: بشر واحد + عدد بوتات من 1 إلى 3 */
export function botSeats(humanId: CharId, botCount: number, level: BotLevel, all: CharId[]): SeatConfig[] {
  const others = all.filter((c) => c !== humanId).slice(0, Math.max(1, Math.min(3, botCount)));
  return [
    { id: humanId, kind: 'human', label: 'أنت' },
    ...others.map((id, i) => ({ id, kind: 'bot' as const, level, label: `كمبيوتر ${i + 1}` })),
  ];
}

/** اللعب المحلي: من 2 إلى 4 لاعبين على نفس الجهاز */
export function localSeats(count: number, all: CharId[]): SeatConfig[] {
  const n = Math.max(2, Math.min(4, count));
  return all.slice(0, n).map((id, i) => ({ id, kind: 'human' as const, label: `لاعب ${i + 1}` }));
}

/* -------------------------------- الغرف -------------------------------- */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // بدون حروف ملتبسة (I/O/0/1)

/** توليد كود غرفة محلي (يُستخدم كنموذج فقط عندما لا يوجد خادم) */
export function makeRoomCode(len = 6): string {
  let out = '';
  for (let i = 0; i < len; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}

export const normalizeRoomCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const isValidRoomCode = (raw: string) => /^[A-Z0-9]{6}$/.test(normalizeRoomCode(raw));
