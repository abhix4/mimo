import MimoLoadingScreen from '../features/mascot/MimoLoadingScreen';
import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import Onboarding from '../features/onboarding/Onboarding';
import Landing from '../features/landing/Landing';
import SessionGate, { useAccount } from '../features/auth/SessionGate';
import '../App.css';
import '../styles/landscape-theme.css';

// Design previews load without authentication; account onboarding uses SessionGate.
const MascotPlayground = import.meta.env.DEV ? lazy(() => import('../features/mascot/MascotPlayground')) : null;
// Keep the chat, motion library and design system off the welcome path.
const LittleWorld = lazy(() => import('../features/world/LittleWorld'));
const DesignSystem = lazy(() => import('../features/design-system/DesignSystem'));
const ExistingApp = lazy(() => import('./AuthenticatedApp'));
export function AccountRoutes() {
  const { pathname } = useLocation();
  const { session } = useAccount();
  if (pathname === '/' && !session) {
    return <div className="App"><div className="app-route-viewport"><Landing /></div></div>;
  }
  return <Suspense fallback={<MimoLoadingScreen />}><ExistingApp /></Suspense>;
}
export default function App() {
  const { pathname } = useLocation();
  if (import.meta.env.DEV && pathname === '/dev/mascot' && MascotPlayground) return <Suspense fallback={<MimoLoadingScreen message="Waking Mimo up…" />}><MascotPlayground /></Suspense>;
  if (pathname === '/onboarding/preview' || pathname === '/onboarding/preview/') return <Onboarding />;
  if (pathname === '/world/preview' || pathname === '/world/preview/') return (
    <Suspense fallback={<MimoLoadingScreen message="Opening the meadow…" />}><LittleWorld name="friend" /></Suspense>
  );
  if (pathname === '/design-system' || pathname === '/design-system/') return (
    <Suspense fallback={<MimoLoadingScreen />}><DesignSystem /></Suspense>
  );
  return <SessionGate><AccountRoutes /></SessionGate>;
}
