import type { Accessory } from '@wishper/contracts';
import { resolveFrame, type MachineState, type MascotController } from './controller';
import type { Expression, Pose } from './mimo/rig';

interface Character {
  svg: SVGSVGElement;
  update(pose: Pose, accessory: Accessory | null): void;
}

/** Owns playback and visibility. The SVG viewBox handles resizing and display density. */
export class MascotRenderer {
  readonly ready: Promise<void>;
  private resolveReady!: () => void;
  private hasDrawn = false;
  private frameId = 0;
  private deadline: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  private inView = true;
  private reducedMotion = false;
  private dirty = true;
  private accessory: Accessory | null = null;
  setAccessory(item: Accessory | null) {
    this.accessory = item;
    this.invalidate();
  }
  private nextDraw = -Infinity;
  private intersectionObserver: IntersectionObserver;
  private lastExpression: Expression | null = null;
  private lastMachine?: MachineState;
  constructor(
    private host: HTMLSpanElement,
    private controller: MascotController,
    private character: Character,
    private onExpression?: (expression: Expression) => void,
    private onMachineChange?: (state: MachineState) => void,
  ) {
    host.replaceChildren(this.character.svg);
    this.ready = new Promise(resolve => { this.resolveReady = resolve; });
    this.intersectionObserver = new IntersectionObserver(entries => { this.inView = entries[0]?.isIntersecting ?? true; if (this.inView) this.invalidate(); else this.pause(); });
    this.intersectionObserver.observe(host);
    document.addEventListener('visibilitychange', this.visibilityChanged);
    window.addEventListener('pointermove', this.pointerMoved, { passive: true });
    window.addEventListener('blur', this.pointerLeft);
    document.addEventListener('pointerleave', this.pointerLeft);
    this.invalidate();
  }
  private pointerMoved = (event: PointerEvent) => {
    if (this.disposed || this.reducedMotion || !this.inView || event.pointerType !== 'mouse' || document.visibilityState === 'hidden') return;
    const rect = this.host.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width * 0.7);
    const y = (event.clientY - rect.top - rect.height * 0.5) / (rect.height * 0.85);
    if (Math.abs(x) < 1.4 && Math.abs(y) < 1.4) this.controller.lookAt(x, y, performance.now());
    else this.controller.clearLook(performance.now());
    // The existing RAF loop consumes the new target at its normal frame cap.
  };
  private pointerLeft = () => { if (!this.disposed) this.controller.clearLook(performance.now()); };
  private visibilityChanged = () => { if (document.visibilityState === 'hidden') this.pause(); else this.invalidate(); };
  private pause() { cancelAnimationFrame(this.frameId); this.frameId = 0; if (this.deadline !== null) clearTimeout(this.deadline); this.deadline = null; }
  setReducedMotion(value: boolean) { this.reducedMotion = value; this.controller.setReducedMotion(value, performance.now()); this.invalidate(); }
  invalidate() {
    this.dirty = true;
    if (this.deadline !== null) { clearTimeout(this.deadline); this.deadline = null; }
    if (!this.frameId && !this.disposed && this.inView && document.visibilityState !== 'hidden') this.frameId = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    this.frameId = 0;
    if (this.disposed || !this.inView || document.visibilityState === 'hidden') return;
    const interval = 1000 / 60;
    if (this.dirty || now >= this.nextDraw - 0.5) {
      // Keep the frame deadline aligned across small RAF timestamp variations.
      const deadline = Math.max(this.nextDraw, now - interval);
      this.nextDraw = this.dirty ? now + interval : deadline + interval;
      this.dirty = false;
      const snapshot = this.controller.sample(now);
      const pose = resolveFrame(snapshot);
      if (snapshot.pose.state !== this.lastExpression) { this.lastExpression = snapshot.pose.state; this.onExpression?.(snapshot.pose.state); }
      const { machine } = snapshot;
      const last = this.lastMachine;
      if (!last || last.activity !== machine.activity || last.reaction !== machine.reaction ||
          last.face !== machine.face || last.motion !== machine.motion || last.transition !== machine.transition) {
        this.lastMachine = machine;
        this.onMachineChange?.(machine);
      }
      this.character.update(pose, this.accessory);
      if (!this.hasDrawn) { this.hasDrawn = true; this.resolveReady(); }
    }
    if (!this.reducedMotion) this.frameId = requestAnimationFrame(this.tick);
    else if (this.controller.nextChangeAt !== null) this.deadline = setTimeout(() => this.invalidate(), Math.max(1, this.controller.nextChangeAt - performance.now() + 1));
  };
  dispose() { this.disposed = true; this.pause(); this.character.svg.remove(); this.intersectionObserver.disconnect(); document.removeEventListener('visibilitychange', this.visibilityChanged); window.removeEventListener('pointermove', this.pointerMoved); window.removeEventListener('blur', this.pointerLeft); document.removeEventListener('pointerleave', this.pointerLeft); }
}
