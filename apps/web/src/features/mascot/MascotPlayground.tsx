import { useRef, useState } from 'react';
import { ArrowLeft, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Navigation, useReducedMotionPreference } from '../../components/ui/mimo';
import { MimoMascot, type MimoHandle } from './MimoMascot';
import { expressionNames, type Expression } from './engine/controller';
import './playground.css';
const descriptions: Record<Expression, string> = {
  idle: 'A slow breath, a little blink, and a cozy moment.', blink: 'A natural blink with independent eyelid controls.', ears: 'A little ear wiggle. Something caught Mimo’s attention.', happy: 'Bright eyes and a warm little wave.', curious: 'A thoughtful tilt, with a question waiting to happen.', thinking: 'Giving a little thought some room to grow.', listening: 'Perked up and ready for your words.', talking: 'A gentle mouth rhythm, one thought at a time.', concerned: 'Soft, droopy ears. A little extra care.', laughing: 'A tiny giggle with a bouncy little belly.', sleepy: 'Heavy eyelids and a very small daydream.', celebrating: 'A happy wiggle for a little thing that counts.',
};
export default function MascotPlayground() {
  const mascot = useRef<MimoHandle>(null);
  const [selected, setSelected] = useState<Expression>('idle');
  const [active, setActive] = useState<Expression>('idle');
  const [loop, setLoop] = useState(true);
  const [reduce, setReduce] = useState(false);
  const systemReduce = useReducedMotionPreference();
  function select(expression: Expression) {
    setSelected(expression);
    if (!loop) mascot.current?.play(expression, expression === 'blink' ? 520 : 2200);
  }
  return <main className="mimo-ui mascot-playground"><div className="mascot-playground-container">
    <Navigation><Link to="/world/preview"><ArrowLeft size={16} />Back to the meadow</Link></Navigation>
    <header className="mascot-playground-intro"><p>Development only · Canvas 2D · 60 FPS cap</p><h1>A little more Mimo.</h1><span>Try every expression. Move your pointer nearby, tap for a hop, or tap three times for a giggle.</span></header>
    <div className="mascot-playground-layout">
      <section className="mascot-test-stage" aria-label="Animation preview"><button className="mascot-test-bunny" aria-label="Tap Mimo" onClick={() => mascot.current?.tap()}><MimoMascot ref={mascot} expression={loop ? selected : 'idle'} reducedMotion={systemReduce || reduce} onExpressionChange={setActive} /></button><p className="mascot-active-state" role="status">Mimo is {active === 'idle' ? 'breathing gently' : active}.</p><div className="mascot-test-actions"><Button variant="secondary" size="small" onClick={() => mascot.current?.tap()}>Hop</Button><Button variant="secondary" size="small" onClick={() => { mascot.current?.tap(); mascot.current?.tap(); mascot.current?.tap(); }}>Giggle <Sparkles size={15} /></Button><Button size="small" onClick={() => mascot.current?.celebrate()}>Celebrate <PartyPopper size={15} /></Button></div></section>
      <section className="mascot-expression-controls" aria-labelledby="expression-heading"><h2 id="expression-heading">A feeling for every moment</h2><div className="mascot-expression-grid">{expressionNames.map(expression => <button key={expression} aria-pressed={selected === expression} onClick={() => select(expression)}>{expression === 'idle' ? 'Idle / breathing' : expression === 'ears' ? 'Ear movements' : expression.charAt(0).toUpperCase() + expression.slice(1)}</button>)}</div><p className="mascot-expression-description">{descriptions[selected]}</p><div className="mascot-options"><label><input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)} />Hold selected expression</label><label><input type="checkbox" checked={reduce} onChange={e => setReduce(e.target.checked)} />Reduce motion{systemReduce ? ' (system preference also enabled)' : ''}</label></div><div className="mascot-playground-buttons"><Button variant="secondary" size="small" onClick={() => mascot.current?.play(selected, selected === 'blink' ? 520 : 2200)}>Play again</Button><Button variant="ghost" size="small" onClick={() => { setSelected('idle'); mascot.current?.reset(); }}><RotateCcw size={15} />Reset</Button></div></section>
    </div><p className="mascot-playground-note">Hand-drawn Canvas paths, independent facial features, and a feet-anchored character rig. Expression timing and rendering run outside React. This playground is excluded from production builds.</p>
  </div></main>;
}
