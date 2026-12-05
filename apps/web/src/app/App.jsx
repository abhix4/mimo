import MimoLoadingScreen from '../features/mascot/MimoLoadingScreen';
import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import Onboarding from '../features/onboarding/Onboarding';
import DesignSystem from '../features/design-system/DesignSystem';
import LittleWorld from '../features/world/LittleWorld';

// Design previews load without authentication; account onboarding uses SessionGate.
const MascotPlayground = import.meta.env.DEV ? lazy(() => import('../features/mascot/MascotPlayground')) : null;
const ExistingApp = lazy(() => import('./AuthenticatedApp'));
export default function App() {
  const { pathname } = useLocation();
  if (import.meta.env.DEV && pathname === '/dev/mascot' && MascotPlayground) return <Suspense fallback={<MimoLoadingScreen message="Waking Mimo up…" />}><MascotPlayground /></Suspense>;
  if (pathname === '/onboarding/preview' || pathname === '/onboarding/preview/') return <Onboarding />;
  if (pathname === '/world/preview' || pathname === '/world/preview/') return <LittleWorld name="friend" />;
  if (pathname === '/design-system' || pathname === '/design-system/') return <DesignSystem />;
  return <Suspense fallback={<MimoLoadingScreen />}><ExistingApp /></Suspense>;
}
