import type { Accessory } from '@wishper/contracts';
import type { MascotController } from './controller';
import { drawMimo } from './mimo';
import { mimoGeometry } from './mimo/minimal';
import { interpolatePoses } from './mimo/pose';
import type { Expression } from './mimo/rig';

/** Native Canvas renderer. No image loading, sprite extraction, or React. */
export class MascotRenderer {
  readonly ready: Promise<void>;
  private resolveReady!: () => void;
  private hasDrawn = false;
  private context: CanvasRenderingContext2D;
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
  private width = 480;
  private height = 400;
  private ratio = 1;
  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;
  private lastExpression: Expression | null = null;
  constructor(private canvas: HTMLCanvasElement, private controller: MascotController, private onExpression?: (expression: Expression) => void) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not supported');
    this.context = context;
    this.ready = new Promise(resolve => { this.resolveReady = resolve; });
    this.resizeObserver = new ResizeObserver(() => { this.resize(); this.invalidate(); });
    this.resizeObserver.observe(canvas);
    this.intersectionObserver = new IntersectionObserver(entries => { this.inView = entries[0]?.isIntersecting ?? true; if (this.inView) this.invalidate(); else this.pause(); });
    this.intersectionObserver.observe(canvas);
    document.addEventListener('visibilitychange', this.visibilityChanged);
    window.addEventListener('pointermove', this.pointerMoved, { passive: true });
    window.addEventListener('blur', this.pointerLeft);
    document.addEventListener('pointerleave', this.pointerLeft);
    this.resize(); this.invalidate();
  }
  private pointerMoved = (event: PointerEvent) => {
    if (this.disposed || this.reducedMotion || !this.inView || event.pointerType !== 'mouse' || document.visibilityState === 'hidden') return;
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width * 0.7);
    const y = (event.clientY - rect.top - rect.height * 0.5) / (rect.height * 0.85);
    if (Math.abs(x) < 1.4 && Math.abs(y) < 1.4) this.controller.lookAt(x, y, performance.now());
    else this.controller.clearLook(performance.now());
    // The existing RAF loop consumes the new target at its normal frame cap.
  };
  private pointerLeft = () => { if (!this.disposed) this.controller.clearLook(performance.now()); };
  private visibilityChanged = () => { if (document.visibilityState === 'hidden') this.pause(); else this.invalidate(); };
  private pause() { cancelAnimationFrame(this.frameId); this.frameId = 0; if (this.deadline !== null) clearTimeout(this.deadline); this.deadline = null; }
  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.width = rect.width; this.height = rect.height; this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(this.width * this.ratio), height = Math.round(this.height * this.ratio);
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
  }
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
      const pose = snapshot.previous ? interpolatePoses(snapshot.previous, snapshot.pose, snapshot.blend) : snapshot.pose;
      if (snapshot.pose.state !== this.lastExpression) { this.lastExpression = snapshot.pose.state; this.onExpression?.(snapshot.pose.state); }
      this.context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      this.context.clearRect(0, 0, this.width, this.height);
      drawMimo(this.context, pose, this.width / 2, this.height * .91, this.height * .84 / mimoGeometry.height, this.accessory);
      if (!this.hasDrawn) { this.hasDrawn = true; this.resolveReady(); }
    }
    if (!this.reducedMotion) this.frameId = requestAnimationFrame(this.tick);
    else if (this.controller.nextChangeAt !== null) this.deadline = setTimeout(() => this.invalidate(), Math.max(1, this.controller.nextChangeAt - performance.now() + 1));
  };
  dispose() { this.disposed = true; this.pause(); this.resizeObserver.disconnect(); this.intersectionObserver.disconnect(); document.removeEventListener('visibilitychange', this.visibilityChanged); window.removeEventListener('pointermove', this.pointerMoved); window.removeEventListener('blur', this.pointerLeft); document.removeEventListener('pointerleave', this.pointerLeft); }
}
