import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import FriendsBanner from '../../components/FriendsBanner';
import MimoWordmark, { MimoTitle } from '../../components/MimoWordmark';
import Footer from '../../components/Footer';
import JournalTour from './JournalTour';
import PracticePage from './PracticePage';
import MeadowVisit from './MeadowVisit';
import MimoGuide from './MimoGuide';
import JournalBunny from './JournalBunny';
import Login from '../auth/Login';
import './landing.css';

function WelcomeNav() {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    if (!open) return;
    // The compact menu follows the sign-in button in the keyboard sequence.
    menu.current?.querySelector('a')?.focus({ preventScroll: true });
    function closeOutside(event) {
      if (!menu.current?.contains(event.target) && !toggle.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current.focus();
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <header className="welcome-bar">
      <a href="#welcome" className="welcome-brand" aria-label="Mimo home"><MimoWordmark /></a>
      <nav ref={menu} className="welcome-nav" aria-label="Main navigation">
        <div className="welcome-links" id="welcome-links" data-open={open} onClick={() => setOpen(false)}>
          <a href="#how-it-works">How it works</a>
          <a href="#practice">Try a prompt</a>
          <a href="#meet-mimo">Meet Mimo</a>
          <a href="#faq">FAQ</a>
        </div>
      </nav>
      <Login showInvitation={false} signIn />
      <button ref={toggle} className="welcome-toggle" type="button"
        aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}
        aria-controls="welcome-links" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}

export default function Landing() {
  return (
    <div className="landing-page">
      <a className="landing-skip" href="#welcome-heading">Skip to content</a>
      <main>
        <section id="welcome" tabIndex={-1} aria-labelledby="welcome-heading" className="welcome-cover">
          <div className="welcome-sky">
            <FriendsBanner />
            <WelcomeNav />
          </div>
          <div className="welcome-copy">
            <JournalBunny />
            <h1 id="welcome-heading" tabIndex={-1}><span className="sr-only">Mimo</span><MimoTitle /></h1>
            <h2>A journal you can talk to</h2>
            <p>Write about your day. Ask Mimo’s AI, <q>What made me laugh last week?</q></p>
            <div className="welcome-actions">
              <Login showInvitation={false} />
              <Link className="welcome-chat" to="/world/preview">
                <svg viewBox="0 0 36 34" width="28" aria-hidden="true">
                  <path fill="#138deb" d="M18 1C7 1 1 7 1 16c0 5 2 9 7 12L6 33l10-3C29 31 35 24 35 16S29 1 18 1Z"/>
                  <path stroke="white" strokeLinecap="round" strokeWidth="3.3" d="M12 12v2m12-2v2m-9 5q3 4 6 0" fill="none" />
                </svg>
                Try a chat
              </Link>
            </div>
          </div>
        </section>
        <JournalTour />
        <PracticePage />
        <MeadowVisit />
        <MimoGuide />
        <section className="join-journal" aria-labelledby="join-title">
          <span aria-hidden="true" className="friends-cloud cloud-left" />
          <span aria-hidden="true" className="friends-cloud cloud-right" />
          <h2 id="join-title">What stayed with you today?</h2>
          <div className="welcome-actions"><Login showInvitation={false} /></div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
