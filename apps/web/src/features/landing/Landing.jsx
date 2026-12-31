import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, MessageCircle, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import MeadowScene from '../../components/MeadowScene';
import MimoWordmark from '../../components/MimoWordmark';
import Footer from '../../components/Footer';
import JournalTour from './JournalTour';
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
    function closeOutside(event) {
      if (!menu.current?.contains(event.target)) setOpen(false);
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
        <button ref={toggle} className="welcome-toggle" type="button"
          aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}
          aria-controls="welcome-links" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <div className="welcome-links" id="welcome-links" data-open={open} onClick={() => setOpen(false)}>
          <a href="#how-it-works">How it works</a>
          <a href="#meet-mimo">Meet Mimo</a>
          <a href="#faq">FAQ</a>
        </div>
      </nav>
      <Login showInvitation={false} signIn />
    </header>
  );
}

export default function Landing() {
  return (
    <div className="landing-page">
      <a className="landing-skip" href="#welcome-heading">Skip to content</a>
      <main>
        <section id="welcome" tabIndex={-1} aria-labelledby="welcome-heading" className="welcome-cover">
          <MeadowScene />
          <WelcomeNav />
          <div className="welcome-spread">
            <div className="welcome-copy">
              <h1 id="welcome-heading" tabIndex={-1}>Your journal, <br />with a <span>friend.
                <svg viewBox="0 0 280 24" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 18C62 -1 204 -6 275 11Q284 15 276 19C196 11 77 12 6 24Q-3 24 3 18" fill="#ffbd25"/>
                </svg>
              </span></h1>
              <p>Meet Mimo, your AI journaling companion. Write about your day, talk it through, and spot patterns over time.</p>
              <div className="welcome-actions">
                <Login showInvitation={false} />
                <Link className="welcome-chat" to="/world/preview"><MessageCircle aria-hidden="true" strokeWidth={2.4} size={21} />Try a chat</Link>
              </div>
            </div>
            <div className="welcome-art"><JournalBunny /></div>
          </div>
          <a className="welcome-scroll" href="#how-it-works" aria-label="Explore how Mimo works">
            <ChevronDown strokeWidth={3} aria-hidden="true" />
          </a>
        </section>
        <JournalTour />
        <MeadowVisit />
        <MimoGuide />
        <section className="join-journal" aria-labelledby="join-title">
          <h2 id="join-title">What stayed with you today?</h2>
          <div className="welcome-actions"><Login showInvitation={false} /></div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
