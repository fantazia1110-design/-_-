import {
  GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, signOut as fbSignOut, onAuthStateChanged, type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { PROVIDERS } from './config';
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

export async function signIn(p: ProviderId): Promise<User> {
  if (!auth) throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' });
  if (!PROVIDERS[p]) throw Object.assign(new Error('disabled'), { code: 'auth/operation-not-allowed' });
  const provider = p === 'google' ? new GoogleAuthProvider() : new FacebookAuthProvider();
  if (p === 'google') (provider as GoogleAuthProvider).setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOut() { if (auth) await fbSignOut(auth); }

export function providerOf(u: User): ProviderId {
  return u.providerData.some((d) => d.providerId === 'facebook.com') ? 'facebook' : 'google';
}
