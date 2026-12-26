import type { Layers } from './layers';
import type { Pose } from './rig';

export function updateEmotes({ move, opacity }: Layers, p: Pose) {
  const bob = p.emoteBob;
  opacity('thought', p.thought);
  if (p.thought) {
    move('thought', `translate(-92 ${-186 + bob}) scale(${.7 + .3 * p.thought})`);
    for (let i = 0; i < 3; i++) {
      const bounce = Math.sin(p.emotePhase - i * .8);
      move(`dot-${i}`, `translate(0 ${-p.emoteMotion * Math.max(0, bounce) ** 3 * 4})`);
    }
  }
  opacity('question', p.question);
  if (p.question) move('question', `translate(-94 ${-185 + bob}) rotate(${9 + bob}) scale(${p.emotePulse})`);
  opacity('sleep', p.sleep);
  if (p.sleep) {
    for (let i = 0; i < 3; i++) {
      const t = (p.snoreRise + i / 3) % 1;
      opacity(`z-${i}`, 1 - p.emoteMotion + p.emoteMotion * Math.sin(Math.PI * t) ** .6);
      move(`z-${i}`, `translate(${114 + t * 25} ${-163 - t * 67}) rotate(${t * 30 - 7}) scale(${.78 + t * .64})`);
    }
  }
  opacity('wave', p.wave);
  if (p.wave) move('wave', `translate(94 ${-104 + p.rightPawCurl * 15}) scale(${p.wave})`);
  opacity('hearts', p.hearts);
  if (p.hearts) {
    move('heart-0', `translate(78 ${-202 - bob}) rotate(-14) scale(${p.emotePulse})`);
    move('heart-1', `translate(98 ${-176 + bob}) rotate(14) scale(.62)`);
    move('heart-2', `translate(-87 ${-160 - bob}) rotate(-13) scale(.54)`);
  }
  opacity('sparkles', p.sparkles);
  if (p.sparkles) {
    const spread = p.sparkleSpread;
    // Stagger the three glints over the outward sweep of the happy gesture.
    const glint = (peak: number) => 1 + p.grin * (.6 * Math.exp(-((spread - peak) ** 2) * 46) - .24);
    opacity('spark-0', 1 - p.surprise);
    move('spark-0', `translate(${86 + spread * 15} ${-175 - spread * 19 + bob}) scale(${p.emotePulse * glint(.28)})`);
    move('spark-1', `translate(${-86 - spread * 19} ${-134 - spread * 25 - bob}) scale(${.7 * glint(.48)})`);
    move('spark-2', `translate(${91 + spread * 18} ${-98 - spread * 15}) scale(${.52 * glint(.65)})`);
  }
  opacity('surprise', p.surprise);
  opacity('anger', p.anger);
}
