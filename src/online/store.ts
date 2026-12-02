import {
  doc, getDoc, setDoc, runTransaction, serverTimestamp, Timestamp, onSnapshot, type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { providerOf } from './auth';
import {
  dailyRewardFor, levelFor, MATCH_REWARD, PRIZES, TASKS, taskProgress, taskStateFor,
  DAILY_COOLDOWN_MS, STREAK_BREAK_MS, MAX_REWARD_PER_WRITE,
} from './rewards';
import type { DailyResult, PlayerProfile } from './types';

const GUEST_KEY = 'bh.online.guest.v1';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

/* ----------------------------- ملف لاعب ضيف محلي ----------------------------- */
function blank(uid: string, name: string, photoURL: string, provider: PlayerProfile['provider']): PlayerProfile {
  return { uid, name, photoURL, provider, friendCode: newCode(), charId: '', coins: 0, xp: 0, level: 1, wins: 0, games: 0, streak: 0, lastDailyMs: 0, claimedPrizes: [] };
}
export function loadGuest(): PlayerProfile {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    if (raw) return { ...blank('guest', 'ضيف', '', 'guest'), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  const g = blank('guest', 'ضيف', '', 'guest');
  saveGuest(g);
  return g;
}
export function saveGuest(p: PlayerProfile) { try { localStorage.setItem(GUEST_KEY, JSON.stringify(p)); } catch { /* ignore */ } }

/* ------------------------------ تحويل مستند Firestore ------------------------------ */
const ms = (v: unknown) => (v instanceof Timestamp ? v.toMillis() : typeof v === 'number' ? v : 0);
function fromDoc(uid: string, d: DocumentData): PlayerProfile {
  return {
    uid, name: d.name ?? 'لاعب', photoURL: d.photoURL ?? '', provider: d.provider ?? 'google', friendCode: d.friendCode ?? '',
    charId: d.charId ?? '', coins: d.coins ?? 0, xp: d.xp ?? 0, level: d.level ?? 1, wins: d.wins ?? 0, games: d.games ?? 0,
    streak: d.streak ?? 0, lastDailyMs: ms(d.lastDaily), claimedPrizes: d.claimedPrizes ?? [],
    tasks: d.tasks && typeof d.tasks.day === 'string'
      ? { day: d.tasks.day, games: d.tasks.games ?? 0, wins: d.tasks.wins ?? 0, done: Array.isArray(d.tasks.done) ? d.tasks.done : [] }
      : undefined,
  };
}

/** يجيب الملف أو ينشئه أول مرة. لو فيه تقدّم ضيف محلي بيتنقل مرة واحدة. */
export async function ensureProfile(u: User): Promise<PlayerProfile> {
  if (!db) return loadGuest();
  const ref = doc(db, 'players', u.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return fromDoc(u.uid, snap.data());

  const g = loadGuest();
  const migrate = g.coins > 0 || g.games > 0;
  const code = await reserveFriendCode(u.uid);
  const base = {
    name: (u.displayName ?? 'لاعب').slice(0, 30), photoURL: u.photoURL ?? '', provider: providerOf(u), friendCode: code,
    charId: g.charId, coins: Math.min(g.coins, MAX_REWARD_PER_WRITE), xp: Math.min(g.xp, 1000), level: levelFor(Math.min(g.xp, 1000)),
    wins: Math.min(g.wins, 1), games: Math.min(g.games, 1), streak: Math.min(g.streak, 1), claimedPrizes: [] as string[],
    lastDaily: null, createdAt: serverTimestamp(), lastWrite: serverTimestamp(),
  };
  void migrate;
  try { await setDoc(ref, base); } catch (e) {
    // سباق: نفس الحساب اتسجّل من تابين، فالمستند اتعمل بالفعل
    const again = await getDoc(ref).catch(() => null);
    if (again?.exists()) return fromDoc(u.uid, again.data());
    throw e;
  }
  const fresh = await getDoc(ref).catch(() => null);
  return fromDoc(u.uid, fresh?.data() ?? { ...base, lastDaily: null });
}

async function reserveFriendCode(uid: string): Promise<string> {
  if (!db) return newCode();
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const ref = doc(db, 'friendCodes', code);
    try {
      const ok = await runTransaction(db, async (tx) => {
        const s = await tx.get(ref);
        if (s.exists()) return false;
        tx.set(ref, { uid });
        return true;
      });
      if (ok) return code;
    } catch { /* retry */ }
  }
  return newCode();
}

export function watchProfile(uid: string, cb: (p: PlayerProfile) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(doc(db, 'players', uid), (s) => { if (s.exists()) cb(fromDoc(uid, s.data())); }, () => {});
}

/* --------------------------------- الهدية اليومية --------------------------------- */
export function dailyStatus(p: PlayerProfile, now = Date.now()) {
  const since = now - p.lastDailyMs;
  const ready = p.lastDailyMs === 0 || since >= DAILY_COOLDOWN_MS;
  const nextStreak = p.lastDailyMs === 0 || since > STREAK_BREAK_MS ? 1 : p.streak + 1;
  return { ready, nextStreak, nextInMs: ready ? 0 : DAILY_COOLDOWN_MS - since };
}

export async function claimDaily(p: PlayerProfile): Promise<DailyResult> {
  const now = Date.now();
  const st = dailyStatus(p, now);
  const day = ((st.nextStreak - 1) % 7) + 1;
  if (!st.ready) return { ok: false, reason: 'already', day, coins: 0, streak: p.streak, nextInMs: st.nextInMs };
  const coins = dailyRewardFor(st.nextStreak);

  if (p.provider === 'guest' || !db) {
    const next = { ...p, coins: p.coins + coins, streak: st.nextStreak, lastDailyMs: now };
    saveGuest(next);
    return { ok: true, day, coins, streak: st.nextStreak, nextInMs: DAILY_COOLDOWN_MS };
  }
  const ref = doc(db, 'players', p.uid);
  return runTransaction(db, async (tx) => {
    const s = await tx.get(ref);
    const cur = fromDoc(p.uid, s.data() ?? {});
    const st2 = dailyStatus(cur, Date.now());
    if (!st2.ready) return { ok: false, reason: 'already' as const, day, coins: 0, streak: cur.streak, nextInMs: st2.nextInMs };
    const reward = dailyRewardFor(st2.nextStreak);
    tx.update(ref, { coins: cur.coins + reward, streak: st2.nextStreak, lastDaily: serverTimestamp(), lastWrite: serverTimestamp() });
    return { ok: true, day: ((st2.nextStreak - 1) % 7) + 1, coins: reward, streak: st2.nextStreak, nextInMs: DAILY_COOLDOWN_MS };
  });
}

/* ----------------------------- نتيجة مباراة + الجوائز ----------------------------- */
async function patch(p: PlayerProfile, fn: (cur: PlayerProfile) => Partial<PlayerProfile>): Promise<PlayerProfile> {
  if (p.provider === 'guest' || !db) {
    const next = { ...p, ...fn(p) }; saveGuest(next); return next;
  }
  const ref = doc(db, 'players', p.uid);
  return runTransaction(db, async (tx) => {
    const s = await tx.get(ref);
    const cur = fromDoc(p.uid, s.data() ?? {});
    const ch = fn(cur);
    const out = { ...cur, ...ch };
    tx.update(ref, {
      coins: out.coins, xp: out.xp, level: out.level, wins: out.wins, games: out.games, claimedPrizes: out.claimedPrizes, charId: out.charId,
      tasks: out.tasks ?? null,
      lastWrite: serverTimestamp(),
    });
    return out;
  });
}

export function recordMatch(p: PlayerProfile, won: boolean) {
  const r = won ? MATCH_REWARD.win : MATCH_REWARD.play;
  return patch(p, (cur) => {
    const xp = cur.xp + r.xp;
    // أساس مهام اليوم بيتجدّد هنا قبل ما العدّاد يزيد، عشان مباراة النهارده تتحسب صح
    return { coins: cur.coins + r.coins, xp, level: levelFor(xp), wins: cur.wins + (won ? 1 : 0), games: cur.games + 1, tasks: taskStateFor(cur) };
  });
}

/** استلام مكافأة مهمة يومية مكتملة. */
export function claimTask(p: PlayerProfile, id: string) {
  const t = TASKS.find((x) => x.id === id);
  if (!t) return Promise.resolve(p);
  return patch(p, (cur) => {
    const st = taskStateFor(cur);
    const pr = taskProgress(cur, st, id);
    if (pr.claimed || pr.have < pr.need) return { tasks: st };
    const xp = cur.xp + 15;
    return { coins: cur.coins + t.coins, xp, level: levelFor(xp), tasks: { ...st, done: [...st.done, id] } };
  });
}

export function claimPrize(p: PlayerProfile, id: string) {
  const prize = PRIZES.find((x) => x.id === id);
  if (!prize) return Promise.resolve(p);
  return patch(p, (cur) => {
    if (cur.claimedPrizes.includes(id) || !prize.check(cur)) return {};
    const xp = cur.xp + 50;
    return { coins: cur.coins + prize.coins, xp, level: levelFor(xp), claimedPrizes: [...cur.claimedPrizes, id] };
  });
}

export function setCharacter(p: PlayerProfile, charId: string) { return patch(p, () => ({ charId })); }
