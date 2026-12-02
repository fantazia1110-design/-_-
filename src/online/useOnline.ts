import { useCallback, useEffect, useRef, useState } from 'react';
import { watchAuth, signIn, signOut, authErrorText } from './auth';
import { ensureProfile, loadGuest, watchProfile, claimDaily, claimPrize, claimTask, recordMatch, dailyStatus, setCharacter } from './store';
import { watchFriends, watchRequests } from './social';
import { isOnlineConfigured } from './firebase';
import type { DailyResult, FriendEntry, FriendRequest, PlayerProfile, ProviderId } from './types';

/** حالة الأونلاين الكاملة للواجهة: دخول + ملف + أصدقاء + طلبات. يشتغل كضيف محلي لو مفيش دخول. */
export function useOnline() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadGuest());
  const [ready, setReady] = useState(!isOnlineConfigured());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const subs = useRef<Array<() => void>>([]);

  useEffect(() => {
    const stop = watchAuth(async (u) => {
      subs.current.forEach((f) => f()); subs.current = [];
      if (!u) { setProfile(loadGuest()); setFriends([]); setRequests([]); setReady(true); return; }
      try {
        let p: PlayerProfile | null = null;
        let last: unknown;
        for (let i = 0; i < 3 && !p; i++) {
          try { p = await ensureProfile(u); } catch (e) { last = e; await new Promise((r) => window.setTimeout(r, 900 * (i + 1))); }
        }
        if (!p) throw last;
        setError('');
        setProfile(p);
        subs.current = [watchProfile(u.uid, setProfile), watchFriends(u.uid, setFriends), watchRequests(u.uid, setRequests)];
      } catch (e) { console.warn('[online] profile', e); setError(`مقدرناش نحمّل ملفك. جرب تاني. (${(e as { code?: string }).code ?? (e as Error).message ?? '؟'})`); }
      setReady(true);
    });
    return () => { stop(); subs.current.forEach((f) => f()); };
  }, []);

  const login = useCallback(async (p: ProviderId) => {
    setError(''); setBusy(true);
    try { await signIn(p); } catch (e) { setError(authErrorText(e)); }
    setBusy(false);
  }, []);
  const logout = useCallback(async () => { await signOut(); setProfile(loadGuest()); }, []);

  const refreshGuest = () => { if (profile.provider === 'guest') setProfile(loadGuest()); };
  const daily = useCallback(async (): Promise<DailyResult> => {
    const r = await claimDaily(profile); refreshGuest(); return r;
  }, [profile]);  // eslint-disable-line react-hooks/exhaustive-deps
  const prize = useCallback(async (id: string) => { const p = await claimPrize(profile, id); setProfile(p); }, [profile]);
  const matchDone = useCallback(async (won: boolean) => { const p = await recordMatch(profile, won); setProfile(p); }, [profile]);
  const task = useCallback(async (id: string) => { const p = await claimTask(profile, id); refreshGuest(); setProfile(p); }, [profile]);  // eslint-disable-line react-hooks/exhaustive-deps
  const setChar = useCallback(async (id: string) => { const p = await setCharacter(profile, id); refreshGuest(); setProfile(p); }, [profile]);  // eslint-disable-line react-hooks/exhaustive-deps

  return {
    configured: isOnlineConfigured(), ready, busy, error, profile, signedIn: profile.provider !== 'guest',
    friends, requests, login, logout, daily, prize, matchDone, task, setChar, dailyStatus: dailyStatus(profile),
  };
}
export type OnlineState = ReturnType<typeof useOnline>;
