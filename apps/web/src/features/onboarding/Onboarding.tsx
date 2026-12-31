import { useEffect, useLayoutEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, LogOut, RefreshCw, X } from 'lucide-react';
import { genderOptions } from '@wishper/contracts';
import JournalSticker from './JournalSticker';
import IntroScenes from './IntroScenes';
import PromptArt from './PromptArt';
import MimoWordmark from '../../components/MimoWordmark';
import FriendsBanner from '../../components/FriendsBanner';
import { Button, Choice, TextField } from '../../components/ui/mimo';
import { canContinue, createInitialState, fields, finalStep, isValidAge, onboardingReducer, type Answers } from './state';
import { openPrompts, practicePrompts, reasons } from './prompts';
import './onboarding.css';
import './scenes.css';

const expressions = [
  { value: 'writing', title: 'Write it down', icon: 'journal' },
  { value: 'conversation', title: 'Talk it out', icon: 'chat' },
  { value: 'visuals', title: 'Draw a picture', icon: 'pencil' },
  { value: 'both', title: 'Mix them up', icon: 'rainbow' },
] as const;
const tones = [
  { value: 'playful', title: 'Playful', description: 'A little humor', icon: 'stars', sample: 'What’s today’s theme song?', welcome: 'Pencils ready?', face: 'playful' },
  { value: 'gentle', title: 'Gentle', description: 'A slower pace', icon: 'flower', sample: 'Take your time. How are you feeling?', welcome: 'Take your time.', face: 'love' },
  { value: 'thoughtful', title: 'Thoughtful', description: 'A closer look at why', icon: 'moon', sample: 'What part of today stayed with you?', welcome: 'What comes to mind?', face: 'curious' },
] as const;

type Destination = 'journal' | 'meadow' | 'signOut';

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
    <div className="intro-name">
      <TextField label="Your name or nickname" name="preferred-name" autoComplete="given-name" placeholder="Your name or nickname"
        maxLength={40} value={answers.name} onChange={event => answer('name', event.target.value)} />
      <JournalSticker name="pencil" size={28} />
    </div>
    <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>Age and gender (optional)<ChevronDown size={18} strokeWidth={2.5} aria-hidden="true" /></summary>
      <div className="intro-details">
        <TextField label="Age" name="age" type="number" inputMode="numeric" min={1} max={120} step={1}
          value={answers.age} onChange={event => answer('age', event.target.value)} aria-invalid={invalidAge}
          aria-describedby={invalidAge ? 'intro-age-error' : undefined} />
        <div className="mimo-field">
          <label htmlFor="intro-gender">Gender</label>
          <select id="intro-gender" value={answers.gender} onChange={event => answer('gender', event.target.value)}>
            <option value="">Choose</option>
            {genderOptions.map(value => <option key={value}>{value}</option>)}
          </select>
        </div>
      </div>
      {answers.gender === 'Self-describe' && <TextField label="How do you describe your gender?" maxLength={80}
        aria-describedby={needsDescription ? 'intro-gender-hint' : undefined}
        value={answers.genderDescription} onChange={event => answer('genderDescription', event.target.value)} />}
    </details>
    {invalidAge && <p id="intro-age-error" className="mimo-field-error" role="alert">Enter a whole number between 1 and 120, or leave age blank.</p>}
    {needsDescription && <p id="intro-gender-hint" className="mimo-field-hint">Describe your gender or choose another option.</p>}
  </div>;
}

