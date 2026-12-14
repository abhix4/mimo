import type { Accessory } from '@wishper/contracts';
import { createContext, useContext, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../../components/ui/mimo/useReducedMotion';
import { MascotController, type Expression } from './engine/controller';
import { MascotRenderer } from './engine/renderer';
import './mascot.css';
export interface MimoHandle { reset: () => void; tap: () => void; celebrate: () => void; play: (expression: Expression, duration?: number) => void }
export const EquippedAccessory = createContext<Accessory | null>(null);
interface Props { expression?: Expression; reducedMotion?: boolean; onExpressionChange?: (expression: Expression) => void; className?: string }
export const MimoMascot = forwardRef<MimoHandle, Props>(function MimoMascot({ expression = 'idle', reducedMotion, onExpressionChange, className = '' }, ref) {
  const worn = useContext(EquippedAccessory);
  const preference = useReducedMotionPreference();
  const reduce = reducedMotion ?? preference;
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{ controller: MascotController; renderer: MascotRenderer } | null>(null);
  const callback = useRef(onExpressionChange); callback.current = onExpressionChange;
  const [renderedExpression, setRenderedExpression] = useState<Expression>('idle');
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new MascotController({ now: performance.now() });
    let renderer: MascotRenderer;
    try {
      renderer = new MascotRenderer(canvas.current!, controller, state => { if (active) { setRenderedExpression(state); callback.current?.(state); } });
    } catch { setFailed(true); return; }
    engine.current = { controller, renderer };
    renderer.ready.then(() => { if (active) setLoaded(true); }).catch(() => { if (active) setFailed(true); renderer.dispose(); });
    return () => { active = false; renderer.dispose(); engine.current = null; };
  }, []);
  useEffect(() => { engine.current?.renderer.setAccessory(worn); }, [worn]);
  useEffect(() => { engine.current?.controller.setState(expression, performance.now()); engine.current?.renderer.invalidate(); }, [expression]);
  useEffect(() => { engine.current?.renderer.setReducedMotion(reduce); }, [reduce]);
  useImperativeHandle(ref, () => ({
    reset: () => { engine.current?.controller.reset(performance.now()); engine.current?.renderer.invalidate(); },
    tap: () => { engine.current?.controller.tap(performance.now()); engine.current?.renderer.invalidate(); },
    celebrate: () => { engine.current?.controller.celebrate(performance.now()); engine.current?.renderer.invalidate(); },
    play: (state, duration) => { engine.current?.controller.play(state, performance.now(), duration); engine.current?.renderer.invalidate(); },
  }), []);
  return <span className={`mimo-canvas ${className}`} data-expression={renderedExpression} data-ready={loaded} data-reduced-motion={reduce}>
    <canvas ref={canvas} width={480} height={400} role="img" aria-label={`Mimo the bunny, ${renderedExpression === 'idle' ? 'breathing gently' : renderedExpression}`} aria-hidden={!loaded || failed}>Mimo, your bunny companion.</canvas>
    {(!loaded || failed) && <img src="/mimo.webp" alt="Mimo, your bunny companion" className="mimo-canvas-fallback" />}
  </span>;
});
