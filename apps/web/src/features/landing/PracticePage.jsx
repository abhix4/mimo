import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PromptArt from '../onboarding/PromptArt';
import { practicePrompts } from '../onboarding/prompts';
import crumb from '../../assets/crumb.svg';
import './practice-page.css';

function PageTurn({ previous = false, onTurn }) {
  const Arrow = previous ? ArrowLeft : ArrowRight;
  return (
    <button type="button" className={previous ? 'prompt-prev' : 'prompt-next'}
      aria-label={previous ? 'Previous prompt' : 'Next prompt'}
      onClick={() => onTurn(previous ? -1 : 1)}>
      <Arrow aria-hidden="true" strokeWidth={2.6} />
    </button>
  );
}

export default function PracticePage() {
  const [index, setIndex] = useState(0);
  const { id, question } = practicePrompts[index];
  function turn(direction) {
    setIndex(current => (current + direction + practicePrompts.length) % practicePrompts.length);
  }

  return (
    <section className="practice-invite" id="practice" aria-label="Try a writing prompt">
      <div className="practice-park" aria-hidden="true">
        <span className="friends-cloud cloud-left" />
        <span className="friends-cloud cloud-right" />
        <div className="practice-bench"><img src={crumb} alt="" /></div>
      </div>
      <article className="practice-journal" aria-labelledby="practice-title">
        <div className="practice-picture">
          <div key={id}><PromptArt reason={id} /></div>
          <span aria-hidden="true">{index + 1} of {practicePrompts.length}</span>
        </div>
        <div className="practice-binding" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
        </div>
        <PageTurn previous onTurn={turn} />
        <PageTurn onTurn={turn} />
        <div className="practice-writing">
          <h2 id="practice-title" aria-live="polite" aria-atomic="true">
            <span className="sr-only">Prompt {index + 1} of {practicePrompts.length}. </span>
            {question}
          </h2>
          <Link to={'/onboarding/preview?prompt=' + id} aria-describedby="practice-limit">Write about this</Link>
          <p id="practice-limit">Try it without signing in. This page won’t be saved.</p>
        </div>
      </article>
    </section>
  );
}
