import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, GitBranch, Layers, Play, RotateCcw, Square, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Navigation, useReducedMotionPreference } from '../../components/ui/mimo';
import { MeadowFriends } from '../friends/MeadowFriends';
import { MimoMascot, type MimoHandle } from './MimoMascot';
import { expressionNames, oneShotDurations, type Expression, type MachineState, type MimoTrigger } from './engine/controller';
import { defaultInputs, dialogueRules, resolveActivity } from './engine/mimo/machine';
import './playground.css';
const oneShots: Partial<Record<Expression, number>> = oneShotDurations;
const labels: Partial<Record<Expression, string>> = { ears: 'Ear movements', laughing: 'Laugh' };
const descriptions: Record<Expression, string> = {
  breathe: 'A slow, visible inhale and exhale.',
  walk: 'A side-view stroll with alternating steps.',
  run: 'A forward lean and quick, springy strides.',
  jump: 'A crouch, a lift, and a soft landing.',
  wave: 'A raised paw that waves again and again.',
  sleep: 'Folded ears, closed eyes, and a soft snore.',
  surprised: 'Wide eyes and a quick little gasp.',
  sad: 'Drooping ears and a quiet frown.',
  love: 'Heart eyes and a little lean.',
  neutral: 'Mimo’s resting face.',
  wink: 'A quick squeeze of one eye.',
  cry: 'A trembling frown and a pair of tears.',
  angry: 'Slanted brows and a determined frown.',
  excited: 'Starry eyes and two paws in the air.',
  idle: 'A slow breath, a little blink, and a cozy moment.', blink: 'A natural blink with independent eyelid controls.', ears: 'A little ear wiggle. Something caught Mimo’s attention.', happy: 'A big grin, a cheek squeeze and a little ear flick.', curious: 'A thoughtful tilt, with a question waiting to happen.', thinking: 'Giving a little thought some room to grow.', listening: 'Perked up and ready for your words.', talking: 'A gentle mouth rhythm, one thought at a time.', concerned: 'Soft, droopy ears. A little extra care.', laughing: 'A tiny giggle with a bouncy little belly.', sleepy: 'Heavy eyelids and a very small daydream.', celebrating: 'A happy wiggle for a little thing that counts.',
};
const inputNames = { pending: 'Reply pending', typing: 'User typing', speaking: 'Mimo speaking' };
const triggers: MimoTrigger[] = ['greet', 'wink', 'blink', 'hop', 'giggle', 'celebrate'];
const demo = ['typing', 'pending', 'speaking'] as const;
const idle: MachineState = { activity: 'idle', reaction: null, face: null, motion: 'grounded', transition: null };
const title = (value: string) => value[0].toUpperCase() + value.slice(1);

