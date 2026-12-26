import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import type { FriendId } from '@wishper/contracts';
import { useReducedMotionPreference } from '../../components/ui/mimo/useReducedMotion';
import { MascotController } from '../mascot/engine/controller';
import { MascotRenderer } from '../mascot/engine/renderer';
import { createFriend } from './art';
import { sampleFriendPose } from './pose';
import './friends.css';

interface Props {
  friend: FriendId;
  reducedMotion?: boolean;
  listening?: boolean;
  mimoReaction?: number;
}

export interface FriendHandle { tap(): void }

export const FriendArt = forwardRef<FriendHandle, Props>(function FriendArt({
  friend, listening = false, mimoReaction = 0, reducedMotion = false,
}, ref) {
  const reduced = useReducedMotionPreference() || reducedMotion;
  const host = useRef<HTMLSpanElement>(null);
  const engine = useRef<{ controller: MascotController; renderer: MascotRenderer } | null>(null);
  const lastHello = useRef(mimoReaction);

  useLayoutEffect(() => {
    const el = host.current!;
    const controller = new MascotController({
      now: performance.now(),
      samplePose: (state, elapsed, now, still) => sampleFriendPose(friend, state, elapsed, now, still),
    });
    const renderer = new MascotRenderer(el, controller, createFriend(friend), state => {
      el.dataset.expression = state;
    });
    engine.current = { controller, renderer };
    return () => { renderer.dispose(); engine.current = null; };
  }, [friend]);

  useLayoutEffect(() => { engine.current?.renderer.setReducedMotion(reduced); }, [friend, reduced]);
  useLayoutEffect(() => {
    const { controller, renderer } = engine.current!;
    controller.setState(listening ? 'curious' : 'idle', performance.now());
    renderer.invalidate();
  }, [friend, listening]);

  useLayoutEffect(() => {
    if (lastHello.current === mimoReaction) return;
    lastHello.current = mimoReaction;
    const { controller, renderer } = engine.current!;
    controller.fire(listening ? 'tap' : 'greet', performance.now());
    renderer.invalidate();
  }, [mimoReaction, listening]);

  useImperativeHandle(ref, () => ({
    tap() {
      const { controller, renderer } = engine.current!;
      controller.tap(performance.now());
      renderer.invalidate();
    },
  }), []);

  return <span ref={host} className="friend-art" data-friend={friend} aria-hidden="true" />;
});
