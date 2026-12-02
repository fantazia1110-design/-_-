import { doc, collection, addDoc, setDoc, runTransaction, onSnapshot, deleteDoc, serverTimestamp, getDoc, getDocs, updateDoc, query, orderBy, type DocumentChange } from 'firebase/firestore';
import { db } from './firebase';
import type { PlayerProfile } from './types';

export interface RoomPlayer { uid: string; name: string; photoURL: string; charId: string; ready: boolean; isBot?: boolean; level: number; }
export interface OnlineRoomDoc {
  code: string; hostId: string; maxPlayers: number; status: 'lobby' | 'playing' | 'finished'; players: RoomPlayer[]; seed: number; invited: string[];
}

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
const need = () => { if (!db) throw new Error('offline'); return db; };
const asPlayer = (p: PlayerProfile, charId: string, ready = false): RoomPlayer => ({
  uid: p.uid, name: p.name, photoURL: p.photoURL, charId, ready, level: p.level,
});

export async function createRoom(me: PlayerProfile, charId: string, invited: string[] = []): Promise<string> {
  const d = need();
  for (let i = 0; i < 6; i++) {
    const code = genCode();
    const ref = doc(d, 'rooms', code);
    const ok = await runTransaction(d, async (tx) => {
      if ((await tx.get(ref)).exists()) return false;
      tx.set(ref, {
        code, hostId: me.uid, maxPlayers: 4, status: 'lobby', players: [asPlayer(me, charId, true)],
        seed: Math.floor(Math.random() * 2 ** 31), invited, createdAt: serverTimestamp(),
      });
      return true;
    });
    if (ok) return code;
  }
  throw new Error('code');
}

export async function joinRoom(me: PlayerProfile, code: string, charId: string) {
  const d = need();
  const ref = doc(d, 'rooms', code.trim().toUpperCase());
  await runTransaction(d, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) throw new Error('not-found');
    const r = s.data() as OnlineRoomDoc;
    if (r.players.some((p) => p.uid === me.uid)) return;
    if (r.status !== 'lobby') throw new Error('started');
    if (r.players.length >= r.maxPlayers) throw new Error('full');
    tx.update(ref, { players: [...r.players, asPlayer(me, charId)] });
  });
}

async function mutate(code: string, fn: (r: OnlineRoomDoc) => Partial<OnlineRoomDoc> | null) {
  const d = need();
  const ref = doc(d, 'rooms', code);
  await runTransaction(d, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) return;
    const ch = fn(s.data() as OnlineRoomDoc);
    if (ch) tx.update(ref, ch);
  });
}

export const setReady = (code: string, uid: string, ready: boolean) =>
  mutate(code, (r) => ({ players: r.players.map((p) => (p.uid === uid ? { ...p, ready } : p)) }));

export const setRoomChar = (code: string, uid: string, charId: string) =>
  mutate(code, (r) => ({ players: r.players.map((p) => (p.uid === uid ? { ...p, charId } : p)) }));

export const startRoom = (code: string, hostUid: string) =>
  mutate(code, (r) => (r.hostId === hostUid && r.players.length >= 2 && r.players.every((p) => p.ready || p.isBot) ? { status: 'playing' } : null));

export const addBotToRoom = (code: string, hostUid: string, charId: string) =>
  mutate(code, (r) => {
    if (r.hostId !== hostUid || r.players.length >= r.maxPlayers) return null;
    return { players: [...r.players, { uid: `bot_${Math.random().toString(36).slice(2, 8)}`, name: 'كمبيوتر', photoURL: '', charId, ready: true, isBot: true, level: 1 }] };
  });

export async function leaveRoom(code: string, uid: string) {
  const d = need();
  const ref = doc(d, 'rooms', code);
  await runTransaction(d, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) return;
    const r = s.data() as OnlineRoomDoc;
    const rest = r.players.filter((p) => p.uid !== uid);
    const humans = rest.filter((p) => !p.isBot);
    if (humans.length === 0) { tx.delete(ref); return; }
    tx.update(ref, { players: rest, hostId: r.hostId === uid ? humans[0].uid : r.hostId });
  });
}

export function watchRoom(code: string, cb: (r: OnlineRoomDoc | null) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(doc(db, 'rooms', code), (s) => cb(s.exists() ? (s.data() as OnlineRoomDoc) : null), () => cb(null));
}

export const roomExists = async (code: string) => (await getDoc(doc(need(), 'rooms', code))).exists();
export const deleteRoom = (code: string) => deleteDoc(doc(need(), 'rooms', code));

