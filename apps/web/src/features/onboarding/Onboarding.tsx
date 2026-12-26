import { useEffect, useLayoutEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Check } from 'lucide-react';
import { genderOptions } from '@wishper/contracts';
import AssetIcon from '../../components/AssetIcon';
import { Button, Choice, Dialog, Navigation, TextField } from '../../components/ui/mimo';
import { MimoMascot, type MimoHandle } from '../mascot/MimoMascot';
import { canContinue, createInitialState, fields, finalStep, isValidAge, onboardingReducer, type Answers } from './state';
import './onboarding.css';

const reasons = [
  { value: 'calm', title: 'Find a little calm', icon: 'leaf', prompt: 'When did you feel most at ease today?' },
  { value: 'feelings', title: 'Understand my feelings', icon: 'heart', prompt: 'What feeling stayed with you today?' },
  { value: 'memories', title: 'Keep small memories', icon: 'sun', prompt: 'What small detail from today would you like to remember?' },
] as const;
const expressions = [
  { value: 'writing', title: 'Writing it down', icon: 'profileBook' },
  { value: 'conversation', title: 'Talking it through', icon: 'conversation' },
  { value: 'visuals', title: 'Pictures or sketches', icon: 'drawing' },
  { value: 'both', title: 'A bit of everything', icon: 'sprout' },
] as const;
const tones = [
  { value: 'playful', title: 'Playful', description: 'A little humor', icon: 'glitter', sample: 'What’s today’s theme song?', face: 'happy' },
  { value: 'gentle', title: 'Gentle', description: 'Soft words and room to pause', icon: 'flower', sample: 'Take your time. How are you feeling?', face: 'love' },
  { value: 'thoughtful', title: 'Thoughtful', description: 'Questions to help you reflect', icon: 'moon', sample: 'What part of today stayed with you?', face: 'thinking' },
] as const;

interface OnboardingProps {
  initialAnswers?: Partial<Answers>;
  onComplete?: (answers: Answers, journalPrompt?: string) => Promise<void>;
  onSignOut?: () => Promise<void>;
}

function ProfileFields({ answers, answer }: {
  answers: Answers;
  answer: (field: keyof Answers, value: string) => void;
}) {
  const invalidAge = !isValidAge(answers.age);
  const needsDescription = answers.gender === 'Self-describe' && !answers.genderDescription.trim();
  const [expanded, setExpanded] = useState(!!answers.age || !!answers.gender);
  return <div className="intro-profile">
    <TextField label="Your name or nickname" name="preferred-name" autoComplete="given-name" placeholder="Your name"
      maxLength={40} value={answers.name} onChange={event => answer('name', event.target.value)} />
    <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>Age and gender (optional)<ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="intro-details">
        <TextField label="Age" name="age" type="number" inputMode="numeric" min={1} max={120} step={1}
          value={answers.age} onChange={event => answer('age', event.target.value)} aria-invalid={invalidAge} />
        <div className="mimo-field">
          <label htmlFor="intro-gender">Gender</label>
          <select id="intro-gender" value={answers.gender} onChange={event => answer('gender', event.target.value)}>
            <option value="">Choose</option>
            {genderOptions.map(value => <option key={value}>{value}</option>)}
          </select>
        </div>
      </div>
      {answers.gender === 'Self-describe' && <TextField label="How do you describe your gender?" maxLength={80}
        value={answers.genderDescription} onChange={event => answer('genderDescription', event.target.value)} />}
    </details>
    {invalidAge && <p className="mimo-field-error" role="alert">Enter a whole number between 1 and 120, or leave age blank.</p>}
    {needsDescription && <p className="mimo-field-hint">Describe your gender or choose another option.</p>}
  </div>;
}

