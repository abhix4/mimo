// Mount the page effects after React renders, using native browser modules so
// these static assets work in both Vite development and production builds.
import { mount } from './moments/moments.js';
// This module starts its entrance on import. Calling refresh here as well would
// start a second word-mask animation while the first waits for fonts.
import './motion/motion.js';

async function mountLanding() {
  const host = document.getElementById('welcome');
  if (!host || host.dataset.effectsMounted === 'true') return;
  host.dataset.effectsMounted = 'true';
  try {
    const effect = await mount(host);
    if (!host.isConnected) { effect?.destroy?.(); return; }
    host.addEventListener('mimo:landing-unmount', () => {
      effect?.destroy?.();
      delete host.__momentP;
      delete host.__moment;
      delete host.dataset.effectsMounted;
      delete host.dataset.momentMounted;
    }, { once: true });
  } catch {
    delete host.dataset.effectsMounted;
    document.documentElement.classList.add('mo-safe', 'm-enter-done');
  }
}

document.addEventListener('mimo:landing-ready', mountLanding);
mountLanding();