export default function MascotPlayground() {
  const mascot = useRef<MimoHandle>(null);
  const [inputs, setInputs] = useState(defaultInputs);
  const [machine, setMachine] = useState(idle);
  const [lastEdge, setLastEdge] = useState<MachineState['transition']>(null);
  const [step, setStep] = useState<number | null>(null);
  const [library, setLibrary] = useState(false);
  const [selected, setSelected] = useState<Expression>('idle');
  const [loop, setLoop] = useState(true);
  const [reduce, setReduce] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [hellos, setHellos] = useState(0);
  const [friendsReset, setFriendsReset] = useState(0);
  const systemReduce = useReducedMotionPreference();
  const reduced = systemReduce || reduce;
  const { input: activeInput } = resolveActivity(inputs);

  useEffect(() => {
    if (step === null) return;
    const timer = window.setTimeout(() => {
      const next = step + 1;
      setStep(next < demo.length ? next : null);
      setInputs(next < demo.length ? { ...defaultInputs, [demo[next]]: true } : defaultInputs);
    }, 2750);
    return () => window.clearTimeout(timer);
  }, [step]);

  function playOnce(expression: Expression) {
    mascot.current?.play(expression);
  }

  function select(expression: Expression) {
    setSelected(expression);
    if (loop && !oneShots[expression]) setInputs({ ...defaultInputs, expression });
    else playOnce(expression);
  }

  function reset() {
    setStep(null);
    setInputs(defaultInputs);
    setSelected('idle');
    setLastEdge(null);
    setFriendsReset(count => count + 1);
    mascot.current?.reset();
  }

  function toggleDemo() {
    reset();
    if (step === null) {
      setStep(0);
      setInputs({ ...defaultInputs, [demo[0]]: true });
    }
  }

  return <main className="mimo-ui mascot-playground">
    <div className="mascot-playground-container mimo-page-container">
      <Navigation><Link to="/world/preview"><ArrowLeft size={16} />Back to the meadow</Link></Navigation>
      <header className="mascot-playground-intro">
        <h1>Mimo’s state machine</h1>
        <div className="mascot-toolbar">
          <label><input type="checkbox" checked={showFriends} onChange={e => setShowFriends(e.target.checked)} />Show Pip and Clover</label>
          <label><input type="checkbox" checked={reduced} disabled={systemReduce} onChange={e => setReduce(e.target.checked)} />Reduce motion{systemReduce && ' (system)'}</label>
          <Button variant="secondary" size="small" onClick={reset}><RotateCcw size={15} />Reset</Button>
        </div>
      </header>
      <div className="mascot-playground-layout">
        <section className="mascot-test-stage" aria-label="Animation preview">
          <div className="mascot-test-meadow">
            <div className="mascot-test-group">
              <button className="mascot-test-bunny" aria-label="Tap Mimo" onClick={() => {
                mascot.current?.tap();
                setHellos(count => count + 1);
              }}>
                <MimoMascot ref={mascot} expression={inputs.expression} inputs={inputs} reducedMotion={reduced}
                  onMachineChange={next => { setMachine(next); if (next.transition) setLastEdge(next.transition); }} />
              </button>
              {showFriends && <MeadowFriends key={friendsReset} visiting={['pip', 'clover']} mimoReaction={hellos}
                listening={activeInput === 'typing'} reducedMotion={reduced} onHello={() => mascot.current?.celebrate()} />}
            </div>
          </div>
          <div className="mascot-inspector">
            <h2><Layers size={17} />Live layers</h2>
            <dl>{(['activity', 'reaction', 'face', 'motion'] as const).map(layer =>
              <div key={layer}><dt>{title(layer)}</dt><dd>{title(machine[layer] ?? 'none')}</dd></div>
            )}</dl>
            <div className="mascot-edge" role="status">
              <GitBranch size={16} />
              {lastEdge && !reduced ? <>
                <span>{machine.transition ? 'Blending' : 'Last transition'}</span>
                {title(lastEdge.from)} <ArrowRight size={15} /> {title(lastEdge.to)}
                <small>{lastEdge.duration} ms</small>
              </> : <span>{reduced ? 'Static poses' : 'Tap Mimo for a hop or tap three times for a giggle.'}</span>}
            </div>
          </div>
        </section>
        <section className="mascot-expression-controls" aria-label="Machine controls">
          <div className="mascot-tabs">
            <button aria-pressed={!library} onClick={() => setLibrary(false)}>Inputs</button>
            <button aria-pressed={library} onClick={() => { if (step !== null) reset(); setLibrary(true); }}>Expressions</button>
          </div>
          {library ? <>
            <div className="mascot-expression-grid">{expressionNames.map(expression =>
              <button key={expression} aria-pressed={selected === expression} onClick={() => select(expression)}>{labels[expression] ?? title(expression)}</button>
            )}</div>
            <p className="mascot-expression-description">{descriptions[selected]}</p>
            <div className="mascot-toolbar">
              <label><input type="checkbox" checked={loop} onChange={e => {
                setLoop(e.target.checked);
                if (!oneShots[selected]) setInputs({ ...defaultInputs, expression: e.target.checked ? selected : 'idle' });
              }} />Hold selected expression</label>
              <Button variant="secondary" size="small" onClick={() => playOnce(selected)}>Play again</Button>
            </div>
          </> : <>
            <div className="mascot-control-heading">
              <h2>Activity rules</h2>
              <Button size="small" variant="secondary" onClick={toggleDemo}>
                {step === null ? <><Play size={14} />Run conversation</> : <><Square size={14} />Stop demo</>}
              </Button>
            </div>
            <p>First matching rule wins. Turn on several to test priority.</p>
            <div className="mascot-rules">
              {dialogueRules.map(({ input, target }) =>
                <div key={input} data-active={activeInput === input}>
                  <label>
                    <input type="checkbox" role="switch" checked={inputs[input]} onChange={e => {
                      setStep(null); setInputs({ ...inputs, [input]: e.target.checked });
                    }} />{inputNames[input]}
                  </label>
                  <ArrowRight size={16} /><strong>{title(target)}</strong>
                </div>
              )}
              <div data-active={activeInput === 'speed'}>
                <label>Speed <input aria-label="Speed" type="range" min="0" max="100" value={inputs.speed}
                  onChange={e => { setStep(null); setInputs({ ...inputs, speed: e.target.valueAsNumber }); }} /><output>{inputs.speed}</output></label>
                <ArrowRight size={16} /><strong>Walk / Run</strong>
              </div>
              <div data-active={activeInput === 'expression'}>
                <span>Otherwise</span><ArrowRight size={16} /><strong>{title(inputs.expression)}</strong>
              </div>
            </div>
            <h2><Zap size={17} />Triggers</h2>
            <div className="mascot-triggers">{triggers.map(trigger =>
              <button key={trigger} disabled={(trigger === 'greet' && machine.activity !== 'idle') || (trigger === 'hop' && reduced)}
                onClick={() => mascot.current?.fire(trigger)}>{title(trigger)}</button>
            )}</div>
          </>}
        </section>
      </div>
    </div>
  </main>;
}