/* ------------------- مزامنة المباراة: المضيف هو المرجع (انظر ONLINE-SYNC.md) ------------------- */
export type RemoteActionType = 'roll' | 'buy' | 'install' | 'auction' | 'build' | 'jailPay' | 'jailCard' | 'jailRoll'
  | 'declineBuy' | 'chooseAuction' | 'auctionBid' | 'declineBuild' | 'closeCard' | 'manage' | 'pickTarget' | 'pickTile' | 'playHeld';
export interface RemoteAction { type: RemoteActionType; seat: number; tile?: number; amount?: number; op?: string; target?: number; cardId?: string; }
export interface StoredAction extends RemoteAction { id: string; uid: string; }

const MIN_PUSH_GAP_MS = 250;
const MAX_PUSH_GAP_MS = 30000;
const lastPush = new Map<string, number>();
const pushFails = new Map<string, number>();
const pending = new Map<string, { json: string; version: number }>();

/** المضيف فقط: يكتب لقطة الحالة (نص JSON واحد) بحد أدنى 250ms بين كل كتابتين. يدمج التغييرات السريعة.
 *  كتابة فاشلة (مثلاً اتفقدت المضيفية) تبطّئ المحاولات تدريجيًا بدل قصف السيرفر كل 250ms. */
export function pushState(code: string, stateJson: string, version: number) {
  const d = need();
  const flush = async () => {
    const q = pending.get(code); if (!q) return;
    pending.delete(code); lastPush.set(code, Date.now());
    try {
      await setDoc(doc(d, 'rooms', code, 'state', 'current'), { json: q.json, version: q.version, ts: serverTimestamp() });
      pushFails.delete(code);
    } catch {
      // ممكن يكون اتسحب منه المضيفية (الـ Rules بترفض) أو الشبكة واقعة — نهدّي الإيقاع ونستنى
      pushFails.set(code, (pushFails.get(code) ?? 0) + 1);
      lastPush.set(code, Date.now() - MIN_PUSH_GAP_MS + Math.min(MAX_PUSH_GAP_MS, MIN_PUSH_GAP_MS * 2 ** (pushFails.get(code) ?? 1)));
    }
  };
  const wait = Math.max(0, MIN_PUSH_GAP_MS - (Date.now() - (lastPush.get(code) ?? 0)));
  const had = pending.has(code);
  pending.set(code, { json: stateJson, version });
  if (!had) window.setTimeout(() => { void flush(); }, wait);
}

export function watchState(code: string, cb: (stateJson: string, version: number) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(doc(db, 'rooms', code, 'state', 'current'), (s) => {
    const v = s.data(); if (v && typeof v.json === 'string') cb(v.json, v.version ?? 0);
  }, () => {});
}

/** أي لاعب: يبعت أكشن للمضيف. */
export async function sendAction(code: string, uid: string, a: RemoteAction) {
  const d = need();
  const clean = Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined));
  await addDoc(collection(d, 'rooms', code, 'actions'), { ...clean, uid, ts: serverTimestamp() });
}

/** المضيف فقط: يستقبل الأكشنز بالترتيب، وكل أكشن بيتمسح بعد تسليمه. */
export function watchActions(code: string, cb: (a: StoredAction) => void): () => void {
  if (!db) return () => {};
  const d = db;
  return onSnapshot(query(collection(d, 'rooms', code, 'actions'), orderBy('ts')), (s) => {
    s.docChanges().forEach((c: DocumentChange) => {
      if (c.type !== 'added') return;
      const v = c.doc.data();
      cb({ id: c.doc.id, uid: v.uid, type: v.type, seat: v.seat, tile: v.tile, amount: v.amount, op: v.op });
      void deleteDoc(c.doc.ref);
    });
  }, () => {});
}


/* ----------------------------- نبض المضيف والحضور ----------------------------- */
export const HOST_BEAT_MS = 8000;
// تاب في الخلفية (أو موبايل اتقفل) بيبطّل التايمرز لمرة كل دقيقة تقريبًا، فلازم نافذة الاستغناء عن المضيف
// تبقى أكبر من كده بحاشية أمان، وإلا ضيف ياخد المضيفية من مضيف حي ويتعمل انشقاق في المباراة.
// الـ Rules بتسمح بالتسليم بعد 75 ثانية سكون (أقل من 90 عشان العميل يستنى أكتر من السيرفر).
export const HOST_STALE_MS = 90000;
export const GUEST_BEAT_MS = 10000;
export const GUEST_ABSENT_MS = 30000;

