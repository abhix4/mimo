import { useEffect, useState } from 'react';
import { ChevronsRight } from 'lucide-react';
import { Button } from '../../components/ui/mimo';
interface Props { text: string; animate: boolean; onTypingChange: (typing: boolean) => void }
export default function DialogueText({ text, animate, onTypingChange }: Props) {
  const [cursor, setCursor] = useState(animate ? 0 : text.length);
  const [revealed, setRevealed] = useState(false);
  const typing = animate && !revealed && cursor < text.length;
  useEffect(() => {
    if (!animate || revealed) { setCursor(text.length); return; }
    let position = 0;
    setCursor(0);
    const timer = window.setInterval(() => {
      position = Math.min(position + 2, text.length);
      setCursor(position);
      if (position === text.length) window.clearInterval(timer);
    }, 24);
    return () => window.clearInterval(timer);
  }, [text, animate, revealed]);
  useEffect(() => { onTypingChange(typing); return () => onTypingChange(false); }, [typing, onTypingChange]);
  return <div className="world-typewriter">
    <p className="world-typewriter-visual" aria-hidden="true">{typing ? text.slice(0, cursor) : text}{typing && <span className="world-typewriter-caret" />}</p>
    <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{typing ? 'Mimo is speaking. You can reveal this passage immediately.' : text}</span>
    {typing && <Button variant="ghost" size="small" className="world-reveal" aria-label="Reveal this passage" onClick={() => setRevealed(true)}>Reveal <ChevronsRight size={15} /></Button>}
  </div>;
}
