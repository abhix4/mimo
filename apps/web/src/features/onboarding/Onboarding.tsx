import AssetIcon from '../../components/AssetIcon';
import { useReducer, useRef, useState, type FormEvent } from 'react';
import { genderOptions } from '@wishper/contracts';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CircleHelp, Flower2, Heart, Leaf, MessageCircle, Moon, NotebookPen, PartyPopper, PencilLine, UserRound, Sparkles, Sprout, Sun } from 'lucide-react';
import { Button, Card, Choice, Dialog, Navigation, Progress, TextField, Tooltip } from '../../components/ui/mimo';
import { canContinue, createInitialState, fields, finalStep, isValidAge, onboardingReducer, type Answers } from './state';
import './onboarding.css';

const reasons = [
  { value: 'calm', title: 'Find a little calm', description: 'A soft landing after a busy day.', icon: <Leaf />, tone: 'sage' },
  { value: 'feelings', title: 'Untangle my feelings', description: 'Make a little sense of what’s inside.', icon: <Heart />, tone: 'pink' },
  { value: 'memories', title: 'Keep the good little things', description: 'Give everyday moments a home.', icon: <Sun />, tone: 'yellow' },
];
const expressions = [
  { value: 'writing', title: 'Little notes to myself', description: 'I like finding the words on my own.', icon: <PencilLine />, tone: 'sky' },
  { value: 'conversation', title: 'A friendly conversation', description: 'It helps to talk things through.', icon: <AssetIcon name="talk" />, tone: 'lavender' },
  { value: 'both', title: 'A little bit of both', description: 'Let’s see where the day takes us.', icon: <AssetIcon name="journal" />, tone: 'yellow' },
];
const tones = [
  { value: 'playful', title: 'Playful', description: 'A little silliness goes a long way.', icon: <Sparkles />, tone: 'pink' },
  { value: 'gentle', title: 'Gentle', description: 'Soft words. Plenty of breathing room.', icon: <Sprout />, tone: 'sage' },
  { value: 'thoughtful', title: 'Thoughtful', description: 'Let’s get curious, one thought at a time.', icon: <Moon />, tone: 'lavender' },
];
const genders = genderOptions.map(value => ({ value, title: value, icon: <AssetIcon name="profile" />, tone: 'sage' }));
const dialogue = [
  { eyebrow: 'A new little friendship', title: 'Hi, I’m Mimo! What should I call you?', description: 'I’m so glad you wandered in. Before we get cozy, let’s get to know each other.', caption: 'A tiny bunny. A very big hello.', mood: 'hello', icon: <Sun size={21} /> },
  { eyebrow: 'Only if you’d like to share', title: 'How many trips around the sun?', description: 'You can tell me your age, or keep this little detail to yourself. It’s completely optional.', caption: 'Getting to know you, at your pace.', mood: 'curious', icon: <Sun size={21} /> },
  { eyebrow: 'A little more about you', title: 'How do you describe your gender?', description: 'Only share what feels comfortable. You can describe it in your own words, or skip this question.', caption: 'You get to be yourself here.', mood: 'cozy', icon: <Heart size={21} /> },
  { eyebrow: 'Make yourself at home', title: 'What brings you to my little world?', description: 'There’s no right reason to be here. What sounds most like you today?', caption: 'Mimo is all ears.', mood: 'curious', icon: <Heart size={21} /> },
  { eyebrow: 'Your words, your way', title: 'How do your thoughts like to come out?', description: 'Some thoughts want a page. Others want a friend. We can make room for either.', caption: 'Every little thought belongs.', mood: 'listening', icon: <MessageCircle size={21} /> },
  { eyebrow: 'Find our rhythm', title: 'What kind of company feels like you?', description: 'A little playful, a little gentle, or a little thoughtful? You set the pace.', caption: 'We’ll find our own kind of cozy.', mood: 'cozy', icon: <Flower2 size={21} /> },
  { eyebrow: 'A lovely little beginning', title: '', description: 'You don’t need to have it all figured out. There’s a cozy corner here for every version of you.', caption: 'Mimo is happy you’re here.', mood: 'celebrate', icon: <PartyPopper size={21} /> },
];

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
  const { step, answers, direction } = state;
  const current = dialogue[step];
  const field = fields[step];
  const isChoiceQuestion = field && ['gender', 'reason', 'expression', 'tone'].includes(field);
  const options = field === 'gender' ? genders : field === 'reason' ? reasons : field === 'expression' ? expressions : tones;
  const selected = field ? answers[field] : '';
  const chosenTone = tones.find(option => option.value === answers.tone);
  const chosenReason = reasons.find(option => option.value === answers.reason);
  const displayName = answers.name || 'friend';
  const title = step === finalStep ? `Welcome to our little world, ${displayName}.` : current.title;
  const confirmation = field === 'reason' && selected ? 'That sounds like a lovely place to start.' : field === 'expression' && selected ? 'Your way is the right way here.' : field === 'tone' && selected ? 'A little more you. I like it already.' : '';
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    if (step !== finalStep) { dispatch({ type: 'next' }); return; }
    if (!onComplete) { setWelcomeOpen(true); return; }
    setSaving(true);
    try { await onComplete(answers); }
    catch { setError('We couldn’t save your little introduction. Your answers are still here. Let’s try again.'); setSaving(false); }
  }
  return <div className={`mimo-ui mimo-onboarding mimo-onboarding--${current.mood}`}>
    <div className="mimo-onboarding-container">
      <Navigation>{onSignOut && <Button variant="ghost" size="small" disabled={saving} onClick={async () => { try { await onSignOut(); } catch { setError("We couldn’t sign you out. Please try again."); } }}>Sign out</Button>}<span className="mimo-header-note">A small beginning.</span><Tooltip content="Take your time. You can skip any question and go back whenever you like."><CircleHelp size={20} aria-label="About this introduction" /></Tooltip></Navigation>
      <header className="mimo-journey-header">
        <Button variant="ghost" size="icon" aria-label="Previous question" disabled={step === 0 || saving} onClick={() => dispatch({ type: 'back' })}><ArrowLeft size={22} /></Button>
        <div className="mimo-journey-progress"><div className="mimo-progress-caption"><span>Getting to know you</span><span>{step + 1} <span className="mimo-progress-total">/ {dialogue.length}</span></span></div><Progress value={step + 1} max={dialogue.length} label="Introduction progress" /></div>
        <span className="mimo-progress-flower" aria-hidden="true"><Flower2 size={27} /></span>
      </header>
      <form className="mimo-onboarding-form" onSubmit={handleSubmit}>
        <main className="mimo-onboarding-stage">
          <aside className="mimo-companion" aria-label="Your companion Mimo">
            <div className="mimo-companion-world">
              <span className="mimo-world-doodle mimo-world-doodle--one" aria-hidden="true"><Sparkles size={29} /></span>
              <span className="mimo-world-doodle mimo-world-doodle--two" aria-hidden="true"><Flower2 size={34} /></span>
              <motion.div className="mimo-mood-bubble" key={current.mood} initial={reducedMotion ? false : { scale: 0.7, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 280, damping: 15 }} aria-hidden="true">{current.icon}</motion.div>
              <motion.img src="/mimo.png" alt="Mimo, a smiling bunny with rosy cheeks" width="1536" height="1024" className="mimo-onboarding-bunny" animate={reducedMotion ? {} : { rotate: current.mood === 'curious' ? -4 : current.mood === 'listening' ? 3 : 0, y: step === finalStep ? [0, -14, 0] : [0, -4, 0] }} transition={{ duration: step === finalStep ? 0.65 : 0.5 }} fetchPriority="high" />
              <span className="mimo-world-ground" aria-hidden="true" />
              {step === finalStep && <div className="mimo-confetti" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--piece': i } as React.CSSProperties} />)}</div>}
            </div>
            <p className="mimo-companion-caption">{current.caption}</p>
            <span className="mimo-companion-name"><span aria-hidden="true" /> Mimo, your journaling companion</span>
          </aside>
          <div className="mimo-dialogue-region">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.section key={step} className="mimo-question" custom={direction} initial={reducedMotion ? false : { opacity: 0, x: direction * 18 }} animate={{ opacity: 1, x: 0 }} exit={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -direction * 14 }} transition={{ duration: reducedMotion ? 0 : 0.2 }} onAnimationComplete={() => heading.current?.focus({ preventScroll: true })} aria-labelledby="mimo-question-title">
                <p className="mimo-question-eyebrow">{current.eyebrow}</p>
                <h1 id="mimo-question-title" tabIndex={-1} ref={heading}>{title}</h1>
                <p className="mimo-question-description">{current.description}</p>
                {step === 0 && <div className="mimo-name-answer"><TextField label="You can call me…" name="preferred-name" autoComplete="given-name" placeholder="Your name or nickname" maxLength={40} value={answers.name} onChange={event => dispatch({ type: 'answer', field: 'name', value: event.target.value })} hint="Whatever feels most like you. A nickname is lovely, too." /><p className="mimo-name-note"><Heart size={14} aria-hidden="true" /> Just a little introduction. No perfect answers.</p></div>}
                {field === 'age' && <div className="mimo-name-answer"><TextField label="My age (optional)" name="age" type="number" inputMode="numeric" min={1} max={120} step={1} placeholder="Your age" value={answers.age} onChange={event => dispatch({ type: 'answer', field: 'age', value: event.target.value })} error={!isValidAge(answers.age) ? 'Enter a whole number between 1 and 120, or leave this blank.' : undefined} hint="You’re welcome to leave this blank." /></div>}
                {isChoiceQuestion && <fieldset className="mimo-answer-options"><legend className="sr-only">{title}</legend>{options.map(option => <Choice key={option.value} {...option} name={field} checked={selected === option.value} onChange={() => dispatch({ type: 'answer', field, value: option.value })} />)}</fieldset>}
                {field === 'gender' && answers.gender === 'Self-describe' && <div className="mimo-gender-description"><TextField label="In my own words" maxLength={80} value={answers.genderDescription} onChange={event => dispatch({ type: 'answer', field: 'genderDescription', value: event.target.value })} /></div>}
                {isChoiceQuestion && <p className="mimo-selection-reply" role="status">{confirmation || 'Pick what feels right. Or skip for now.'}</p>}
                {step === finalStep && <Card className="mimo-welcome-card"><span className="mimo-welcome-card-icon" aria-hidden="true"><Sprout size={25} /></span><div><h2>A space that grows with you</h2><p>{chosenReason ? chosenReason.title + '.' : 'A moment to pause and be yourself.'} {chosenTone ? `${chosenTone.title} company, one thought at a time.` : 'We’ll find our own rhythm along the way.'}</p></div></Card>}
              </motion.section>
            </AnimatePresence>
          </div>
        </main>
        {error && <p role="alert" className="mimo-onboarding-error">{error}</p>}
        <footer className="mimo-onboarding-footer" aria-busy={saving}>
          <p><Leaf size={16} aria-hidden="true" /> {step === finalStep ? 'A little friendship. A fresh start.' : 'Small steps count. There’s no rush.'}</p>
          <div className="mimo-footer-actions">{step < finalStep ? <Button variant="ghost" disabled={saving} onClick={() => { setError(''); dispatch({ type: 'skip' }); }}>Skip for now</Button> : <Button variant="ghost" disabled={saving} onClick={() => { setError(''); dispatch({ type: 'reset' }); }}>Start again</Button>}<Button type="submit" disabled={saving || !canContinue(state)}>{saving ? 'Making room for you…' : step === finalStep ? 'Make myself at home' : step === 0 ? 'Hi, Mimo!' : 'Continue'}{step === finalStep ? <Heart size={18} /> : <ArrowRight size={18} />}</Button></div>
        </footer>
      </form>
    </div>
    <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen} title={`You’re right where you belong, ${displayName}.`} description="That’s our little introduction. No expectations, no perfect words. Just you and Mimo, taking things one thought at a time."><div className="mimo-welcome-dialog-icon" aria-hidden="true"><Check size={28} /></div><Button onClick={() => setWelcomeOpen(false)}>Sounds lovely <Heart size={18} /></Button></Dialog>
  </div>;
}
