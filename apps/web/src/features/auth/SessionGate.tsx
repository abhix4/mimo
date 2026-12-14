import { WardrobeProvider } from '../shop/Wardrobe';
import MimoLoadingScreen from '../mascot/MimoLoadingScreen';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { UserProfile } from '@wishper/contracts';
import { Navigate, useLocation } from 'react-router-dom';
import { useRecoilState, useSetRecoilState } from 'recoil';
import { initialAuthCallback, supabase } from './auth';
import { loginState, userState } from '../../app/state';
import api from '../../lib/api';
interface AccountContext { profile: UserProfile | null; session: Session | null; completeOnboarding: (profile: UserProfile) => Promise<void> }
export const Account = createContext<AccountContext | null>(null);
export function useAccount() {
  const account = useContext(Account);
  if (!account) throw new Error('Account provider required');
  return account;
}
export default function SessionGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [isLogged, setLogged] = useRecoilState(loginState);
  const setUser = useSetRecoilState(userState);
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active || event === 'TOKEN_REFRESHED') return;
      setReady(true);
      setLoading(true);
      setSession(next);
      setRetry(v => v + 1);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setError(false);
    setLogged(!!session);
    if (!session) {
      setProfile(null);
      setUser({ email: '', userId: '', name: '', imageUrl: '' });
      setLoading(false);
      return;
    }
    setLoading(true);
    api.get<{ profile: UserProfile | null }>('/api/profile').then(({ data }) => {
      if (!active) return;
      setProfile(data.profile);
      setUser({ userId: session.user.id, email: session.user.email ?? '', name: data.profile?.name ?? session.user.user_metadata?.name ?? '', imageUrl: session.user.user_metadata?.avatar_url ?? '' });
    }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, retry, ready, setLogged, setUser]);
  async function completeOnboarding(next: UserProfile) {
    const { data } = await api.put<{ profile: UserProfile }>('/api/profile', next);
    setProfile(data.profile);
    setUser((previous: { userId: string; name: string; email: string; imageUrl: string }) => ({ ...previous, name: data.profile.name }));
  }
  // Render the public homepage while checking an anonymous session. The same
  // provider/children stay mounted when that check completes, so the landing
  // entrance does not restart. Protected routes still wait for authentication.
  const oauthReturn = initialAuthCallback || new URLSearchParams(search).has('code') || new URLSearchParams(hash.slice(1)).has('access_token');
  const publicLanding = pathname === '/' && !session && (ready || (!isLogged && !oauthReturn));
  if (loading && !publicLanding) return <MimoLoadingScreen />;
  if (error) return <main className="setup-status"><p>We couldn’t load your profile. Please check your connection and try again.</p><button className="meadow-cta" onClick={() => setRetry(v => v + 1)}>Try again</button><button onClick={() => supabase.auth.signOut()}>Sign out</button></main>;
  const isOnboarding = pathname === '/setup' || pathname.startsWith('/setup/') || pathname === '/onboarding' || pathname.startsWith('/onboarding/');
  if (!session && (isOnboarding || pathname.toLowerCase() === '/vault' || ['/profile', '/talk', '/journals', '/insights', '/shop'].includes(pathname.toLowerCase()))) return <Navigate to="/" replace />;
  if (session && !profile && !isOnboarding) return <Navigate to="/onboarding" replace />;
  if (session && profile && isOnboarding) return <Navigate to="/" replace />;
  return <Account.Provider value={{ session, profile, completeOnboarding }}>
    {session ? <WardrobeProvider key={session.user.id} userId={session.user.id}>{children}</WardrobeProvider> : children}
  </Account.Provider>;
}
