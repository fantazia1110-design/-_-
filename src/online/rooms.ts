import { doc, runTransaction, onSnapshot, deleteDoc, serverTimestamp, getDoc } from 'firebase/firestore';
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
