import { mimoPalette } from './minimal.ts';
import type { Pose } from './rig.ts';

const violet = '#9875BA';
const paper = '#FFF9F0';

function dot(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fillStyle = color; c.fill();
}

/** A cream outline keeps small symbols readable against any scene. */
function outlinedStroke(c: CanvasRenderingContext2D, color: string, width: number) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = paper; c.lineWidth = width + 3.5; c.stroke();
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

function heart(c: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(size, size);
  c.beginPath(); c.moveTo(0, .85);
  c.bezierCurveTo(-2, -.28, -1.06, -1.55, 0, -.57);
  c.bezierCurveTo(1.06, -1.55, 2, -.28, 0, .85);
  c.strokeStyle = paper; c.lineWidth = .35; c.lineJoin = 'round'; c.stroke();
  const fill = c.createLinearGradient(0, -1, 0, 1);
  fill.addColorStop(0, '#F3A3AE'); fill.addColorStop(1, '#DC748E');
  c.fillStyle = fill; c.fill();
  c.beginPath(); c.moveTo(-.75, -.5); c.quadraticCurveTo(-.5, -.8, -.25, -.55);
  c.strokeStyle = '#FFFFFFB3'; c.lineWidth = .16; c.lineCap = 'round'; c.stroke();
  c.restore();
}

function sparkle(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(0, -size);
  c.quadraticCurveTo(size * .2, -size * .2, size * .8, 0);
  c.quadraticCurveTo(size * .2, size * .2, 0, size);
  c.quadraticCurveTo(-size * .2, size * .2, -size * .8, 0);
  c.quadraticCurveTo(-size * .2, -size * .2, 0, -size);
  c.strokeStyle = paper; c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = mimoPalette.gold; c.fill();
  c.restore();
}

function thought(c: CanvasRenderingContext2D, p: Pose, question = false) {
  c.save(); c.globalAlpha *= question ? p.question : p.thought;
  c.translate(83, -186 + p.emoteBob);
  if (question) {
    c.rotate(.13 + p.emoteBob * .015); c.scale(p.emotePulse, p.emotePulse);
    c.beginPath(); c.moveTo(-9, -9);
    c.bezierCurveTo(-10, -23, 13, -23, 12, -10);
    c.bezierCurveTo(12, -1, 1, -3, 1, 7);
    outlinedStroke(c, violet, 5.5);
    dot(c, 1, 17, 4.5, paper); dot(c, 1, 17, 2.8, violet);
  } else {
    dot(c, -19, 24, 3, paper); dot(c, -13, 17, 4.5, paper);
    c.beginPath(); c.ellipse(0, -4, 25, 17, -.08, 0, Math.PI * 2);
    c.fillStyle = paper; c.fill(); c.strokeStyle = '#D4C1E4'; c.lineWidth = 1.7; c.stroke();
    for (let i = 0; i < 3; i++) dot(c, -11 + i * 11, -4 + p.emoteBob * (i - 1) * .35, 2.6, violet);
  }
  c.restore();
}

function sleep(c: CanvasRenderingContext2D, p: Pose) {
  c.save(); c.globalAlpha *= p.sleep;
  for (let i = 0; i < 3; i++) {
    const phase = (p.snoreRise + i / 3) % 1;
    const motion = p.emoteMotion;
    c.save();
    c.globalAlpha *= 1 - motion + motion * Math.sin(Math.PI * phase) ** .6;
    c.translate(90 + i * 14 + phase * 9 * motion, -143 - i * 22 - phase * 17 * motion);
    c.rotate(-.12 + i * .1);
    const size = 8 + i * 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(size, 0);
    c.lineTo(0, size); c.lineTo(size, size);
    outlinedStroke(c, violet, 2.8 + i * .3);
    c.restore();
  }
  c.restore();
}

/** Original vector emotes share the mascot's warm outlines and pastel colors. */
export function drawEmotes(c: CanvasRenderingContext2D, p: Pose) {
  if (p.thought > 0) thought(c, p);
  if (p.question > 0) thought(c, p, true);
  if (p.sleep > 0) sleep(c, p);
  if (p.hearts > 0) {
    c.save(); c.globalAlpha *= p.hearts;
    heart(c, 77, -205 - p.emoteBob, 10 * p.emotePulse, -.18);
    heart(c, 99, -178 + p.emoteBob, 6.5, .22);
    heart(c, -79, -163 - p.emoteBob * .6, 5, -.25);
    c.restore();
  }
  if (p.sparkles > 0) {
    c.save(); c.globalAlpha *= p.sparkles;
    const spread = p.sparkleSpread;
    if (p.state !== 'surprised') sparkle(c, 82 + spread * 15, -175 - spread * 19 + p.emoteBob, 10 * p.emotePulse);
    sparkle(c, -79 - spread * 19, -134 - spread * 25 - p.emoteBob, 7 * p.emotePulse);
    sparkle(c, 74 + spread * 18, -98 - spread * 15, 5);
    dot(c, -87, -157 - p.emoteBob, 2.4, paper);
    c.restore();
  }
  if (p.state === 'surprised' && p.browRaise > 0) {
    c.save(); c.globalAlpha *= Math.min(1, p.browRaise);
    c.translate(78, -191); c.rotate(.16);
    c.beginPath(); c.moveTo(0, -15); c.lineTo(0, 1);
    outlinedStroke(c, '#DDA050', 5.5);
    dot(c, 0, 11, 4.4, paper); dot(c, 0, 11, 2.7, '#DDA050');
    c.restore();
  }
  if (p.anger > 0) {
    c.save(); c.globalAlpha *= p.anger; c.translate(75, -177 + p.emoteBob * .3);
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.moveTo(-10, -3); c.quadraticCurveTo(-3, -3, -3, -10); c.rotate(Math.PI / 2);
    }
    outlinedStroke(c, '#D68B87', 2.8);
    c.restore();
  }
}
