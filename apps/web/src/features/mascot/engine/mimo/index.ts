import { drawEmotes } from './emotes.ts';
import { mimoPalette } from './minimal.ts';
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
  const tip = bend * 100;
  const fur = c.createLinearGradient(-18, -45, 18, -45);
  fur.addColorStop(0, mimoPalette.fur); fur.addColorStop(.22, mimoPalette.furLight);
  fur.addColorStop(.52, mimoPalette.fur); fur.addColorStop(1, mimoPalette.furShade);
  earShape(c, -45, 18, 56, tip, fur);
  c.save();
  c.globalAlpha *= 0.3;
  stroke(c, mimoPalette.furShade, 1);
  c.restore();
  const pink = c.createLinearGradient(-10, -49, 10, -49);
  pink.addColorStop(0, mimoPalette.earPink); pink.addColorStop(.6, mimoPalette.earLight); pink.addColorStop(1, mimoPalette.earPink);
  earShape(c, -49, 10.3, 39, tip * 0.76, pink);
  c.save(); c.clip();
  softEllipse(c, -10 + tip * .35, -51, 10, 39, mimoPalette.ink, .16);
  c.restore();
  c.globalAlpha *= 0.3; ellipse(c, -9 + tip * 0.28, -57, 2.4, 23, mimoPalette.cream, -0.04);
  c.restore();
}
function arm(c: CanvasRenderingContext2D, side: -1 | 1, angle: number, curl: number, shoulderX: number, shoulderY: number, front = 0) {
  c.save();
  c.translate(side * shoulderX, shoulderY);
  c.rotate(angle);
  c.scale(side, 1);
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
  const fur = c.createRadialGradient(-4, 7, 1, 2, 15, 27);
  fur.addColorStop(0, mimoPalette.bodyLight);
  fur.addColorStop(.45, mimoPalette.body);
  fur.addColorStop(1, mimoPalette.bodyShade);
  c.beginPath();
  c.moveTo(-2, -8);
  c.bezierCurveTo(7, -9, 12, 3, ...point(9, 21));
  c.bezierCurveTo(...point(9, 31), ...point(6, 38), ...point(0, 38));
  c.bezierCurveTo(...point(-6, 38), ...point(-8, 33), ...point(-8, 24));
  c.bezierCurveTo(...point(-9, 12), -10, -6, -2, -8);
  c.closePath();
  c.fillStyle = fur;
  c.fill();

  c.globalAlpha *= .25;
  c.beginPath();
  c.moveTo(4, 0);
  c.quadraticCurveTo(7, 8, ...point(4, 17));
  stroke(c, mimoPalette.cream, 1.3);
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
  c.closePath();
  const fur = c.createLinearGradient(hip - 12, -30, foot + 17, sole);
  fur.addColorStop(0, near ? mimoPalette.bodyLight : mimoPalette.body);
  fur.addColorStop(.5, mimoPalette.body);
  fur.addColorStop(1, mimoPalette.bodyShade);
  c.fillStyle = fur;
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
  const shoulderWidth = 36 * p.scaleX;
  const hipWidth = 47 * p.scaleX;
  const fill = c.createRadialGradient(-15, chestY * .66, 3, 0, chestY * .48, 58 * Math.max(p.scaleX, p.scaleY));
  fill.addColorStop(0, mimoPalette.bodyLight);
  fill.addColorStop(0.55, mimoPalette.body);
  fill.addColorStop(1, mimoPalette.bodyShade);

  // Chest follows the shoulders, hips yield under load, and the base stays planted.
  c.beginPath();
  c.moveTo(0, chestY);
  c.bezierCurveTo(shoulderWidth, chestY, hipWidth, chestY * 0.43, hipWidth * 0.69, -21);
  const sole = 3 - p.footTuck * 2.5 - p.profile * 19;
  c.bezierCurveTo(hipWidth * 0.65, -15, 35, -10, 35, -4 - p.profile * 15);
  c.bezierCurveTo(35, sole, 25, sole, 17, sole);
  c.bezierCurveTo(9, sole, 6, -2 - p.profile * 14, 4, -6 - p.profile * 12);
  c.quadraticCurveTo(0, -10 - p.profile * 9, -4, -6 - p.profile * 12);
  c.bezierCurveTo(-6, -2 - p.profile * 14, -9, sole, -17, sole);
  c.bezierCurveTo(-25, sole, -35, sole, -35, -4 - p.profile * 15);
  c.bezierCurveTo(-35, -10, -hipWidth * 0.65, -15, -hipWidth * 0.69, -21);

  c.bezierCurveTo(-hipWidth, chestY * 0.43, -shoulderWidth, chestY, 0, chestY);
  c.fillStyle = fill;
  c.fill();
  c.save(); c.clip();
  softEllipse(c, -26 * p.scaleX, chestY * .6, 20, 35, mimoPalette.furLight, .35);
  softEllipse(c, 34 * p.scaleX, -27, 25, 45, mimoPalette.bodyShade, .4);
  c.restore();

  const belly = c.createRadialGradient(-9, chestY * .56, 2, 0, -43, 38);
  belly.addColorStop(0, mimoPalette.cream);
  belly.addColorStop(1, mimoPalette.creamShade);
  const bellyTop = chestY * 0.82;
  const bellyWidth = 28 * p.scaleX;
  c.beginPath();
  c.moveTo(0, bellyTop);
  c.bezierCurveTo(bellyWidth, bellyTop, bellyWidth * 1.2, -27, bellyWidth * 0.69, -20);
  c.bezierCurveTo(bellyWidth * 0.3, -11, -bellyWidth * 0.3, -11, -bellyWidth * 0.69, -20);
  c.bezierCurveTo(-bellyWidth * 1.2, -27, -bellyWidth, bellyTop, 0, bellyTop);
  c.fillStyle = belly;
  c.fill();
  // The head casts a soft contact shadow across the chest and belly.
  c.save();
  c.beginPath(); c.ellipse(0, chestY * .5, hipWidth * .86, -chestY * .48, 0, 0, tau); c.clip();
  softEllipse(c, p.headX + 5, -74 * p.scaleY + p.headY, 43 * p.scaleX, 15, mimoPalette.ink, .22);
  c.restore();
  c.save();
  c.globalAlpha *= 0.25 * (1 - p.profile);
  for (const side of [-1, 1]) {
    const footX = side * 24;
    c.beginPath();
    c.moveTo(footX, sole - 6);
    c.quadraticCurveTo(footX - side * 2, sole - 4, footX - side, sole - 2);
    stroke(c, mimoPalette.cream, 1.5);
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
  const center = 2 * (1 - open), arch = -7 * smile + 3 * (1 - smile) * (1 - open);
  const halfHeight = 1.5 + open * 6.8, halfWidth = 5.8 + (1 - open) * 1.1;
  c.save();
  c.globalAlpha *= x > 0 ? 1 - p.profile : 1;
  c.translate(x + p.gazeX + p.profile * (x < 0 ? 43 : 0), p.gazeY);
  c.save();
  c.globalAlpha *= 1 - Math.max(p.hearts, p.starEyes);
  c.beginPath(); c.moveTo(-halfWidth, center);
  c.bezierCurveTo(-halfWidth, center + arch - halfHeight, halfWidth, center + arch - halfHeight, halfWidth, center);
  c.bezierCurveTo(halfWidth, center + arch + halfHeight, -halfWidth, center + arch + halfHeight, -halfWidth, center);
  const iris = c.createLinearGradient(-3, -7, 4, 8);
  iris.addColorStop(0, mimoPalette.ink); iris.addColorStop(.65, mimoPalette.ink); iris.addColorStop(1, mimoPalette.bodyShade);
  c.fillStyle = iris; c.fill();
  if (open > 0.15) {
    c.save(); c.clip(); c.globalAlpha *= Math.min(1, (open - 0.15) / 0.55);
    ellipse(c, -1.8, -2.9 * open, 2, 2.2, '#FFF9F0');
    ellipse(c, 2, 2.4 * open, 0.85, 0.85, '#FFF9F0B3');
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
  c.translate(28 * p.profile, 0);
  c.scale(1 - p.profile * .25, 1);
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
    ellipse(c, 0, 25 + open * 14, 9, open * 7, mimoPalette.earPink);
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
function head(c: CanvasRenderingContext2D, p: Pose, rig: MimoRig) {
  c.save(); c.translate(p.headX, rig.headY); c.rotate(p.headTilt);
  c.scale(rig.headScaleX, 1);
  ear(c, -26 + p.profile * 16, p.leftEar, p.leftEarBend);
  ear(c, 26 - p.profile * 22, p.rightEar, p.rightEarBend);
  const fur = c.createRadialGradient(-21, -24, 4, 4, 4, 67);
  fur.addColorStop(0, mimoPalette.furLight); fur.addColorStop(.5, mimoPalette.fur);
  fur.addColorStop(.83, mimoPalette.furShade); fur.addColorStop(1, mimoPalette.bodyShade);
  c.beginPath();
  c.moveTo(0, -48);
  c.bezierCurveTo(-31, -49, -53, -29, -59, -5);
  c.bezierCurveTo(-69, 18, -47, 45, 0, 48);
  c.bezierCurveTo(47, 45, 69, 18, 59, -5);
  c.bezierCurveTo(53, -29, 31, -49, 0, -48);
  c.closePath();
  c.fillStyle = fur;
  c.fill();
  c.save(); c.clip();
  softEllipse(c, -24, -27, 35, 23, mimoPalette.cream, .42);
  softEllipse(c, 45, 15, 30, 42, mimoPalette.bodyShade, .3);
  softEllipse(c, 3, 30, 56, 22, mimoPalette.bodyShade, .28);
  c.restore();

  c.beginPath();
  c.moveTo(-59, 14);
  c.bezierCurveTo(-43, 7, -29, 17, -17, 12);
  c.bezierCurveTo(-6, 1, 6, 1, 17, 12);
  c.bezierCurveTo(29, 17, 43, 7, 59, 14);
  c.bezierCurveTo(54, 36, 33, 46, 0, 47);
  c.bezierCurveTo(-33, 46, -54, 36, -59, 14);
  const muzzle = c.createRadialGradient(-16, 18, 2, 4, 18, 54);
  muzzle.addColorStop(0, mimoPalette.cream); muzzle.addColorStop(.5, mimoPalette.cream);
  muzzle.addColorStop(1, mimoPalette.creamShade);
  c.fillStyle = muzzle;
  c.fill();

  c.beginPath();
  c.moveTo(-58, 16);
  c.bezierCurveTo(-51, 37, -30, 46, 0, 47);
  c.bezierCurveTo(30, 46, 51, 37, 58, 16);
  stroke(c, mimoPalette.creamShade, 1.6);
  if (p.profile > 0) {
    c.save(); c.globalAlpha *= p.profile;
    ellipse(c, 45, 18, 18, 13, mimoPalette.cream);
    c.restore();
  }
  c.save(); c.translate(p.faceX, p.faceY);
  c.save();
  c.globalAlpha *= Math.min(1, p.blush);
  for (const side of [-1, 1]) {
    c.save();
    if (side < 0) c.globalAlpha *= 1 - p.profile;
    const x = side * (39 - p.profile * 8);
    const cheek = c.createRadialGradient(x, 19, 1, x, 20, 13);
    cheek.addColorStop(0, mimoPalette.blush);
    cheek.addColorStop(1, '#F3A39855');
    ellipse(c, x, 20, 12.5, 7, cheek, side * 0.07);
    for (const [dx, dy, radius] of [[-4, 0, 1.25], [0, -2, 1.45], [4, 1, 1.1]]) {
      ellipse(c, x + side * dx, 20 + dy, radius, radius, '#FFF1E1B3');
    }
    c.restore();
  }
  c.restore();
  ellipse(c, -24 + p.profile * 43, -17 - p.browRaise * 3, 7, 3, mimoPalette.cream, -0.12 - p.browRaise * 0.12 + p.anger * .6);
  c.save(); c.globalAlpha *= 1 - p.profile;
  ellipse(c, 24, -17 - p.browRaise, 7, 3, mimoPalette.cream, 0.12 - p.anger * .6);
  c.restore();
  eye(c, -24, p); eye(c, 24, p);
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
export function drawMimo(c: CanvasRenderingContext2D, p: Pose, x: number, y: number, scale: number) {
  const rig = resolveMimoRig(p);
  c.save(); c.translate(x, y); c.scale(scale, scale);
  softEllipse(c, 0, 3, 52 * p.shadowScale, 8 * p.shadowScale, '#41634B', p.shadowOpacity);
  softEllipse(c, 0, 2, 31 * p.shadowScale, 3.5 * p.shadowScale, '#41634B', p.shadowOpacity * .7);
  c.translate(p.x, p.y); c.rotate(p.rotation);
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
  head(c, p, rig);
  drawEmotes(c, p); c.restore();
}
