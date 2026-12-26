import type { Accessory } from '@wishper/contracts';
import { createContext, useContext, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useReducedMotionPreference } from '../../components/ui/mimo/useReducedMotion';
import { MascotController, type Expression, type MachineState, type MimoInputs, type MimoTrigger } from './engine/controller';
import { MascotRenderer } from './engine/renderer';
import { createMimo } from './engine/mimo';
import './mascot.css';
export interface MimoHandle {
  reset: () => void;
  tap: () => void;
  celebrate: () => void;
  play: (expression: Expression, duration?: number) => void;
  setInputs: (inputs: Partial<MimoInputs>) => void;
  fire: (trigger: MimoTrigger) => void;
}
export const EquippedAccessory = createContext<Accessory | null>(null);
interface Props {
  expression?: Expression;
  inputs?: Partial<Omit<MimoInputs, 'expression'>>;
  reducedMotion?: boolean;
  onExpressionChange?: (expression: Expression) => void;
  onMachineChange?: (state: MachineState) => void;
  className?: string;
}
export const MimoMascot = forwardRef<MimoHandle, Props>(function MimoMascot({
  expression = 'idle', inputs, reducedMotion, onExpressionChange, onMachineChange, className = '',
}, ref) {
  const { typing = false, pending = false, speaking = false, speed = 0 } = inputs ?? {};
  const worn = useContext(EquippedAccessory);
  const preference = useReducedMotionPreference();
  const reduce = reducedMotion ?? preference;
  const host = useRef<HTMLSpanElement>(null);
  const engine = useRef<{ controller: MascotController; renderer: MascotRenderer } | null>(null);
  const callback = useRef(onExpressionChange); callback.current = onExpressionChange;
  const machineCallback = useRef(onMachineChange); machineCallback.current = onMachineChange;
  const [renderedExpression, setRenderedExpression] = useState<Expression>('idle');
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new MascotController({ now: performance.now() });
    let renderer: MascotRenderer;
    try {
      renderer = new MascotRenderer(host.current!, controller, createMimo(), state => {
        if (active) { setRenderedExpression(state); callback.current?.(state); }
      }, state => { if (active) machineCallback.current?.(state); });
    } catch { setFailed(true); return; }
    engine.current = { controller, renderer };
    renderer.ready.then(() => { if (active) setLoaded(true); }).catch(() => { if (active) setFailed(true); renderer.dispose(); });
    return () => { active = false; renderer.dispose(); engine.current = null; };
  }, []);
  useEffect(() => { engine.current?.renderer.setAccessory(worn); }, [worn]);
  useEffect(() => { engine.current?.renderer.setReducedMotion(reduce); }, [reduce]);
  useEffect(() => {
    engine.current?.controller.setInputs({ expression, typing, pending, speaking, speed }, performance.now());
    engine.current?.renderer.invalidate();
  }, [expression, typing, pending, speaking, speed]);
  useImperativeHandle(ref, () => {
    function dispatch(action: (controller: MascotController, now: number) => void) {
      if (!engine.current) return;
      action(engine.current.controller, performance.now());
      engine.current.renderer.invalidate();
    }
    const fire = (trigger: MimoTrigger) => dispatch((controller, now) => controller.fire(trigger, now));
    return {
      reset: () => dispatch((controller, now) => controller.reset(now)),
      setInputs: patch => dispatch((controller, now) => controller.setInputs(patch, now)),
      fire,
      tap: () => fire('tap'),
      celebrate: () => fire('celebrate'),
      play: (state, duration) => dispatch((controller, now) => controller.play(state, now, duration)),
    };
  }, []);
  return <span className={`mimo-mascot ${className}`} data-expression={renderedExpression} data-ready={loaded} data-reduced-motion={reduce}>
    <span ref={host} role="img" aria-label={`Mimo the bunny, ${renderedExpression === 'idle' ? 'breathing gently' : renderedExpression}`} aria-hidden={!loaded || failed} />
    {failed && <img src="/mimo.webp" alt="Mimo, your bunny companion" className="mimo-mascot-fallback" />}
  </span>;
});