export default function Onboarding({ initialAnswers = {}, onComplete, onSignOut }: OnboardingProps) {
  const [state, dispatch] = useReducer(onboardingReducer, initialAnswers, createInitialState);
  const [destination, setDestination] = useState<'journal' | 'meadow' | null>(null);
  const saving = destination !== null;
  const [error, setError] = useState('');
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const mascot = useRef<MimoHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLElement>(null);
  const { step, answers } = state;
  const field = fields[step];
  const finished = step === finalStep;
  const name = answers.name.trim();
  const reason = reasons.find(option => option.value === answers.reason);
  const tone = tones.find(option => option.value === answers.tone);
  const journalPrompt = reason?.prompt ?? 'What’s one moment from today that stands out to you?';
  const questions = {
    name: {
      title: 'What should I call you?', hint: 'You can skip any question.',
      speech: 'Hi, I’m Mimo!', face: 'wave', options: null,
    },
    reason: {
      title: 'What brings you here?', hint: 'Pick what matters most today.',
      speech: name ? `Nice to meet you, ${name}!` : 'Nice to meet you!', face: 'curious', options: reasons,
    },
    expression: {
      title: 'How do you like to reflect?', hint: 'What feels most natural to you?',
      speech: 'I’m all ears.', face: 'listening', options: expressions,
    },
    tone: {
      title: 'How should I talk with you?', hint: 'Pick a tone to see a sample reply.',
      speech: tone?.sample ?? 'Let’s try a few ways to chat.', face: tone?.face ?? 'curious', options: tones,
    },
    welcome: {
      title: name ? `Welcome, ${name}!` : 'Welcome to the meadow!',
      hint: 'Your journal is ready. Here’s a question for your first entry.',
      speech: 'I’m glad you’re here.', face: 'celebrating', options: null,
    },
  } as const;
  const current = questions[finished ? 'welcome' : field];

  useEffect(() => {
    // Let the gesture finish, then settle back into Mimo’s idle routine.
    mascot.current?.play(current.face);
  }, [current.face]);

  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function answer(field: keyof Answers, value: string) {
    dispatch({ type: 'answer', field, value });
  }

  function move(type: 'back' | 'skip') {
    setError('');
    dispatch({ type });
  }

  async function finish(prompt?: string) {
    if (!finished || saving) return;
    setError('');
    if (!onComplete) { setWelcomeOpen(true); return; }
    setDestination(prompt ? 'journal' : 'meadow');
    try { await onComplete(answers, prompt); }
    catch {
      setError('We couldn’t save your answers. Try again.');
      setDestination(null);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canContinue(state)) return;
    if (finished) return finish(journalPrompt);
    setError('');
    dispatch({ type: 'next' });
  }

  return <main className="mimo-ui mimo-onboarding" ref={scroll}>
    <header className="world-header">
      <Navigation>
        {onSignOut && <button type="button" className="world-back" disabled={saving} onClick={async () => {
          setError('');
          try { await onSignOut(); }
          catch { setError('We couldn’t sign you out. Try again.'); }
        }}><AssetIcon name="signOut" size={23} />Sign out</button>}
      </Navigation>
    </header>
    <div className="intro-stage">
      <aside className="intro-companion" aria-label="Your companion Mimo">
        <div role="status" aria-atomic="true">
          <p key={current.speech} className="intro-speech">{current.speech}</p>
        </div>
        <button type="button" aria-label="Say hello to Mimo" onClick={() => mascot.current?.tap()}>
          <MimoMascot ref={mascot} />
        </button>
      </aside>
      <form className="intro-page mimo-taped-paper" onSubmit={handleSubmit} aria-labelledby="mimo-question-title" aria-busy={saving}>
        {finished
          ? <div className="intro-complete">
            <Button variant="ghost" size="small" disabled={saving} onClick={() => move('back')}>
              <ArrowLeft size={18} aria-hidden="true" />Review answers
            </Button>
            <span><Check size={18} strokeWidth={3} aria-hidden="true" />All set</span>
          </div>
          : <div className="intro-progress">
            {step > 0 && <Button variant="ghost" size="icon" aria-label="Previous question" onClick={() => move('back')}>
              <ArrowLeft size={21} aria-hidden="true" />
            </Button>}
            <div className="intro-steps" role="progressbar" aria-label="Introduction progress" aria-valuemin={0}
              aria-valuemax={finalStep} aria-valuenow={step + 1}>
              {fields.map((name, index) => <span key={name} data-active={index <= step} />)}
            </div>
            <span>{step + 1} of {finalStep}</span>
          </div>}
        <section key={step} className="intro-question" data-direction={state.direction}>
          <h1 id="mimo-question-title" tabIndex={-1} ref={heading}>{current.title}</h1>
          <p className="intro-hint">{current.hint}</p>
          {field === 'name' && <ProfileFields answers={answers} answer={answer} />}
          {current.options && <fieldset className="mimo-answer-options">
            <legend className="sr-only">{current.title}</legend>
            {current.options.map(option => <Choice key={option.value} {...option} icon={<AssetIcon name={option.icon} size={38} />}
              name={field} checked={answers[field] === option.value} onChange={() => answer(field, option.value)} />)}
          </fieldset>}
          {finished && <div className="intro-prompt">
            <AssetIcon name="writing" size={44} />
            <p>{journalPrompt}</p>
          </div>}
        </section>
        {error && <p role="alert" className="mimo-field-error">{error}</p>}
        <footer className="intro-actions" data-finished={finished}>
          {finished
            ? <Button variant="ghost" disabled={saving} onClick={() => finish()}>
              {destination === 'meadow' ? 'Saving…' : 'Enter the meadow'}
            </Button>
            : <Button variant="ghost" onClick={() => move('skip')}>Skip for now</Button>}
          <Button type="submit" disabled={saving || !canContinue(state)}>
            {destination === 'journal' ? 'Saving…' : finished ? 'Write about this' : 'Continue'}<ArrowRight size={18} aria-hidden="true" />
          </Button>
        </footer>
      </form>
    </div>
    <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen} title={questions.welcome.title} description="Your introduction is complete.">
      <Button onClick={() => setWelcomeOpen(false)}>Done</Button>
    </Dialog>
  </main>;
}
