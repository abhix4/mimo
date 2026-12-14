import type { Accessory } from '@wishper/contracts';
import { drawEmotes } from './emotes.ts';
import { mimoGeometry, mimoPalette } from './minimal.ts';
import { resolveMimoRig, type MimoRig, type Pose } from './rig.ts';

// All character artwork is drawn from original Canvas paths.
const tau = Math.PI * 2;
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rotation = 0) {
  c.beginPath(); c.ellipse(x, y, rx, Math.max(0.1, ry), rotation, 0, tau); c.fillStyle = fill; c.fill();
}
function stroke(c: CanvasRenderingContext2D, color: string, width: number) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
/** Feathered light/shadow in local rig coordinates; no blur filters or bitmaps. */
function softEllipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha *= opacity;
  const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, color); fill.addColorStop(.35, `${color}C0`); fill.addColorStop(1, `${color}00`);
  ellipse(c, 0, 0, 1, 1, fill); c.restore();
}
function earShape(c: CanvasRenderingContext2D, centerY: number, rx: number, ry: number, tip: number, fill: string | CanvasGradient) {
  // Four ellipse-like Bézier segments keep the resting silhouette unchanged,
  // while the upper control points let the tip flex behind the ear root.
  const k = 0.55228475, top = centerY - ry, bottom = centerY + ry;
  c.beginPath(); c.moveTo(0, bottom);
  c.bezierCurveTo(-rx * k, bottom, -rx, centerY + ry * k, -rx, centerY);
  c.bezierCurveTo(-rx, centerY - ry * k, -rx * k + tip, top, tip, top);
  c.bezierCurveTo(rx * k + tip, top, rx + tip * 0.35, centerY - ry * k, rx, centerY);
  c.bezierCurveTo(rx, centerY + ry * k, rx * k, bottom, 0, bottom);
  c.fillStyle = fill; c.fill();
}
function ear(c: CanvasRenderingContext2D, x: number, angle: number, bend: number) {
  c.save(); c.translate(x, -33); c.rotate(angle);
  const tip = bend * 80;
  const fur = c.createLinearGradient(-22, 0, 22, 0);
  fur.addColorStop(0, mimoPalette.furLight);
  fur.addColorStop(1, mimoPalette.fur);
  earShape(c, -44, 21, 47, tip, fur);
  const pink = c.createLinearGradient(0, -72, 0, -16);
  pink.addColorStop(0, mimoPalette.earPink);
  pink.addColorStop(1, mimoPalette.earLight);
  earShape(c, -40, 12, 35, tip * .76, pink);
  c.restore();
}
function arm(c: CanvasRenderingContext2D, side: -1 | 1, angle: number, curl: number, shoulderX: number, shoulderY: number, front = 0) {
  c.save();
  c.translate(side * shoulderX, shoulderY);
  c.rotate(angle);
  c.scale(side, 1.08);
  if (front > 0) {
    // Reveal the tip first as the paw comes forward, leaving the root tucked in.
    c.beginPath();
    c.rect(-50, 5 + (1 - front) * 40, 100, 50);
    c.clip();
  }

  // Bend the tapered outline around a short arc instead of hinging the tip.
  const bendStart = 10, bendLength = 19;
  const bend = side * curl;
  const point = (x: number, y: number): [number, number] => {
    if (y <= bendStart || Math.abs(bend) < .001) return [x, y];
    const distance = Math.min(y - bendStart, bendLength);
    const angle = bend * distance / bendLength;
    const radius = bendLength / bend;
    const tail = y - bendStart - distance;
    return [
      x * Math.cos(angle) - radius * (1 - Math.cos(angle)) - tail * Math.sin(angle),
      bendStart + radius * Math.sin(angle) + tail * Math.cos(angle) + x * Math.sin(angle),
    ];
  };
  c.beginPath();
  c.moveTo(-2, -8);
  c.bezierCurveTo(8, -9, 13, 7, ...point(10, 21));
  c.bezierCurveTo(...point(10, 31), ...point(7, 38), ...point(0, 38));
  c.bezierCurveTo(...point(-7, 38), ...point(-10, 33), ...point(-10, 24));
  c.bezierCurveTo(...point(-9, 12), -10, -6, -2, -8);
  c.closePath();
  const armFur = c.createLinearGradient(-9, 0, 8, 0);
  armFur.addColorStop(0, '#AF674B');
  armFur.addColorStop(.7, mimoPalette.body);
  c.fillStyle = armFur; c.fill();
  c.restore();
}
function profileLeg(c: CanvasRenderingContext2D, stride: number, lift: number, near: boolean, amount: number) {
  const hip = near ? -6 : 6;
  const foot = stride + (near ? -3 : 3);
  const sole = 3 - lift;
  const knee = hip * .55 + foot * .45;
  c.save();
  c.globalAlpha *= amount;
  c.beginPath();
  c.moveTo(hip - 12, -33);
  c.bezierCurveTo(hip - 16, -21, knee - 11, sole - 9, foot - 9, sole - 4);
  c.quadraticCurveTo(foot - 8, sole, foot + 2, sole);
  c.bezierCurveTo(foot + 23, sole + 2, foot + 19, sole - 8, foot + 9, sole - 9);
  c.quadraticCurveTo(knee + 9, sole - 14, hip + 12, -32);
  c.quadraticCurveTo(hip, -49, hip - 12, -33);
  c.closePath();
  c.fillStyle = near ? mimoPalette.bodyLight : mimoPalette.body;
  c.fill();
  if (near) {
    c.beginPath();
    c.moveTo(foot + 9, sole - 5);
    c.quadraticCurveTo(foot + 11, sole - 4, foot + 11, sole - 2);
    stroke(c, mimoPalette.furLight, 1.4);
  }
  c.restore();
}
function body(c: CanvasRenderingContext2D, p: Pose) {
  const chestY = -96 * p.scaleY;
  const sole = -p.footTuck * 2.5 - p.profile * 18;
  const hip = 39 * p.scaleX;
  const heel = 31 - p.profile * 11;
  // Taper the hips into two short legs with a small gap above the toes.
  c.beginPath();
  c.moveTo(0, chestY);
  c.bezierCurveTo(30, chestY, hip, -64, hip, -43);
  c.bezierCurveTo(hip, -24, heel, sole - 15, heel, sole - 7);
  c.quadraticCurveTo(18, sole, 5, sole - 5);
  c.lineTo(5, sole - 12);
  c.quadraticCurveTo(0, sole - 21, -5, sole - 12);
  c.lineTo(-5, sole - 5);
  c.quadraticCurveTo(-18, sole, -heel, sole - 7);
  c.bezierCurveTo(-heel, sole - 15, -hip, -24, -hip, -43);
  c.bezierCurveTo(-hip, -64, -30, chestY, 0, chestY);
  const coat = c.createRadialGradient(-5, -50, 11, 0, -48, 48);
  coat.addColorStop(0, mimoPalette.bodyLight);
  coat.addColorStop(.8, mimoPalette.body);
  coat.addColorStop(1, mimoPalette.bodyShade);
  c.fillStyle = coat; c.fill();
  c.save(); c.clip();
  ellipse(c, p.profile * 20, chestY * .5, (26 - p.profile * 15) * p.scaleX, 26 * p.scaleY, mimoPalette.creamShade);
  softEllipse(c, p.headX, -80 * p.scaleY + p.headY, 42, 10, mimoPalette.ink, .15);
  c.restore();
  c.save();
  c.globalAlpha *= 1 - p.profile;
  for (const side of [-1, 1]) {
    const footX = side * 20;
    ellipse(c, footX, sole - 5, 14.5, 5.5, mimoPalette.fur);
    for (const dx of [1, 6]) {
      ellipse(c, footX + side * dx, sole - 3, .8, 2, mimoPalette.furShade, side * .22);
    }
  }
  c.restore();
}
function heart(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save(); c.translate(x, y); c.scale(size, size);
  c.beginPath(); c.moveTo(0, .85);
  c.bezierCurveTo(-2, -.28, -1.06, -1.55, 0, -.57);
  c.bezierCurveTo(1.06, -1.55, 2, -.28, 0, .85);
  c.fillStyle = '#D95D72'; c.fill(); c.restore();
}
function eye(c: CanvasRenderingContext2D, x: number, p: Pose) {
  // A single deforming outline, rather than two eyes crossfading. The upper
  // and lower lids converge into a smiling arc or a relaxed closed lid.
  const smile = Math.min(1, p.eyeSmile + (x > 0 ? p.wink : 0));
  const open = Math.max(0, Math.min(1.1, p.eyeOpen)) * (1 - smile);
  const center = 2 * (1 - open), arch = -10 * smile + 3 * (1 - smile) * (1 - open);
  const halfHeight = 2.8 + open * 11.5, halfWidth = 9.2;
  c.save();
  c.globalAlpha *= x > 0 ? 1 - p.profile : 1;
  c.translate(x + p.gazeX + p.profile * (x < 0 ? 43 : 0), p.gazeY);
  c.save();
  c.globalAlpha *= 1 - Math.max(p.hearts, p.starEyes);
  c.beginPath(); c.moveTo(-halfWidth, center);
  c.bezierCurveTo(-halfWidth, center + arch - halfHeight, halfWidth, center + arch - halfHeight, halfWidth, center);
  c.bezierCurveTo(halfWidth, center + arch + halfHeight, -halfWidth, center + arch + halfHeight, -halfWidth, center);
  const iris = c.createLinearGradient(-3, -7, 4, 8);
  iris.addColorStop(0, mimoPalette.ink); iris.addColorStop(.55, '#593529'); iris.addColorStop(1, '#AF6942');
  c.fillStyle = iris; c.fill();
  if (open > 0.15) {
    c.save(); c.clip(); c.globalAlpha *= Math.min(1, (open - 0.15) / 0.55);
    ellipse(c, -3, -4.4 * open, 2.8, 2.9, '#FFF9F0');
    ellipse(c, 3.5, 3.5 * open, 1.2, 1.2, '#FFF9F0B3');
    c.restore();
  }
  c.restore();
  if (p.hearts > 0) {
    c.save(); c.globalAlpha *= p.hearts; heart(c, 0, 0, 6); c.restore();
  }
  if (p.starEyes > 0) {
    c.save(); c.globalAlpha *= p.starEyes;
    ellipse(c, 0, 0, 7, 8, mimoPalette.ink);
    spark(c, 0, 0, 5.5, 1); c.restore();
  }
  c.restore();
}
function mouth(c: CanvasRenderingContext2D, p: Pose) {
  c.save();
  c.translate(45 * p.profile, 3);
  c.scale(1 - p.profile * .2, .97);
  c.save();
  c.translate(0, -p.noseTwitch * 1.5);
  c.beginPath(); c.moveTo(-5.5, 10);
  c.quadraticCurveTo(0, 6, 5.5, 10);
  c.quadraticCurveTo(6.5, 13.5, 0, 16);
  c.quadraticCurveTo(-6.5, 13.5, -5.5, 10);
  c.fillStyle = mimoPalette.ink; c.fill();
  ellipse(c, -1.4, 10.1, 1.5, 0.7, '#FFF1E170');
  c.restore();
  c.beginPath(); c.moveTo(0, 15 - p.noseTwitch * 1.5); c.lineTo(0, 21);
  stroke(c, mimoPalette.ink, 2.6);
  const open = Math.max(0, p.mouthOpen);
  c.save();
  c.globalAlpha *= 1 - p.roundMouth;
  if (open > 0.001) {
    c.save();
    c.beginPath(); c.moveTo(-11, 21); c.quadraticCurveTo(0, 26, 11, 21); c.bezierCurveTo(10, 21 + 25 * open, -10, 21 + 25 * open, -11, 21); c.closePath();
    c.fillStyle = mimoPalette.ink; c.fill(); c.clip();
    ellipse(c, 0, 23 + open * 13, 9, open * 8, mimoPalette.earPink);
    c.restore();
  }
  c.beginPath(); c.moveTo(-11, 21); c.quadraticCurveTo(-6, 21 + p.mouthSmile * 8, 0, 21); c.quadraticCurveTo(6, 21 + p.mouthSmile * 8, 11, 21); stroke(c, mimoPalette.ink, 3);
  c.restore();
  if (p.roundMouth > 0) {
    c.globalAlpha *= p.roundMouth;
    ellipse(c, 0, 23, 3 + open * 5, 2 + open * 7, mimoPalette.ink);
  }
  c.restore();
}
function head(c: CanvasRenderingContext2D, p: Pose, rig: MimoRig, accessory: Accessory | null) {
  c.save(); c.translate(p.headX, rig.headY); c.rotate(p.headTilt);
  c.scale(rig.headScaleX * mimoGeometry.head.scale, mimoGeometry.head.scale);
  ear(c, -16 + p.profile * 9, p.leftEar - .14 * (1 - p.profile), p.leftEarBend);
  ear(c, 16 - p.profile * 12, p.rightEar + .14 * (1 - p.profile), p.rightEarBend);
  const fur = c.createRadialGradient(-14, -30, 5, 0, -6, 68);
  fur.addColorStop(0, mimoPalette.furLight);
  fur.addColorStop(1, mimoPalette.fur);
  c.beginPath();
  c.moveTo(0, -61);
  c.bezierCurveTo(-40, -61, -60, -29, -70, 1);
  c.bezierCurveTo(-83, 45, -40, 55, 0, 55);
  c.bezierCurveTo(40, 55, 83, 45, 70, 1);
  c.bezierCurveTo(60, -29, 40, -61, 0, -61);
  c.fillStyle = fur; c.fill();
  c.save(); c.clip();
  for (const side of [-1, 1]) {
    ellipse(c, side * 33, 39, 46, 33, mimoPalette.creamShade);
  }
  c.restore();
  ellipse(c, 45 * p.profile + p.faceX, 22 + p.faceY, 23 - 5 * p.profile, 18, mimoPalette.cream);
  if (accessory) drawAccessory(c, accessory, p);
  c.save(); c.translate(p.faceX, p.faceY);
  c.save();
  c.globalAlpha *= Math.min(1, p.blush);
  for (const side of [-1, 1]) {
    c.save();
    if (side < 0) c.globalAlpha *= 1 - p.profile;
    const x = side * 40 - p.profile * 44;
    ellipse(c, x, 17, 11, 7, mimoPalette.blush, side * .07);
    c.restore();
  }
  c.restore();
  c.save(); c.globalAlpha *= 1 - p.browConcern;
  ellipse(c, -27 + p.profile * 43, -19 - p.browRaise * 3, 5.5, 3.4, mimoPalette.cream, -0.12 - p.browRaise * 0.12 + p.anger * .6);
  c.save(); c.globalAlpha *= 1 - p.profile;
  ellipse(c, 27, -19 - p.browRaise, 5.5, 3.4, mimoPalette.cream, 0.12 - p.anger * .6);
  c.restore(); c.restore();
  eye(c, -27, p); eye(c, 27, p);
  if (p.browConcern > 0) { c.save(); c.globalAlpha *= p.browConcern * 0.8; c.beginPath(); c.moveTo(-32, -12); c.quadraticCurveTo(-24, -13, -18, -18); c.moveTo(32, -12); c.quadraticCurveTo(24, -13, 18, -18); stroke(c, '#98654C', 2.8); c.restore(); }
  mouth(c, p);
  if (p.tears > 0) {
    c.save(); c.globalAlpha *= p.tears;
    for (const side of [-1, 1]) {
      const x = side * 29;
      c.beginPath(); c.moveTo(x, 8);
      c.bezierCurveTo(x, 15, x + side * 11, 21, x + side * 7, 27);
      c.bezierCurveTo(x + side * 2, 33, x - side * 7, 23, x, 8);
      c.fillStyle = '#6FB9D5'; c.fill();
    }
    c.restore();
  }
  c.restore(); c.restore();
}
function spark(c: CanvasRenderingContext2D, x: number, y: number, size: number, amount: number) {
  c.save(); c.globalAlpha *= amount; c.translate(x, y); c.fillStyle = mimoPalette.gold;
  c.beginPath(); c.moveTo(0, -size); c.quadraticCurveTo(1, -1, size, 0); c.quadraticCurveTo(1, 1, 0, size); c.quadraticCurveTo(-1, 1, -size, 0); c.quadraticCurveTo(-1, -1, 0, -size); c.fill(); c.restore();
}
/** Draw one complete vector character in a fixed, feet-anchored coordinate rig. */
export function drawMimo(c: CanvasRenderingContext2D, p: Pose, x: number, y: number, scale: number, accessory: Accessory | null = null) {
  const rig = resolveMimoRig(p);
  c.save(); c.translate(x, y); c.scale(scale, scale);
  softEllipse(c, 0, 3, 52 * p.shadowScale, 8 * p.shadowScale, '#41634B', p.shadowOpacity);
  softEllipse(c, 0, 2, 31 * p.shadowScale, 3.5 * p.shadowScale, '#41634B', p.shadowOpacity * .7);
  c.translate(p.x, p.y); c.rotate(p.rotation);
  c.save(); c.scale(mimoGeometry.bodyScale, mimoGeometry.bodyScale);
  if (p.profile > 0) {
    c.save(); c.globalAlpha *= p.profile;
    const tail = c.createRadialGradient(-45, -33, 1, -40, -28, 14);
    tail.addColorStop(0, mimoPalette.cream); tail.addColorStop(.6, mimoPalette.creamShade); tail.addColorStop(1, mimoPalette.furShade);
    ellipse(c, -41, -29, 12, 11, tail);
    c.restore();
    profileLeg(c, -p.stride, p.leftFootLift, false, p.profile);
  }
  const { leftShoulderX, rightShoulderX, shoulderY } = rig;
  arm(c, -1, p.leftArm, p.leftPawCurl, leftShoulderX, shoulderY);
  if (p.profile < 1) {
    c.save();
    c.globalAlpha *= 1 - p.profile;
    arm(c, 1, p.rightArm, p.rightPawCurl, rightShoulderX, shoulderY);
    c.restore();
  }
  c.save();
  c.scale(rig.torsoScaleX, 1);
  body(c, p);
  c.restore();
  if (p.profile > 0) profileLeg(c, p.stride, p.rightFootLift, true, p.profile);
  if (p.leftPawFront > 0) {
    arm(c, -1, p.leftArm, p.leftPawCurl, leftShoulderX, shoulderY, p.leftPawFront);
  }
  const rightFront = Math.max(p.profile, p.rightPawFront);
  if (rightFront > 0) {
    arm(c, 1, p.rightArm, p.rightPawCurl, rightShoulderX, shoulderY, rightFront);
  }
  c.restore();
  head(c, p, rig, accessory);
  drawEmotes(c, p); c.restore();
}

