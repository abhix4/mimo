import { useLayoutEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import AssetIcon from '../../components/AssetIcon';
import { Button, Choice, Dialog, Navigation, TextField } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import type { Expression } from '../mascot/engine/controller';
import CompanionBackdrop from './CompanionBackdrop';
import SpeechBubbleBackdrop from './SpeechBubbleBackdrop';
import { canContinue, createInitialState, fields, finalStep, isValidAge, onboardingReducer, type Answers } from './state';
import './onboarding.css';

const reasons = [
  { value: 'calm', title: 'Find a little calm', description: 'Make time to slow down.', icon: <AssetIcon name="leaf" size={40} />, tone: 'sage' },
  { value: 'feelings', title: 'Understand my feelings', description: 'Put words to what I’m feeling.', icon: <AssetIcon name="heart" size={40} />, tone: 'pink' },
  { value: 'memories', title: 'Keep small memories', description: 'Save the things I want to remember.', icon: <AssetIcon name="sun" size={40} />, tone: 'yellow' },
];
const expressions = [
  { value: 'writing', title: 'Writing it down', description: 'I like to reflect in words.', icon: <AssetIcon name="profileBook" size={40} />, tone: 'sky' },
  { value: 'conversation', title: 'Talking it out', description: 'I enjoy a friendly chat.', icon: <AssetIcon name="conversation" size={40} />, tone: 'lavender' },
  { value: 'visuals', title: 'Using visuals', description: 'I like photos, drawings, and other creative ways.', icon: <AssetIcon name="drawing" size={40} />, tone: 'lavender' },
  { value: 'both', title: 'A bit of everything', description: 'I’m flexible and like variety.', icon: <AssetIcon name="sprout" size={40} />, tone: 'sage' },
];
const tones = [
  { value: 'playful', title: 'Playful', description: 'A light touch and a little silliness.', icon: <AssetIcon name="glitter" size={40} />, tone: 'pink' },
  { value: 'gentle', title: 'Gentle', description: 'Soft words and room to breathe.', icon: <AssetIcon name="flower" size={40} />, tone: 'sage' },
  { value: 'thoughtful', title: 'Thoughtful', description: 'Curious questions and time to reflect.', icon: <AssetIcon name="moon" size={40} />, tone: 'lavender' },
];
const genders = [
  { value: 'Man', title: 'Male' },
  { value: 'Woman', title: 'Female' },
  { value: 'Prefer not to say', title: 'Prefer not to say' },
].map(option => ({ ...option, icon: null, tone: 'sage' }));
const steps: { title: string; description?: string; greeting: string; expression: Expression }[] = [
  { title: 'What should I call you?', greeting: 'Hi, I’m Mimo!', expression: 'wave' },
  { title: 'How old are you?', description: 'Share your age if you’d like.', greeting: 'We can take this at your pace.', expression: 'curious' },
  { title: 'How do you describe your gender?', description: 'Choose an option or skip this step.', greeting: 'Make yourself at home.', expression: 'listening' },
  { title: 'What brings you here?', description: 'Pick what you’d most like from this space.', greeting: 'I’m all ears.', expression: 'thinking' },
  { title: 'How do you like to express your thoughts?', description: 'Pick what feels most like you.', greeting: 'I’d love to learn more about you!', expression: 'excited' },
  { title: 'How should I talk with you?', description: 'Choose the tone that feels most comfortable.', greeting: 'Let’s find our rhythm.', expression: 'love' },
  { title: '', greeting: 'I’m glad you’re here.', expression: 'celebrating' },
];
const questionMotion = {
  enter: { opacity: 0 },
  shown: { opacity: 1 },
  leave: { opacity: 0 },
};

interface OnboardingProps {
  initialAnswers?: Partial<Answers>;
  onComplete?: (answers: Answers) => Promise<void>;
  onSignOut?: () => Promise<void>;
}

export default function Onboarding({ initialAnswers = {}, onComplete, onSignOut }: OnboardingProps) {
  const [state, dispatch] = useReducer(onboardingReducer, initialAnswers, createInitialState);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { step, answers } = state;
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
    if (stage.current) stage.current.scrollTop = 0;
  }, [step]);
  const current = steps[step];
  const field = fields[step];
  const finished = step === finalStep;
  const options = field === 'gender' ? genders : field === 'reason' ? reasons : field === 'expression' ? expressions : field === 'tone' ? tones : null;
  const displayName = answers.name || 'friend';
  const title = finished ? `Welcome in, ${displayName}.` : current.title;
  const preferences = [
    reasons.find(option => option.value === answers.reason)?.title,
    expressions.find(option => option.value === answers.expression)?.title,
    tones.find(option => option.value === answers.tone)?.title,
  ].filter(Boolean);

  function move(type: 'back' | 'skip') {
    setError('');
    dispatch({ type });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving || !canContinue(state)) return;
    setError('');
    if (!finished) { dispatch({ type: 'next' }); return; }
    if (!onComplete) { setWelcomeOpen(true); return; }
    setSaving(true);
    try { await onComplete(answers); }
    catch {
      setError('We couldn’t save your answers. Try again.');
      setSaving(false);
    }
  }

  return <main className={`mimo-ui mimo-onboarding${finished ? ' mimo-onboarding--welcome' : ''}`}>
    <div className="mimo-onboarding-container mimo-page-container">
      <Navigation>
        {onSignOut && <Button variant="ghost" size="small" disabled={saving} onClick={async () => {
          setError('');
          try { await onSignOut(); }
          catch { setError('We couldn’t sign you out. Try again.'); }
        }}><AssetIcon name="signOut" size={24} />Sign out</Button>}
      </Navigation>
      <form className="mimo-onboarding-form" onSubmit={handleSubmit}>
        <header className="mimo-journey-header">
          <Button variant="secondary" size="icon" aria-label="Previous question" disabled={step === 0 || saving} onClick={() => move('back')}><AssetIcon name="back" size={24} /></Button>
          <div className="mimo-journey-progress">
            <div className="mimo-progress-caption">{finished ? 'Ready when you are' : 'Getting to know you'}</div>
            <div className="mimo-progress-steps" role="progressbar" aria-label="Introduction progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step + 1}>
              {steps.map((item, index) => <span key={item.title || 'welcome'} data-state={finished || index < step ? 'complete' : index === step ? 'current' : 'upcoming'} aria-hidden="true" />)}
            </div>
          </div>
          <span className="mimo-progress-number" aria-hidden="true">{step + 1} / {steps.length}</span>
        </header>
        <div ref={scroll} className="mimo-onboarding-scroll">
          <div className="mimo-onboarding-stage">
            <aside className="mimo-companion" aria-label="Your companion Mimo">
              <div className="mimo-companion-art" aria-hidden="true">
                <CompanionBackdrop />
                <MimoMascot expression={current.expression} />
                <span className="mimo-companion-glitter"><AssetIcon name="glitter" size={44} /></span>
                <span className="mimo-companion-heart"><AssetIcon name="heart" size={30} /></span>
              </div>
            </aside>
            <div ref={stage} className="mimo-dialogue-region">
              <AnimatePresence mode="wait" initial={false}>
                <motion.section key={step} className="mimo-question"
                  variants={questionMotion} initial={reducedMotion ? false : 'enter'} animate="shown" exit={reducedMotion ? undefined : 'leave'}
                  transition={{ duration: reducedMotion ? 0 : .12, ease: 'easeOut' }}
                  onAnimationStart={phase => {
                    if (phase === 'shown') {
                      if (scroll.current) scroll.current.scrollTop = 0;
                      if (stage.current) stage.current.scrollTop = 0;
                    }
                  }}
                  onAnimationComplete={phase => {
                    if (phase !== 'shown') return;
                    heading.current?.focus({ preventScroll: true });
                  }} aria-labelledby="mimo-question-title">
                  <div className="mimo-companion-speech">
                    <SpeechBubbleBackdrop />
                    <p className="mimo-companion-greeting">{current.greeting}</p>
                    <h1 id="mimo-question-title" tabIndex={-1} ref={heading}>{title}</h1>
                    {current.description && <p className="mimo-question-description">{current.description}</p>}
                    {finished && <p className="mimo-question-description">Your meadow is ready. Open your journal or start a conversation whenever you like.</p>}
                  </div>
                  {field === 'name' && <div className="mimo-name-answer"><TextField label="Your name or nickname" name="preferred-name" autoComplete="given-name" placeholder="What should Mimo call you?" maxLength={40} value={answers.name} onChange={event => dispatch({ type: 'answer', field: 'name', value: event.target.value })} /></div>}
                  {field === 'age' && <div className="mimo-name-answer"><TextField label="Age (optional)" name="age" type="number" inputMode="numeric" min={1} max={120} step={1} placeholder="Your age" value={answers.age} onChange={event => dispatch({ type: 'answer', field: 'age', value: event.target.value })} error={!isValidAge(answers.age) ? 'Enter a whole number between 1 and 120, or leave it blank.' : undefined} /></div>}
                  {options && <fieldset className={`mimo-answer-options${field === 'gender' ? ' mimo-answer-options--compact' : ''}`}>
                    <legend className="sr-only">{title}</legend>
                    {options.map(option => <Choice key={option.value} {...option} name={field} checked={answers[field] === option.value} onChange={() => dispatch({ type: 'answer', field, value: option.value })} />)}
                  </fieldset>}
                  {finished && preferences.length > 0 && <ul className="mimo-welcome-preferences" aria-label="Your preferences">{preferences.map(preference => <li key={preference}>{preference}</li>)}</ul>}
                </motion.section>
              </AnimatePresence>
              {error && <p role="alert" className="mimo-onboarding-error">{error}</p>}
            </div>
          </div>
        </div>
        <footer className="mimo-onboarding-footer" aria-busy={saving}>
          {!finished && <p className="mimo-footer-hint"><AssetIcon name="sprout" size={21} /> You can skip any question.</p>}
          <div className="mimo-footer-actions">
            {finished ? <Button variant="ghost" disabled={saving} onClick={() => move('back')}>Review answers</Button>
              : <Button variant="ghost" disabled={saving} onClick={() => move('skip')}>Skip for now</Button>}
            <Button type="submit" disabled={saving || !canContinue(state)}>{saving ? 'Saving…' : finished ? 'Enter the meadow' : 'Continue'}<ArrowRight size={18} aria-hidden="true" /></Button>
          </div>
        </footer>
      </form>
    </div>
    <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen} title={`Welcome to the meadow, ${displayName}.`} description="Your introduction is complete.">
      <Button onClick={() => setWelcomeOpen(false)}>Done</Button>
    </Dialog>
  </main>;
}