/** المضيف: يجدّد ts في لقطة الحالة كل 8 ثواني حتى لو اللعبة واقفة (الضيوف بيعتمدوا عليه). */
export function startHostBeat(code: string): () => void {
  if (!db) return () => {};
  const d = db;
  const tick = () => { void updateDoc(doc(d, 'rooms', code, 'state', 'current'), { ts: serverTimestamp() }).catch(() => {}); };
  tick();
  const t = window.setInterval(tick, HOST_BEAT_MS);
  return () => window.clearInterval(t);
}

/** الضيف: يراقب لقطة الحالة. لو ts ماتغيرش HOST_STALE_MS (بساعة الجهاز المحلية، فمفيش مشكلة فرق ساعات) يبلّغ إن المضيف وقع. */
export function watchHostStale(code: string, cb: (stale: boolean) => void): () => void {
  if (!db) return () => {};
  let last = Date.now(); let stale = false;
  const set = (v: boolean) => { if (v !== stale) { stale = v; cb(v); } };
  const un = onSnapshot(doc(db, 'rooms', code, 'state', 'current'), (s) => {
    if (s.metadata.hasPendingWrites) return;
    last = Date.now(); set(false);
  }, () => {});
  const t = window.setInterval(() => { if (Date.now() - last > HOST_STALE_MS) set(true); }, 3000);
  return () => { un(); window.clearInterval(t); };
}

/** يستلم المضيفية (الـ Rules بترفض لو نبض المضيف الأصلي لسه حي). Transaction عشان واحد بس ياخدها.
 *  يحاول تاني كل شوية لو فشل — ممكن تكون محاولة بدري على نافذة السيرفر أو شبكة لحظية. */
export async function claimHost(code: string, uid: string, expectedHost: string): Promise<boolean> {
  const d = need();
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const ok = await runTransaction(d, async (tx) => {
        const ref = doc(d, 'rooms', code);
        const s = await tx.get(ref);
        if (!s.exists()) return false;
        if (s.data().hostId === uid) return true;
        if (expectedHost && s.data().hostId !== expectedHost) return false; // واحد تاني سبقك
        const st = await tx.get(doc(d, 'rooms', code, 'state', 'current'));
        if (!st.exists()) return false;
        tx.update(ref, { hostId: uid });
        return true;
      });
      if (ok) return true;
      return false; // حد تاني سبق — مفيش فايدة من إعادة المحاولة
    } catch {
      // رفض من الـ Rules (نبض المضيف لسه جوه النافذة) أو مشكلة شبكة — نحاول تاني بعد شوية
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  return false;
}

export async function getStateJson(code: string): Promise<string | null> {
  if (!db) return null;
  try { const s = await getDoc(doc(db, 'rooms', code, 'state', 'current')); const v = s.data(); return v && typeof v.json === 'string' ? v.json : null; } catch { return null; }
}

/** مضيف جديد: يمسح الأكشنات القديمة اللي اتبعتت والمضيف السابق واقع. */
export async function clearActions(code: string) {
  if (!db) return;
  const d = db;
  try { const s = await getDocs(collection(d, 'rooms', code, 'actions')); await Promise.all(s.docs.map((x) => deleteDoc(x.ref))); } catch { /* ignore */ }
}

/** أي لاعب: نبضة حضور كل 10 ثواني. */
export function startPresence(code: string, uid: string): () => void {
  if (!db) return () => {};
  const d = db;
  const tick = () => { void setDoc(doc(d, 'rooms', code, 'presence', uid), { ts: serverTimestamp() }).catch(() => {}); };
  tick();
  const t = window.setInterval(tick, GUEST_BEAT_MS);
  return () => window.clearInterval(t);
}

/** المضيف: آخر مرة وصلت فيها نبضة كل لاعب (بساعة الجهاز المحلي). isAbsent(uid) = مفيش نبضة جديدة من GUEST_ABSENT_MS. */
export function watchPresence(code: string, cb: (isAbsent: (uid: string) => boolean) => void): () => void {
  if (!db) return () => {};
  const seenAt = new Map<string, number>(); const lastTs = new Map<string, number>();
  const started = Date.now();
  const isAbsent = (uid: string) => Date.now() - (seenAt.get(uid) ?? started) > GUEST_ABSENT_MS;
  cb(isAbsent);
  return onSnapshot(collection(db, 'rooms', code, 'presence'), (s) => {
    s.docs.forEach((x) => {
      const v = x.data().ts; const ms = v && typeof v.toMillis === 'function' ? v.toMillis() : 0;
      if (ms !== lastTs.get(x.id)) { lastTs.set(x.id, ms); seenAt.set(x.id, Date.now()); }
    });
    cb(isAbsent);
  }, () => {});
}
