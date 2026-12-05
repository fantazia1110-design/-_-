import {
  GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, signInWithCredential, signOut as fbSignOut, onAuthStateChanged, type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { PROVIDERS, GOOGLE_CLIENT_ID } from './config';
import type { ProviderId } from './types';

export const providerEnabled = (p: ProviderId) => !!auth && PROVIDERS[p];

export function watchAuth(cb: (u: User | null) => void): () => void {
  if (!auth) { cb(null); return () => {}; }
  return onAuthStateChanged(auth, cb);
}

/** رسالة خطأ عربية واضحة بدل كود Firebase الخام. */
export function authErrorText(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return 'اتقفلت نافذة الدخول قبل ما تخلص.';
    case 'auth/popup-blocked': return 'المتصفح منع نافذة الدخول. اسمح بالنوافذ المنبثقة وجرب تاني.';
    case 'auth/unauthorized-domain': return 'الدومين ده مش مسموح له بالدخول في إعدادات Firebase.';
    case 'auth/network-request-failed': return 'مفيش نت. اتأكد من الاتصال وجرب تاني.';
    case 'auth/operation-not-allowed': return 'طريقة الدخول دي لسه متفعلتش.';
    case 'auth/account-exists-with-different-credential': return 'الإيميل ده مسجل بطريقة دخول تانية. جرب جوجل.';
    default: return 'مقدرناش نسجل الدخول. جرب تاني.';
  }
}

/* دخول جوجل عبر Google Identity Services: ما بيعتمدش على صفحة firebaseapp.com عبر الدومينات،
   فبيشتغل حتى لو المتصفح بيقيّد التخزين لطرف تالت (سفاري/موبايل). */
interface GisTokenResponse { access_token?: string; error?: string }
interface GisClient { requestAccessToken(o?: { prompt?: string }): void }
declare global {
  interface Window {
    google?: { accounts: { oauth2: { initTokenClient(c: { client_id: string; scope: string; callback: (r: GisTokenResponse) => void; error_callback?: (e: { type?: string }) => void }): GisClient } } };
  }
}
let gisLoading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisLoading ??= new Promise<void>((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisLoading = null; rej(Object.assign(new Error('gis'), { code: 'auth/network-request-failed' })); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

async function googleAccessToken(): Promise<string> {
  await loadGis();
  return new Promise((res, rej) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: 'openid email profile',
      callback: (r) => (r.access_token ? res(r.access_token) : rej(Object.assign(new Error(r.error ?? 'gis'), { code: 'auth/cancelled-popup-request' }))),
      error_callback: (e) => rej(Object.assign(new Error(e.type ?? 'gis'), { code: e.type === 'popup_failed_to_open' ? 'auth/popup-blocked' : 'auth/popup-closed-by-user' })),
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });
}

export async function signIn(p: ProviderId): Promise<User> {
  if (!auth) throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' });
  if (!PROVIDERS[p]) throw Object.assign(new Error('disabled'), { code: 'auth/operation-not-allowed' });
  if (p === 'google') {
    const token = await googleAccessToken();
    return (await signInWithCredential(auth, GoogleAuthProvider.credential(null, token))).user;
  }
  const cred = await signInWithPopup(auth, new FacebookAuthProvider());
  return cred.user;
}

export async function signOut() { if (auth) await fbSignOut(auth); }

export function providerOf(u: User): ProviderId {
  return u.providerData.some((d) => d.providerId === 'facebook.com') ? 'facebook' : 'google';
}
