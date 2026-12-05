import { doc, collection, where, addDoc, setDoc, runTransaction, onSnapshot, deleteDoc, serverTimestamp, getDoc, getDocs, updateDoc, query, orderBy, type DocumentChange } from 'firebase/firestore';
import { db } from './firebase';
import type { PlayerProfile } from './types';
import { freeColor, charColor, sameColor } from '../game/palette';

export interface RoomPlayer { uid: string; name: string; photoURL: string; charId: string; ready: boolean; isBot?: boolean; level: number; /** لون اللاعب (hex) — فريد جوه الغرفة */ color?: string; }
/** إعدادات المباراة اللي صاحب الغرفة بيختارها: الطور (الدولة/المنطقة)، الجولات، الرصيد، التقسيط، المزادات، شكل النهاية. */
export interface RoomCfg { countryId: string; rounds: number; endMode: 'timed' | 'open'; startCash: number; installments: boolean; auctions: boolean; }
export interface OnlineRoomDoc {
  code: string; hostId: string; maxPlayers: number; status: 'lobby' | 'playing' | 'finished'; players: RoomPlayer[]; seed: number; invited: string[];
  /** غرفة معروضة في قايمة «لاعبين متاحين» */
  public?: boolean; cfg?: RoomCfg; hb?: { toMillis?: () => number } | null;
}

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
const need = () => { if (!db) throw new Error('offline'); return db; };
/** لون ابتدائي: لون الشخصية لو فاضي، وإلا أول لون فاضي. الشخصية ممكن تتكرر بس اللون لأ. */
const asPlayer = (p: PlayerProfile, charId: string, ready = false, taken: (string | undefined)[] = []): RoomPlayer => ({
  uid: p.uid, name: p.name, photoURL: p.photoURL, charId, ready, level: p.level, color: freeColor(taken, charColor(charId)),
});

export interface CreateOpts { public?: boolean; maxPlayers?: number; cfg?: RoomCfg; }

export async function createRoom(me: PlayerProfile, charId: string, invited: string[] = [], opts: CreateOpts = {}): Promise<string> {
  const d = need();
  for (let i = 0; i < 6; i++) {
    const code = genCode();
    const ref = doc(d, 'rooms', code);
    const ok = await runTransaction(d, async (tx) => {
      if ((await tx.get(ref)).exists()) return false;
      tx.set(ref, {
        code, hostId: me.uid, maxPlayers: Math.min(8, Math.max(2, opts.maxPlayers ?? 4)), status: 'lobby', players: [asPlayer(me, charId, true)],
        seed: Math.floor(Math.random() * 2 ** 31), invited, createdAt: serverTimestamp(), hb: serverTimestamp(),
        public: !!opts.public, ...(opts.cfg ? { cfg: opts.cfg } : {}),
      });
      return true;
    });
    if (ok) return code;
  }
  throw new Error('code');
}

