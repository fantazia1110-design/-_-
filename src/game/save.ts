/**
 * حفظ واستعادة المباراة — محلّي بالكامل (localStorage) بدون أي خادم.
 * يُخزّن: الدولة، العملة، إعدادات الاقتصاد، اللاعبين، الملكيات، مستويات التطوير، الأرصدة.
 * مباريات قديمة بدون countryId تُفتح على لوحة مصر الافتراضية دون فقدان بياناتها.
 */
import type { CharId } from './data';
import type { BotLevel, GameMode, SeatConfig } from './modes';
import { DEFAULT_COUNTRY_ID, hasCountry } from './countries';

export const SAVE_KEY = 'bank-elhaz-match-v2';
export const SAVE_VERSION = 2;

export interface SavedPlayer {
  idx: number;
  id: CharId;
  name: string;
  color: string;
  human: boolean;
  money: number;
  pos: number;
  skip: number;
  inJail?: boolean;
  jailTries?: number;
  jailFree?: number;
  bankrupt: boolean;
  level?: BotLevel;
  label?: string;
  /** حالة المحكمة: دين + مهلة (جولات) */
  court?: { creditor: number | null; amount: number; left: number };
  /** قرض نشط بضمان عقار */
  loan?: { owed: number } | null;
  /** «الطريق المظلم»: رمية معكوسة قادمة */
  reverseNext?: boolean;
  /** «ختم النجاة»: لفات تجميد فايدة القرض */
  loanGrace?: number;
}

export interface SavedProp {
  owner: number | null;
  level: number;
  debt: { left: number; amount: number } | null;
  mortgaged?: boolean;
}

export interface SavedSettings {
  humanId: CharId;
  rounds: number;
  installments: boolean;
  auctions: boolean;
  startCash: number;
  mode?: GameMode;
  seats?: SeatConfig[];
  botLevel?: BotLevel;
  roomCode?: string;
  courtGrace?: number;
  endMode?: 'timed' | 'open';
  events?: boolean;
  rentTax?: boolean;
  loans?: boolean;
  alliances?: boolean;
  rentGrowthPct?: number;
}

/** قيد في دفتر المعاملات: كل عملية فلوس أو ملكية مع البنك أو بين اللاعبين */
export interface SavedLedgerEntry {
  id: number;
  round: number;
  kind: string;
  from: number | null;
  to: number | null;
  amount: number;
  note: string;
}

export interface MatchSave {
  v: number;
  savedAt: number;
  countryId: string;
  currencyCode: string;
  settings: SavedSettings;
  players: SavedPlayer[];
  props: Record<string, SavedProp>;
  round: number;
  total: number;
  turn: number;
  marks?: Record<string, { mult: number; left: number }>;
  ledger?: SavedLedgerEntry[];
  rentTaxRate?: number;
  alliances?: number[][];
  /** اتفاقات سوق التحالفات النشطة */
  pacts?: { a: number; b: number; left: number }[];
  /** جولات نيزك الفراعنة المتبقية */
  meteor?: number;
  /** جولات عكس الاتجاه المتبقية */
  reverseDir?: number;
  /** جولات انقلاب السوق المصري المتبقية */
  rentDouble?: number;
  /** انهيار العقارات النشط */
  rentCut?: { pct: number; left: number; exempt: number } | null;
  /** تحالفات حلف الفراعنة المؤقتة */
  allyExp?: { a: number; b: number; left: number }[];
  /** زيارة التنين الملكي النشطة */
  dragon?: { left: number } | null;
  /** زار التنين المباراة بالفعل */
  dragonHappened?: boolean;
}

const store = (): Storage | null => {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
};

export function saveMatch(data: Omit<MatchSave, 'v' | 'savedAt'>): boolean {
  const s = store();
  if (!s) return false;
  try {
    s.setItem(SAVE_KEY, JSON.stringify({ ...data, v: SAVE_VERSION, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function readSave(): MatchSave | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as MatchSave;
    if (!d  || !Array.isArray(d.players) || !d.players.length) return null;
    // توافق للخلف: مباراة قديمة بدون دولة → مصر
    if (!d.countryId || !hasCountry(d.countryId)) d.countryId = DEFAULT_COUNTRY_ID;
    if (typeof d.round !== 'number' || d.round < 1) d.round = 1;
    if (typeof d.total !== 'number' || d.total < 1) d.total = d.settings?.rounds || 30;
    return d;
  } catch {
    return null;
  }
}

export function hasSave(): boolean { return !!readSave(); }

export function clearSave(): void {
  const s = store();
  try { s?.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
