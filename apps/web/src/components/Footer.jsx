import { ArrowUp, Github } from 'lucide-react';
import StickerPile from '../features/landing/StickerPile';
import MimoWordmark from './MimoWordmark';
import '../features/landing/landing-footer.css';

export default function Footer() {
  return (
    <footer className="landing-site-footer" aria-label="Mimo footer">
      <div className="landing-site-footer-signature">
        <StickerPile />
      </div>
      <div className="landing-site-footer-meta">
        <a className="footer-brand" href="#welcome" aria-label="Mimo home"><MimoWordmark /></a>
        <p>© {new Date().getFullYear()} Mimo</p>
        <a href="https://github.com/abhix4/mimo" target="_blank" rel="noopener noreferrer" aria-label="Mimo on GitHub (opens in a new tab)">
          <Github size={19} aria-hidden="true" />GitHub
        </a>
        <a href="#welcome">Back to top<ArrowUp size={18} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
