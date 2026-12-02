import {
  collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, orderBy, startAt, endAt, limit, onSnapshot, serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { encodeGeohash, decodeGeohash, distanceKm } from './geohash';
import type { FriendEntry, FriendRequest, NearbyPlayer, PlayerProfile } from './types';

const need = () => { if (!db) throw new Error('offline'); return db; };

/* ----------------------------------- الأصدقاء ----------------------------------- */
export async function findByFriendCode(code: string): Promise<{ uid: string; name: string; photoURL: string; level: number } | null> {
  const d = need();
  const c = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(c)) return null;
  const s = await getDoc(doc(d, 'friendCodes', c));
  if (!s.exists()) return null;
  const uid = s.data().uid as string;
  const p = await getDoc(doc(d, 'players', uid));
  if (!p.exists()) return null;
  const x = p.data();
  return { uid, name: x.name ?? 'لاعب', photoURL: x.photoURL ?? '', level: x.level ?? 1 };
}

export async function sendFriendRequest(me: PlayerProfile, toUid: string) {
  const d = need();
  if (toUid === me.uid) throw new Error('self');
  await setDoc(doc(d, 'friendRequests', `${me.uid}_${toUid}`), {
    from: me.uid, to: toUid, fromName: me.name, fromPhoto: me.photoURL, status: 'pending', createdAt: serverTimestamp(),
  });
}

export async function respondRequest(me: PlayerProfile, req: FriendRequest, accept: boolean) {
  const d = need();
  if (!accept) { await deleteDoc(doc(d, 'friendRequests', req.id)); return; }
  const b = writeBatch(d);
  b.set(doc(d, 'players', me.uid, 'friends', req.from), { name: req.fromName, photoURL: req.fromPhoto, since: serverTimestamp() });
  b.set(doc(d, 'players', req.from, 'friends', me.uid), { name: me.name, photoURL: me.photoURL, since: serverTimestamp() });
  b.delete(doc(d, 'friendRequests', req.id));
  await b.commit();
}

export async function removeFriend(me: PlayerProfile, friendUid: string) {
  const d = need();
  const b = writeBatch(d);
  b.delete(doc(d, 'players', me.uid, 'friends', friendUid));
  b.delete(doc(d, 'players', friendUid, 'friends', me.uid));
  await b.commit();
}

export function watchFriends(uid: string, cb: (f: FriendEntry[]) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'players', uid, 'friends'), (s) => {
    cb(s.docs.map((x) => ({ uid: x.id, name: x.data().name ?? 'لاعب', photoURL: x.data().photoURL ?? '', level: x.data().level ?? 1 })));
  }, () => {});
}

export function watchRequests(uid: string, cb: (r: FriendRequest[]) => void): () => void {
  if (!db) return () => {};
  return onSnapshot(query(collection(db, 'friendRequests'), where('to', '==', uid)), (s) => {
    cb(s.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<FriendRequest, 'id'>) })));
  }, () => {});
}

/** رابط دعوة: بيفتح اللعبة ويملأ كود الصديق تلقائيًا. */
export const inviteLink = (friendCode: string) => `${location.origin}${location.pathname}?friend=${friendCode}`;
export const friendCodeFromUrl = () => new URLSearchParams(location.search).get('friend');

/* ------------------------------- أقرب لاعبين (بموافقة) ------------------------------- */
const NEARBY_PREC = 5; // ~ خلية 5 كم، مش موقع دقيق

export function getPosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((res, rej) => {
    if (!('geolocation' in navigator)) { rej(new Error('unsupported')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => rej(e), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}

/** يشارك موقعًا تقريبيًا (geohash 5 خانات فقط، مش الإحداثيات) بعد موافقة المستخدم. */
export async function shareNearby(me: PlayerProfile) {
  const d = need();
  const pos = await getPosition();
  const gh = encodeGeohash(pos.lat, pos.lon, NEARBY_PREC);
  await setDoc(doc(d, 'nearby', me.uid), { uid: me.uid, name: me.name, photoURL: me.photoURL, level: me.level, geohash: gh, ts: serverTimestamp() });
  return { geohash: gh, pos };
}

export async function stopNearby(uid: string) { await deleteDoc(doc(need(), 'nearby', uid)); }

export async function findNearby(me: PlayerProfile, pos: { lat: number; lon: number }): Promise<NearbyPlayer[]> {
  const d = need();
  const gh = encodeGeohash(pos.lat, pos.lon, 4); // نطاق أوسع للبحث (~20-40 كم)
  const s = await getDocs(query(collection(d, 'nearby'), orderBy('geohash'), startAt(gh), endAt(gh + '\uf8ff'), limit(60)));
  const cutoff = Date.now() - 24 * 3600 * 1000;
  const out: NearbyPlayer[] = [];
  s.forEach((x) => {
    const v = x.data();
    if (x.id === me.uid) return;
    const t = v.ts?.toMillis?.() ?? 0;
    if (t && t < cutoff) return;
    out.push({ uid: x.id, name: v.name ?? 'لاعب', photoURL: v.photoURL ?? '', level: v.level ?? 1, distanceKm: distanceKm(pos, decodeGeohash(v.geohash)) });
  });
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20);
}
