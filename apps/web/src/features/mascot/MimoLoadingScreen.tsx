import { useEffect, useRef } from 'react';
import { useReducedMotionPreference } from '../../components/ui/mimo/useReducedMotion';
import type { MimoHandle } from './MimoMascot';
import { MimoMascot } from './MimoMascot';
import './loading-screen.css';

export default function MimoLoadingScreen({ message = 'Getting your space ready…' }: { message?: string }) {
  const reducedMotion = useReducedMotionPreference();
  const mascot = useRef<MimoHandle>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const firstHop = window.setTimeout(() => mascot.current?.tap(), 300);
    const timer = window.setInterval(() => mascot.current?.tap(), 2600);
    return () => {
      window.clearTimeout(firstHop);
      window.clearInterval(timer);
    };
  }, [reducedMotion]);

  return (
    <main className="mimo-loading-screen">
      <div className="mimo-loading-content">
      <div className="mimo-loading-art" aria-hidden="true">
        <MimoMascot ref={mascot} expression={reducedMotion ? 'happy' : 'idle'} />
      </div>
      <p role="status">{message}</p>
      <div className="mimo-loading-dots" aria-hidden="true">
        <span /><span /><span />
      </div>
      </div>
    </main>
  );
}