export async function joinRoom(me: PlayerProfile, code: string, charId: string, ready = false) {
  const d = need();
  const ref = doc(d, 'rooms', code.trim().toUpperCase());
  await runTransaction(d, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) throw new Error('not-found');
    const r = s.data() as OnlineRoomDoc;
    if (r.players.some((p) => p.uid === me.uid)) return;
    if (r.status !== 'lobby') throw new Error('started');
    if (r.players.length >= r.maxPlayers) throw new Error('full');
    tx.update(ref, { players: [...r.players, asPlayer(me, charId, ready, r.players.map((x) => x.color))] });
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

/** تغيير الشخصية جوه الغرفة. الشخصية ممكن تتكرر، بس لونها لازم يختلف: لو لوني بقى زي لون حد تاني بنختار أول لون فاضي. */
export const setRoomChar = (code: string, uid: string, charId: string) =>
  mutate(code, (r) => {
    const others = r.players.filter((p) => p.uid !== uid).map((p) => p.color);
    return { players: r.players.map((p) => {
      if (p.uid !== uid) return p;
      const keep = p.color && !others.some((o) => sameColor(o, p.color));
      const dupe = r.players.some((o) => o.uid !== uid && o.charId === charId);
      // شخصية واخداها حد تاني: لونها الأصلي غالبًا واخده، فنضمن لون مختلف
      return { ...p, charId, color: keep && !dupe ? p.color : freeColor(others, dupe ? undefined : charColor(charId)) };
    }) };
  });

/** تغيير لون اللاعب: مرفوض لو لون حد تاني. */
export const setRoomColor = (code: string, uid: string, color: string) =>
  mutate(code, (r) => (r.players.some((p) => p.uid !== uid && sameColor(p.color, color)) ? null : { players: r.players.map((p) => (p.uid === uid ? { ...p, color } : p)) }));

/** صاحب الغرفة يغيّر الإعدادات وهي لسه في اللوبي. تغيير الإعدادات بيرجّع الكل «مش جاهز» عشان محدش يتفاجئ. */
export const updateRoomSettings = (code: string, hostUid: string, patch: { maxPlayers?: number; cfg?: RoomCfg; public?: boolean }) =>
  mutate(code, (r) => {
    if (r.hostId !== hostUid || r.status !== 'lobby') return null;
    const maxPlayers = Math.min(8, Math.max(2, r.players.length, patch.maxPlayers ?? r.maxPlayers));
    return {
      maxPlayers, ...(patch.cfg ? { cfg: patch.cfg } : {}), ...(patch.public !== undefined ? { public: patch.public } : {}),
      players: r.players.map((p) => (p.uid === hostUid || p.isBot ? p : { ...p, ready: false })),
    };
  });

/** نبضة اللوبي: صاحب الغرفة بيجدد hb عشان الغرفة تفضل ظاهرة في «لاعبين متاحين». غرفة ساكتة بتختفي لوحدها. */
export const touchRoom = (code: string) => { if (!db) return Promise.resolve(); return updateDoc(doc(db, 'rooms', code), { hb: serverTimestamp() }).catch(() => {}); };
export const LOBBY_BEAT_MS = 20000;
const LOBBY_FRESH_MS = 100000; // أكبر من دقيقة: تاب في الخلفية بيبطّأ التايمرز

const isFresh = (r: OnlineRoomDoc) => {
  const ms = r.hb && typeof r.hb.toMillis === 'function' ? r.hb.toMillis() : 0;
  return !ms || Date.now() - ms < LOBBY_FRESH_MS; // لسه بيتكتب محليًا = جديدة
};
const isOpen = (r: OnlineRoomDoc) => r.public === true && r.status === 'lobby' && r.players.length < r.maxPlayers && r.players.some((p) => !p.isBot) && isFresh(r);

/** قايمة الغرف المفتوحة دلوقتي (لاعبين مستنيين حد يلعب معاهم). */
export function watchOpenRooms(cb: (r: OnlineRoomDoc[]) => void): () => void {
  if (!db) return () => {};
  let last: OnlineRoomDoc[] = [];
  const emit = () => cb(last.filter(isOpen));
  const un = onSnapshot(query(collection(db, 'rooms'), where('public', '==', true), where('status', '==', 'lobby')), (s) => {
    last = s.docs.map((x) => x.data() as OnlineRoomDoc); emit();
  }, () => cb([]));
  const t = window.setInterval(emit, 15000); // يشيل الغرف اللي سكتت من غير ما نستنى تغيير
  return () => { un(); window.clearInterval(t); };
}

/** بحث سريع: ينضم لأول غرفة مفتوحة فيها مكان والشخصية اللي اخترتها فاضية، وإلا يفتح غرفة عامة بإعداداتك. */
export async function quickMatch(me: PlayerProfile, charId: string, mk: CreateOpts): Promise<{ code: string; created: boolean }> {
  const d = need();
  const s = await getDocs(query(collection(d, 'rooms'), where('public', '==', true), where('status', '==', 'lobby')));
  const cands = s.docs.map((x) => x.data() as OnlineRoomDoc)
    .filter((r) => isOpen(r) && r.hostId !== me.uid && !r.players.some((p) => p.uid === me.uid))
    .sort((a, b) => b.players.length - a.players.length);
  for (const r of cands) {
    try { await joinRoom(me, r.code, charId, true); return { code: r.code, created: false }; } catch { /* اتملت أو اتحجزت الشخصية — الغرفة اللي بعدها */ }
  }
  return { code: await createRoom(me, charId, [], { ...mk, public: true }), created: true };
}

/** إعدادات البحث السريع: ثابتة (الغريب مبيختارش). دوري 1×1 على مصر، 30 جولة، تقسيط ومزادات. */
export const QUICK_MAX = 2;

/** لاعبين دوّروا في نفس اللحظة وكل واحد فتح غرفة: اللي كوده أصغر يفضل والتاني يروحله. بترجع الكود الجديد لو انتقلت. */
export async function mergeQuick(me: PlayerProfile, code: string, charId: string): Promise<string | null> {
  const d = need();
  const s = await getDocs(query(collection(d, 'rooms'), where('public', '==', true), where('status', '==', 'lobby')));
  const mine = s.docs.map((x) => x.data() as OnlineRoomDoc).find((r) => r.code === code);
  if (!mine || mine.players.length !== 1) return null;
  const other = s.docs.map((x) => x.data() as OnlineRoomDoc)
    .filter((r) => isOpen(r) && r.code < code && r.hostId !== me.uid)
    .sort((a, b) => a.code.localeCompare(b.code))[0];
  if (!other) return null;
  try { await joinRoom(me, other.code, charId, true); } catch { return null; }
  await leaveRoom(code, me.uid).catch(() => {});
  return other.code;
}

export const startRoom = (code: string, hostUid: string) =>
  mutate(code, (r) => (r.hostId === hostUid && r.players.length >= 2 && r.players.every((p) => p.ready || p.isBot) ? { status: 'playing' } : null));

export const addBotToRoom = (code: string, hostUid: string, charId: string) =>
  mutate(code, (r) => {
    if (r.hostId !== hostUid || r.players.length >= r.maxPlayers) return null;
    return { players: [...r.players, { uid: `bot_${Math.random().toString(36).slice(2, 8)}`, name: 'كمبيوتر', photoURL: '', charId, ready: true, isBot: true, level: 1, color: freeColor(r.players.map((x) => x.color), charColor(charId)) }] };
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
  | 'declineBuy' | 'chooseAuction' | 'auctionBid' | 'declineBuild' | 'closeCard' | 'manage' | 'pickTarget' | 'pickTile' | 'playHeld' | 'tradeRespond' | 'tradeCancel';
export interface RemoteAction { type: RemoteActionType; seat: number; tile?: number; amount?: number; op?: string; target?: number; cardId?: string; accept?: boolean; }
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
/** للواجهة بس (شاشة «الخصم خرج»): نبضتين فاتوا. أقل من نوافذ التسليم وإعادة اللعب الآلي، فمفيش أثر على المباراة؛ ولو النبض رجع الشاشة بتختفي. */
export const QUIET_MS = 20000;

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
export function watchHostStale(code: string, cb: (stale: boolean) => void, ms: number = HOST_STALE_MS): () => void {
  if (!db) return () => {};
  let last = Date.now(); let stale = false;
  const set = (v: boolean) => { if (v !== stale) { stale = v; cb(v); } };
  const un = onSnapshot(doc(db, 'rooms', code, 'state', 'current'), (s) => {
    if (s.metadata.hasPendingWrites) return;
    last = Date.now();
    // المضيف ضغط «اخرج» بنفسه: للواجهة بس (التسليم الفعلي لسه بيستنى نافذته)
    if (ms < HOST_STALE_MS && (s.data() as { hostLeft?: boolean } | undefined)?.hostLeft) { set(true); return; }
    set(false);
  }, () => {});
  const t = window.setInterval(() => { if (Date.now() - last > ms) set(true); }, 3000);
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
  const tick = () => { void setDoc(doc(d, 'rooms', code, 'presence', uid), { ts: serverTimestamp(), left: false }, { merge: true }).catch(() => {}); };
  tick();
  const t = window.setInterval(tick, GUEST_BEAT_MS);
  return () => window.clearInterval(t);
}

/** المضيف: آخر مرة وصلت فيها نبضة كل لاعب (بساعة الجهاز المحلي). isAbsent(uid) = مفيش نبضة جديدة من GUEST_ABSENT_MS. */
export function watchPresence(code: string, cb: (isAbsent: (uid: string, ms?: number) => boolean) => void): () => void {
  if (!db) return () => {};
  const seenAt = new Map<string, number>(); const lastTs = new Map<string, number>();
  const started = Date.now();
  const left = new Set<string>();
  const isAbsent = (uid: string, ms: number = GUEST_ABSENT_MS) => (ms < GUEST_ABSENT_MS && left.has(uid)) || Date.now() - (seenAt.get(uid) ?? started) > ms;
  cb(isAbsent);
  return onSnapshot(collection(db, 'rooms', code, 'presence'), (s) => {
    s.docs.forEach((x) => {
      const v = x.data().ts; const ms = v && typeof v.toMillis === 'function' ? v.toMillis() : 0;
      if (x.data().left === true) left.add(x.id); else left.delete(x.id);
      if (ms !== lastTs.get(x.id)) { lastTs.set(x.id, ms); seenAt.set(x.id, Date.now()); }
    });
    cb(isAbsent);
  }, () => {});
}

/* ------------------- محادثة اللوبي (تشاور قبل المباراة) -------------------
   مخزّنة في مستند الحضور بتاع كل لاعب (rooms/{code}/presence/{uid}.msgs) عشان القواعد الحالية بتسمح لكل لاعب يكتب مستنده بس
   وكله يقرأ. آخر 30 رسالة لكل لاعب. */
export interface ChatMsg { uid: string; name: string; t: string; at: number; }
export async function sendChat(code: string, me: { uid: string; name: string }, text: string) {
  const d = need();
  const t = text.trim().slice(0, 200); if (!t) return;
  const ref = doc(d, 'rooms', code, 'presence', me.uid);
  const cur = ((await getDoc(ref)).data()?.msgs ?? []) as ChatMsg[];
  await setDoc(ref, { msgs: [...cur, { uid: me.uid, name: me.name, t, at: Date.now() }].slice(-30) }, { merge: true });
}
export function watchChat(code: string, cb: (m: ChatMsg[]) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'rooms', code, 'presence'), (s) => {
    const all: ChatMsg[] = [];
    s.docs.forEach((x) => { const m = x.data().msgs; if (Array.isArray(m)) all.push(...(m as ChatMsg[])); });
    cb(all.sort((a, b) => a.at - b.at).slice(-60));
  }, () => {});
}

/** اللاعب ضغط «اخرج»: إشارة فورية للباقيين (best effort). الضيف بيعلّم حضوره، والمضيف بيعلّم لقطة الحالة. */
export function signalLeft(code: string, uid: string, isHost: boolean) {
  if (!db) return;
  const d = db;
  if (isHost) void updateDoc(doc(d, 'rooms', code, 'state', 'current'), { hostLeft: true }).catch(() => {});
  else void setDoc(doc(d, 'rooms', code, 'presence', uid), { left: true }, { merge: true }).catch(() => {});
}
