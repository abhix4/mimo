import { useEffect, useRef } from 'react';
import { useReducedMotionPreference } from '../../components/ui/mimo/useReducedMotion';
import type { MimoHandle } from './MimoMascot';
import { MimoMascot } from './MimoMascot';
import meadow from '../../assets/landscape.webp';
import meadowPortrait from '../../assets/landscape-portrait.webp';
import './loading-screen.css';

export default function MimoLoadingScreen({ message = 'Getting your space ready…' }: { message?: string }) {
  const reducedMotion = useReducedMotionPreference();
  const mascot = useRef<MimoHandle>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const firstHop = window.setTimeout(() => mascot.current?.tap(), 300);
    const timer = window.setInterval(() => mascot.current?.tap(), 3200);
    return () => {
      window.clearTimeout(firstHop);
      window.clearInterval(timer);
    };
  }, [reducedMotion]);

  return (
    <main className="mimo-loading-screen">
      <link rel="preload" as="image" href={meadow} fetchPriority="high" media="(orientation: landscape)" />
      <link rel="preload" as="image" href={meadowPortrait} fetchPriority="high" media="(orientation: portrait)" />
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