export default function Onboarding({ initialAnswers = {}, onComplete, onSignOut }: OnboardingProps) {
  const [params] = useSearchParams();
  // Only the public preview accepts a known journal topic. Never read answers or text from the URL.
  const selected = !onComplete && practicePrompts.find(prompt => prompt.id === params.get('prompt'));
  const [state, dispatch] = useReducer(onboardingReducer, initialAnswers, answers => selected
    ? { ...createInitialState({ reason: selected.id }), step: finalStep }
    : createInitialState(answers));
  const [pending, setPending] = useState<Destination | null>(null);
  const [failed, setFailed] = useState<Destination | null>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const [practice, setPractice] = useState<'prompt' | 'draft' | 'review'>(selected ? 'draft' : 'prompt');
  const [fromPrompt, setFromPrompt] = useState(Boolean(selected));
  const writing = practice === 'draft';
  // A practice draft follows its question when you switch prompts or review answers.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [promptIndexes, setPromptIndexes] = useState<Record<string, number>>({});
  const navigate = useNavigate();
  const [greeting, setGreeting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLElement>(null);
  const { step, answers } = state;
  const field = fields[step];
  const finished = step === finalStep;
  const name = answers.name.trim();
  const reason = reasons.find(option => option.value === answers.reason);
  const expression = expressions.find(option => option.value === answers.expression);
  const tone = tones.find(option => option.value === answers.tone);
  const topic = reason?.value ?? 'open';
  const prompts = reason?.prompts ?? openPrompts;
  const { question: journalPrompt, starter } = prompts[promptIndexes[topic] ?? 0];
  const previewDraft = drafts[journalPrompt] ?? '';
  const questions = {
    name: {
      title: 'What should I call you?',
      hint: onComplete ? 'You can skip any question.' : 'This preview won’t save your answers.',
      speech: 'Hi, I’m Mimo!', face: 'happy', options: null,
    },
    reason: {
      title: 'Why start a journal?', hint: 'I’ll pick your first question to match.',
      speech: name ? `Nice to meet you, ${name}!` : 'Nice to meet you!', face: 'curious', options: reasons,
    },
    expression: {
      title: 'How do you tell a story?', hint: '',
      speech: reason?.example ?? 'I’d draw mine!', face: 'happy', options: expressions,
    },
    tone: {
      title: 'How should I talk to you?', hint: 'Try a tone to see what I’d say.',
      speech: tone?.sample ?? 'How was your day?', face: tone?.face ?? 'curious', options: tones,
    },
    welcome: {
      title: practice === 'review' ? 'Your practice page' : name ? `Welcome, ${name}!` : 'Welcome to the meadow!',
      hint: previewDraft ? 'Your draft stays here until you leave.' : '',
      speech: practice === 'review' ? 'Same page or a new one?' : tone?.welcome ?? 'Ready for page one?',
      face: tone?.face ?? 'love', options: null,
    },
    draft: {
      title: journalPrompt, hint: 'This practice entry clears when you leave.',
      speech: name ? `One line is plenty, ${name}.` : 'One line is plenty.', face: 'calm', options: null,
    },
  } as const;
  const current = questions[writing ? 'draft' : finished ? 'welcome' : field];
  const direction = practice === 'review' ? -1 : state.direction;
  const reaction = current.face === 'love' ? 'playful' : 'love';
  const face = pending ? 'calm' : greeting ? reaction : current.face;

  useEffect(() => {
    if (!greeting) return;
    const timeout = window.setTimeout(() => setGreeting(false), 1200);
    return () => window.clearTimeout(timeout);
  }, [greeting]);

  useLayoutEffect(() => {
    setGreeting(false);
    if (scroll.current) scroll.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [step, writing]);

  useLayoutEffect(() => {
    if (failed) retry.current?.focus();
  }, [failed]);

  function answer(field: keyof Answers, value: string) {
    dispatch({ type: 'answer', field, value });
    if (field === 'reason' || field === 'expression') setGreeting(true);
  }

  function move(type: 'back' | 'skip') {
    setPractice('prompt');
    setFailed(null);
    dispatch({ type });
  }

  function review() {
    if (writing) return setPractice('review');
    if (!fromPrompt) return move('back');
    // Visitors who picked a prompt on the landing page haven't answered the setup questions yet.
    setFromPrompt(false);
    setPractice('prompt');
    dispatch({ type: 'reset' });
    dispatch({ type: 'answer', field: 'reason', value: answers.reason });
  }

  function nextPrompt() {
    setPromptIndexes(previous => ({ ...previous, [topic]: ((previous[topic] ?? 0) + 1) % prompts.length }));
  }

  async function signOut() {
    if (!onSignOut || pending) return;
    setFailed(null);
    setPending('signOut');
    try { await onSignOut(); }
    catch {
      setFailed('signOut');
      setPending(null);
    }
  }

  async function finish(prompt?: string) {
    if (!finished || pending) return;
    setFailed(null);
    if (!onComplete) {
      // Keep practice text in this component only, including when reviewing answers.
      if (prompt) setPractice('draft');
      else navigate('/world/preview');
      return;
    }
    const destination = prompt ? 'journal' : 'meadow';
    setPending(destination);
    try { await onComplete(answers, prompt); }
    catch {
      setFailed(destination);
      setPending(null);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending || !canContinue(state)) return;
    if (finished) return finish(journalPrompt);
    setFailed(null);
    dispatch({ type: 'next' });
  }

  return <main className="mimo-ui mimo-onboarding" ref={scroll}
    data-step={writing ? 'draft' : finished ? 'welcome' : field}
    data-tone={field === 'tone' || finished ? tone?.value : undefined} data-reason={reason?.value}>
    <div className="intro-banner">
      {finished && !writing ? <FriendsBanner mood={face} /> :
        <IntroScenes step={writing ? 'draft' : field} name={name} mood={face} goal={reason?.icon}
          tool={expression?.icon} voice={tone?.icon} hasDraft={!!previewDraft} />}
      <header className="intro-header">
        <span className="intro-brand"><MimoWordmark /></span>
        {onSignOut
          ? <button type="button" className="intro-exit" ref={failed === 'signOut' ? retry : null} disabled={!!pending} onClick={signOut}>
            <LogOut size={18} aria-hidden="true" />{pending === 'signOut' ? 'Signing out…' : 'Sign out'}
          </button>
          : <Link className="intro-exit" to="/" state={selected ? { mimoPrompt: selected.id } : null}>
            <X size={19} strokeWidth={2.5} aria-hidden="true" />Exit preview
          </Link>}
      </header>
      <button type="button" className="intro-greet" aria-label="Say hello to Mimo" data-greeting={greeting} onClick={() => setGreeting(true)}>
        {greeting && <JournalSticker name="heart" />}
      </button>
    </div>
    <div className="intro-stage">
      {finished && !writing && <div className="intro-celebration" aria-hidden="true">
        <JournalSticker name="stars" />
        <JournalSticker name="stars" />
      </div>}
      <aside className="intro-companion" aria-label="Your AI companion Mimo">
        <div role="status" aria-atomic="true">
          <p key={current.speech} className="intro-speech" data-long={current.speech.length > 36}>{current.speech}</p>
        </div>
      </aside>
      <form className="intro-page" onSubmit={handleSubmit} aria-labelledby="mimo-question-title" aria-busy={!!pending}>
        <section key={writing ? 'draft' : step} className="intro-question" data-direction={direction}>
          <h1 id="mimo-question-title" tabIndex={-1} ref={heading}>{current.title}</h1>
          {current.hint && <p className="intro-hint" id="intro-hint">{current.hint}</p>}
          {field === 'name' && <ProfileFields answers={answers} answer={answer} />}
          {current.options && <fieldset className="intro-options" data-field={field}>
            <legend className="sr-only">{current.title}</legend>
            {current.options.map(option => <Choice key={option.value} {...option} icon={'prompts' in option
                ? <PromptArt reason={option.value} /> : <JournalSticker name={option.icon} />}
              name={field} checked={answers[field] === option.value} onChange={() => answer(field, option.value)} />)}
          </fieldset>}
          {finished && (writing
            ? <textarea className="intro-draft" aria-label="Practice entry" aria-describedby="intro-hint" placeholder={starter} rows={4} autoComplete="off"
              value={previewDraft} onChange={event => setDrafts({ ...drafts, [journalPrompt]: event.target.value })} />
            : <div className="intro-prompt">
              <PromptArt reason={reason?.value} />
              <div>
                <p role="status" aria-atomic="true"><span key={journalPrompt}>{journalPrompt}</span></p>
                <button className="intro-another" type="button" disabled={!!pending} onClick={nextPrompt}>
                  <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />Another question
                </button>
              </div>
            </div>)}
        </section>
        {failed && <p role="alert" className="mimo-field-error">
          {failed === 'signOut' ? 'We couldn’t sign you out. Try again.' : 'We couldn’t save your answers. Try again.'}
        </p>}
        <footer className="intro-actions" data-finished={finished}>
          {writing
            ? <Button onClick={() => setPractice('review')}>Done</Button>
            : <>
              {finished
                ? <Button variant="ghost" ref={failed === 'meadow' ? retry : null} disabled={!!pending} onClick={() => finish()}>
                  {pending === 'meadow' ? 'Saving…' : 'Enter the meadow'}
                </Button>
                : <Button variant="ghost" disabled={!!pending} onClick={() => move('skip')}>Skip for now</Button>}
              <Button type="submit" ref={failed === 'journal' ? retry : null} disabled={!!pending || !canContinue(state)}>
                {pending === 'journal' ? 'Saving…' : finished ? 'Write about this' : 'Continue'}<ArrowRight size={20} strokeWidth={2.5} aria-hidden="true" />
              </Button>
            </>}
        </footer>
        {finished
          ? <div className="intro-complete">
            <button type="button" disabled={!!pending} onClick={review}>
              <ArrowLeft size={19} aria-hidden="true" />{writing ? 'Back' : fromPrompt ? 'Meet Mimo' : 'Review answers'}
            </button>
          </div>
          : <div className="intro-progress">
            {step > 0 && <button type="button" aria-label="Previous question" disabled={!!pending} onClick={() => move('back')}>
              <ArrowLeft size={21} strokeWidth={2.5} aria-hidden="true" />
            </button>}
            <div className="intro-steps" role="progressbar" aria-label="Introduction progress" aria-valuemin={0}
              aria-valuemax={finalStep} aria-valuenow={step + 1}>
              {fields.map((name, index) => <span key={name} data-active={index <= step}>
                {index === step && <JournalSticker name="pencil" size={28} />}
              </span>)}
            </div>
            <span>{step + 1} of {finalStep}</span>
          </div>}
      </form>
    </div>
  </main>;
}