function drawAccessory(c: CanvasRenderingContext2D, item: Accessory, p: Pose) {
  c.save();
  if (item === 'crown') {
    c.translate(0, -55);
    softEllipse(c, 0, 2, 25, 6, '#874C24', .32);
    c.beginPath();
    c.moveTo(-18, 0); c.lineTo(-23, -22); c.lineTo(-10, -13);
    c.lineTo(0, -29); c.lineTo(10, -13); c.lineTo(23, -22);
    c.lineTo(18, 0); c.quadraticCurveTo(0, 5, -18, 0);
    c.fillStyle = '#FFD359'; c.fill(); stroke(c, '#C47B28', 2);
    for (const side of [-1, 0, 1]) {
      ellipse(c, side * 23, side ? -22 : -29, 3.5, 3.5, '#FFED99');
      stroke(c, '#C47B28', 1.5);
    }
    ellipse(c, 0, -8, 4, 5, '#FA7875');
    ellipse(c, -1, -10, 1.5, 1.5, '#FFF6E1');
  } else {
    c.translate(-37 + p.profile * 25, -48);
    c.rotate(p.leftEar * .45 - .2);
    softEllipse(c, 0, 4, 23, 14, '#803D24', .28);
    if (item === 'bow') {
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1);
        c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(22, -21, 24, -13, 23, 6);
        c.quadraticCurveTo(22, 19, 0, 3);
        c.fillStyle = '#FA8092'; c.fill(); stroke(c, '#BB485C', 2);
        ellipse(c, 10, 0, 6, 2, '#D95672', -.2);
        c.restore();
      }
      ellipse(c, 0, 0, 7, 8, '#FFB0B1'); stroke(c, '#BB485C', 2);
    } else {
      ellipse(c, 15, -3, 13, 6, '#74A861', -.6);
      for (let petal = 0; petal < 7; petal++) {
        ellipse(c, 0, -10, 6.5, 9, '#FFFEF4');
        c.rotate(tau / 7);
      }
      ellipse(c, 0, 0, 8, 8, '#F0A333');
      ellipse(c, 0, -1, 7, 6, '#FFD65C');
      ellipse(c, -2, -3, 2, 1.5, '#FFF7AE');
    }
  }
  c.restore();
}
