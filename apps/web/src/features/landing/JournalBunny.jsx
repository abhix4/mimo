import { useEffect, useState } from 'react';
import BunnyFace from '../../components/BunnyFace';
import './journal-bunny.css';

export default function JournalBunny() {
  const [greeting, setGreeting] = useState(false);
  useEffect(() => {
    if (!greeting) return;
    const timer = setTimeout(() => setGreeting(false), 1800);
    return () => clearTimeout(timer);
  }, [greeting]);
  return (
    <button type="button" onClick={() => setGreeting(true)} className="journal-bunny"
      aria-label="Say hello to Mimo and Pip" data-greeting={greeting}>
      <span className="sr-only" role="status">{greeting && 'Mimo and Pip send you a little love!'}</span>
      <span className="journal-icon">
        <BunnyFace mood={greeting ? 'love' : 'happy'} />
        <svg viewBox="0 0 120 40" aria-hidden="true">
          <path fill="#139aff" d="M0 2q27-4 60 6 24-9 60-7v40H0Z"/>
          <path fill="#0679e1" d="M60 8q24-9 60-7v40H60Z"/>
          <path stroke="#065fc2" strokeWidth="7" d="M60 8v32"/>
          <path fill="none" stroke="#86d3ff" strokeLinecap="round" strokeWidth="3.5" d="M17 7q16 0 31 5m23 0q16-5 27-5"/>
          <g fill="#ffb07f">
            <ellipse cx="9" cy="16" rx="14" ry="10" transform="rotate(32 9 16)"/>
            <ellipse cx="111" cy="16" rx="14" ry="10" transform="rotate(-32 111 16)"/>
          </g>
        </svg>
      </span>
    </button>
  );
}
