import meadow from '../../assets/landscape.webp';
import Login from '../auth/Login';
import Footer from '../../components/Footer';
import { useEffect } from 'react';
import './landing.css';

export default function Landing() {
  useEffect(() => {
    const host = document.getElementById('welcome');
    if (!document.getElementById('mimo-page-effects')) {
      const script = document.createElement('script');
      script.id = 'mimo-page-effects';
      script.type = 'module';
      script.src = '/ui-effects/landing.js';
      script.onerror = () => {
        script.remove();
        document.documentElement.classList.add('mo-safe', 'm-enter-done');
      };
      document.head.append(script);
    } else {
      document.dispatchEvent(new Event('mimo:landing-ready'));
    }
    return () => host?.dispatchEvent(new Event('mimo:landing-unmount'));
  }, []);
  return (
    <div className="landing-page">
    <a className="landing-skip" href="#welcome">Skip to content</a>
    <main>
    <section id="welcome" tabIndex={-1} aria-labelledby="welcome-heading" className="hero hero--centred meadow-landing" data-enter data-moment="liquid-type" data-moment-opts='{"strength":0.3}'>
      <img className="landing-scenery" src={meadow} alt="" width="1536" height="1024" aria-hidden="true" />
      <div className="landing-content wrap">
        <div className="landing-intro">
          <div className="landing-heading-group">
            <p className="landing-eyebrow">Meet Mimo, your everyday companion</p>
            <img src="/mimo.webp" alt="Mimo, your journaling companion" width="1536" height="1024" className="landing-bunny" data-enter-media fetchPriority="high" />
            <h1 id="welcome-heading" className="landing-title">A journal for<br />what’s on your mind.</h1>
            <p className="landing-subtitle hero__lead">Write down your day, save a memory, and talk it through with your AI companion.</p>
          </div>
          <div className="landing-login"><Login showInvitation={false} /></div>
          <p className="landing-signin-note">Sign in with your Google account</p>
        </div>
        <p className="landing-footer">No perfect words needed. Just yours.</p>
      </div>
    </section>
    </main>
    <Footer />
    </div>
  );
}
