import { ArrowUpRight, Github } from 'lucide-react';
import StickerPile from '../features/landing/StickerPile';
import '../features/landing/landing-footer.css';

function Footer() {
  function backToWelcome(event) {
    const welcome = document.getElementById('welcome');
    if (!welcome) return;
    event.preventDefault();
    welcome.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    const start = welcome.querySelector('.meadow-cta');
    start?.focus({ preventScroll: true });
  }
  return (
    <footer className="mimo-ui landing-site-footer" aria-label="Mimo footer">
      <div className="landing-site-footer-inner">
        <div className="landing-site-footer-top wrap">
          <section id="landing-footer-about" className="landing-site-footer-about" aria-labelledby="landing-footer-about-heading">
            <h2 id="landing-footer-about-heading">A little space for your thoughts.</h2>
            <p>Write down a thought, keep a memory, or talk things through with Mimo. A gentle companion for the everyday moments, however they find you.</p>
            <p>No perfect words needed. Just yours.</p>
          </section>
          <div className="landing-site-footer-meta">
            <a href="https://github.com/abhix4/wishper" target="_blank" rel="noopener noreferrer" aria-label="Mimo on GitHub (opens in a new tab)"><Github size={19} aria-hidden="true" />GitHub<ArrowUpRight size={15} aria-hidden="true" /></a>
            <p>© {new Date().getFullYear()} Mimo</p>
            <a href="#welcome" onClick={backToWelcome}>Back to the meadow<ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="landing-site-footer-signature">
          <div className="landing-site-footer-wordmark" aria-hidden="true">mimo</div>
          <StickerPile />
        </div>
      </div>
    </footer>
  );
}

export default Footer;
