import { useEffect, useLayoutEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, LogOut, RefreshCw, X } from 'lucide-react';
import { genderOptions } from '@wishper/contracts';
import JournalSticker from './JournalSticker';
import PromptArt from './PromptArt';
import MimoWordmark from '../../components/MimoWordmark';
import FriendsBanner from '../../components/FriendsBanner';
import { Button, Choice, TextField } from '../../components/ui/mimo';
import { canContinue, createInitialState, fields, finalStep, isValidAge, onboardingReducer, type Answers } from './state';
import './onboarding.css';

const reasons = [
  {
    value: 'calm', title: 'Find a little calm', icon: 'leaf',
    invitation: 'Let’s start with a quiet moment.',
    prompts: [
      { question: 'When did you feel most at ease today?', starter: 'I felt most at ease when…' },
      { question: 'Where do you go when you need a little quiet?', starter: 'My quiet place is…' },
      { question: 'What sound helps you slow down?', starter: 'I like to listen to…' },
    ],
  },
  {
    value: 'feelings', title: 'Understand my feelings', icon: 'heart',
    invitation: 'Let’s start by naming one feeling.',
    prompts: [
      { question: 'What feeling stayed with you today?', starter: 'I kept feeling…' },
      { question: 'When did your mood change today?', starter: 'I noticed a change when…' },
      { question: 'If your mood were a color, what would it be?', starter: 'My color today is…' },
    ],
  },
  {
    value: 'memories', title: 'Keep small memories', icon: 'sun',
    invitation: 'Let’s revisit one small moment.',
    prompts: [
      { question: 'What small detail from today would you like to remember?', starter: 'One detail I want to remember…' },
      { question: 'What did someone say that stuck with you?', starter: 'I keep thinking about the words…' },
      { question: 'What would you put in a photo of today?', starter: 'In my photo you’d see…' },
    ],
  },
] as const;
const openPrompts = [
  { question: 'What’s one moment from today that stands out to you?', starter: 'Today…' },
  { question: 'What caught your eye today?', starter: 'I noticed…' },
  { question: 'What are you looking forward to?', starter: 'I’m looking forward to…' },
];
const expressions = [
  { value: 'writing', title: 'Writing it down', icon: 'journal' },
  { value: 'conversation', title: 'Talking it through', icon: 'chat' },
  { value: 'visuals', title: 'Pictures or sketches', icon: 'pencil' },
  { value: 'both', title: 'A bit of everything', icon: 'rainbow' },
] as const;
const tones = [
  { value: 'playful', title: 'Playful', description: 'A little humor', icon: 'stars', sample: 'What’s today’s theme song?', welcome: 'Pencils ready?', face: 'playful' },
  { value: 'gentle', title: 'Gentle', description: 'Soft words and room to pause', icon: 'flower', sample: 'Take your time. How are you feeling?', welcome: 'Take your time.', face: 'love' },
  { value: 'thoughtful', title: 'Thoughtful', description: 'Questions to help you reflect', icon: 'moon', sample: 'What part of today stayed with you?', welcome: 'What comes to mind?', face: 'curious' },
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
  const [state, dispatch] = useReducer(onboardingReducer, initialAnswers, createInitialState);
  const [pending, setPending] = useState<Destination | null>(null);
  const [failed, setFailed] = useState<Destination | null>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const [practice, setPractice] = useState<'prompt' | 'draft' | 'review'>('prompt');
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
      title: 'What brings you here?', hint: 'I’ll use this to pick your first journal prompt.',
      speech: name ? `Nice to meet you, ${name}!` : 'Nice to meet you!', face: 'curious', options: reasons,
    },
    expression: {
      title: 'How do you like to reflect?', hint: 'Think of a day you’d like to remember.',
      speech: 'I’m all ears.', face: 'calm', options: expressions,
    },
    tone: {
      title: 'How should I sound?', hint: 'Pick a tone to see an example.',
      speech: tone?.sample ?? 'How was your day?', face: tone?.face ?? 'curious', options: tones,
    },
    welcome: {
      title: name ? `Welcome, ${name}!` : 'Welcome to the meadow!',
      hint: previewDraft ? 'You have a draft for this question.' : reason?.invitation ?? 'Here’s a question for your first entry.',
      speech: tone?.welcome ?? 'I’m glad you’re here.', face: tone?.face ?? 'love', options: null,
    },
    draft: {
      title: journalPrompt, hint: 'Your draft disappears when you leave this preview.',
      speech: name ? `A few words are enough, ${name}.` : 'A few words are enough.', face: 'calm', options: null,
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
      <FriendsBanner mood={face} />
      <header className="intro-header">
        <span className="intro-brand"><MimoWordmark /></span>
        {onSignOut
          ? <button type="button" className="intro-exit" ref={failed === 'signOut' ? retry : null} disabled={!!pending} onClick={signOut}>
            <LogOut size={18} aria-hidden="true" />{pending === 'signOut' ? 'Signing out…' : 'Sign out'}
          </button>
          : <Link className="intro-exit" to="/"><X size={19} strokeWidth={2.5} aria-hidden="true" />Exit preview</Link>}
      </header>
      <button type="button" className="intro-greet" aria-label="Say hello to Mimo" data-greeting={greeting} onClick={() => setGreeting(true)}>
        {greeting && <JournalSticker name="heart" />}
      </button>
    </div>
    <div className="intro-stage">
      {finished && <div className="intro-celebration" aria-hidden="true">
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
          <p className="intro-hint">
            {field === 'tone' && tone ? <>I’ll use a <strong>{tone.value}</strong> tone.</> : current.hint}
          </p>
          {field === 'name' && <ProfileFields answers={answers} answer={answer} />}
          {current.options && <fieldset className="intro-options" data-field={field}>
            <legend className="sr-only">{current.title}</legend>
            {current.options.map(option => <Choice key={option.value} {...option} icon={<JournalSticker name={option.icon} />}
              name={field} checked={answers[field] === option.value} onChange={() => answer(field, option.value)} />)}
          </fieldset>}
          {finished && (writing
            ? <textarea className="intro-draft" aria-label="Practice entry" placeholder={starter} rows={4} autoComplete="off"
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
            <button type="button" disabled={!!pending} onClick={() => writing ? setPractice('review') : move('back')}>
              <ArrowLeft size={19} aria-hidden="true" />{writing ? 'Back' : 'Review answers'}
            </button>
            {!onComplete ? 'Practice only' : <span><Check size={18} strokeWidth={3} aria-hidden="true" />All set</span>}
          </div>
          : <div className="intro-progress">
            {step > 0 && <button type="button" aria-label="Previous question" disabled={!!pending} onClick={() => move('back')}>
              <ArrowLeft size={21} strokeWidth={2.5} aria-hidden="true" />
            </button>}
            <div className="intro-steps" role="progressbar" aria-label="Introduction progress" aria-valuemin={0}
              aria-valuemax={finalStep} aria-valuenow={step + 1}>
              {fields.map((name, index) => <span key={name} data-active={index <= step} />)}
            </div>
            <span>{step + 1} of {finalStep}</span>
          </div>}
      </form>
    </div>
  </main>;
}
