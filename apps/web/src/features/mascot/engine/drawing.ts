import type { Pose } from './controller';
// Reference-inspired palette. Every part below is an original Canvas path;
// no bitmap, sprite, trace, pixel mask, or external drawing asset is used.
export const mimoPalette = {
  fur: '#F0BFA3', furLight: '#F7D4BC', furShade: '#DDA789',
  body: '#D69C77', bodyShade: '#C58A65', bodyLight: '#E2B18C',
  cream: '#FFF1E1', creamShade: '#F8E4CE',
  earPink: '#F39189', earLight: '#F7B0A2', blush: '#F3A398',
  ink: '#4D3027', gold: '#F4C34E', lavender: '#B67DAA',
};
const tau = Math.PI * 2;
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rotation = 0) {
  c.beginPath(); c.ellipse(x, y, rx, Math.max(0.1, ry), rotation, 0, tau); c.fillStyle = fill; c.fill();
}
function stroke(c: CanvasRenderingContext2D, color: string, width: number) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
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
  const fur = c.createLinearGradient(-18, 0, 18, -85); fur.addColorStop(0, mimoPalette.furShade); fur.addColorStop(0.4, mimoPalette.fur); fur.addColorStop(1, mimoPalette.furLight);
  earShape(c, -45, 18, 56, tip, fur);
  c.save();
  c.globalAlpha *= 0.45;
  stroke(c, mimoPalette.furShade, 1.4);
  c.restore();
  const pink = c.createLinearGradient(0, -90, 0, -8); pink.addColorStop(0, mimoPalette.earLight); pink.addColorStop(1, mimoPalette.earPink);
  earShape(c, -49, 10.3, 39, tip * 0.76, pink);
  c.globalAlpha *= 0.3; ellipse(c, -9 + tip * 0.28, -57, 2.4, 23, mimoPalette.cream, -0.04);
  c.restore();
}
function arm(c: CanvasRenderingContext2D, side: -1 | 1, angle: number, curl = 0, shoulderX = 32, shoulderY = -70) {
  c.save(); c.translate(side * shoulderX, shoulderY); c.rotate(angle);
  const fill = c.createLinearGradient(-10, 0, 10, 28); fill.addColorStop(0, mimoPalette.body); fill.addColorStop(1, mimoPalette.bodyShade);
  // Soft elbow bend follows the shoulder without rotating a rigid oval.
  const bend = Math.sin(angle) * side * 3.5 - Math.sin(curl) * 18;
  const reach = (1 - Math.cos(curl)) * 18;
  c.beginPath(); c.moveTo(0, -9);
  c.bezierCurveTo(-14, -9, -14 + bend, 25 - reach / 2, -8 + bend, 36 - reach);
  c.bezierCurveTo(-4 + bend, 44 - reach, 9 + bend, 42 - reach, 11 + bend, 31 - reach);
  c.bezierCurveTo(14 + bend, 15, 13, -9, 0, -9);
  c.fillStyle = fill; c.fill();
  c.globalAlpha *= 0.22; c.beginPath(); c.moveTo(-6, 10); c.quadraticCurveTo(-8 + bend / 2, 21, -4 + bend, 30 - reach); stroke(c, mimoPalette.cream, 2);
  c.restore();
}
function body(c: CanvasRenderingContext2D, p: Pose) {
  const chestY = -96 * p.scaleY;
  const shoulderWidth = 36 * p.scaleX;
  const hipWidth = 47 * p.scaleX;
  const fill = c.createLinearGradient(-38, chestY, 40, -5);
  fill.addColorStop(0, mimoPalette.bodyLight);
  fill.addColorStop(0.45, mimoPalette.body);
  fill.addColorStop(1, mimoPalette.bodyShade);

  // Chest follows the shoulders, hips yield under load, and the base stays planted.
  c.beginPath();
  c.moveTo(0, chestY);
  c.bezierCurveTo(shoulderWidth, chestY, hipWidth, chestY * 0.43, hipWidth * 0.69, -21);
  const sole = 3 - p.footTuck * 2.5;
  c.bezierCurveTo(hipWidth * 0.65, -15, 35, -10, 35, -4);
  c.bezierCurveTo(35, sole, 25, sole, 17, sole);
  c.bezierCurveTo(9, sole, 6, -2, 4, -6);
  c.quadraticCurveTo(0, -10, -4, -6);
  c.bezierCurveTo(-6, -2, -9, sole, -17, sole);
  c.bezierCurveTo(-25, sole, -35, sole, -35, -4);
  c.bezierCurveTo(-35, -10, -hipWidth * 0.65, -15, -hipWidth * 0.69, -21);

  c.bezierCurveTo(-hipWidth, chestY * 0.43, -shoulderWidth, chestY, 0, chestY);
  c.fillStyle = fill;
  c.fill();

  const belly = c.createLinearGradient(0, chestY * 0.8, 0, -15);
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
  c.save();
  c.globalAlpha *= 0.25;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 24, sole - 6);
    c.quadraticCurveTo(side * 22, sole - 4, side * 23, sole - 2);
    stroke(c, mimoPalette.cream, 1.5);
  }
  c.restore();
}
function eye(c: CanvasRenderingContext2D, x: number, p: Pose) {
  // A single deforming outline, rather than two eyes crossfading. The upper
  // and lower lids converge into a smiling arc or a relaxed closed lid.
  const smile = Math.max(0, Math.min(1, p.eyeSmile));
  const open = Math.max(0, Math.min(1.1, p.eyeOpen)) * (1 - smile);
  const center = 2 * (1 - open), arch = -7 * smile + 3 * (1 - smile) * (1 - open);
  const halfHeight = 1.5 + open * 6.8, halfWidth = 5.8 + (1 - open) * 1.1;
  c.save(); c.translate(x + p.gazeX, p.gazeY);
  c.beginPath(); c.moveTo(-halfWidth, center);
  c.bezierCurveTo(-halfWidth, center + arch - halfHeight, halfWidth, center + arch - halfHeight, halfWidth, center);
  c.bezierCurveTo(halfWidth, center + arch + halfHeight, -halfWidth, center + arch + halfHeight, -halfWidth, center);
  c.fillStyle = mimoPalette.ink; c.fill();
  if (open > 0.15) {
    c.save(); c.clip(); c.globalAlpha *= Math.min(1, (open - 0.15) / 0.55);
    ellipse(c, -1.8, -2.9 * open, 2, 2.2, '#FFF9F0');
    ellipse(c, 2, 2.4 * open, 0.85, 0.85, '#FFF9F0B3');
    c.restore();
  }
  c.restore();
}
function mouth(c: CanvasRenderingContext2D, p: Pose) {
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
  if (open > 0.001) {
    c.save();
    c.beginPath(); c.moveTo(-11, 21); c.quadraticCurveTo(0, 26, 11, 21); c.bezierCurveTo(10, 21 + 25 * open, -10, 21 + 25 * open, -11, 21); c.closePath();
    c.fillStyle = mimoPalette.ink; c.fill(); c.clip();
    ellipse(c, 0, 25 + open * 14, 9, open * 7, mimoPalette.earPink);
    c.restore();
  }
  c.beginPath(); c.moveTo(-11, 21); c.quadraticCurveTo(-6, 21 + p.mouthSmile * 8, 0, 21); c.quadraticCurveTo(6, 21 + p.mouthSmile * 8, 11, 21); stroke(c, mimoPalette.ink, 3);
}
function head(c: CanvasRenderingContext2D, p: Pose) {
  c.save(); c.translate(p.headX, -122 + p.headY - 84 * (p.scaleY - 1)); c.rotate(p.headTilt);
  ear(c, -26, p.leftEar, p.leftEarBend); ear(c, 26, p.rightEar, p.rightEarBend);
  const fur = c.createRadialGradient(-10, -22, 2, 0, 0, 72); fur.addColorStop(0, mimoPalette.furLight); fur.addColorStop(0.75, mimoPalette.fur); fur.addColorStop(1, mimoPalette.furShade);
  c.beginPath();
  c.moveTo(0, -48);
  c.bezierCurveTo(-31, -49, -53, -29, -59, -5);
  c.bezierCurveTo(-69, 18, -47, 45, 0, 48);
  c.bezierCurveTo(47, 45, 69, 18, 59, -5);
  c.bezierCurveTo(53, -29, 31, -49, 0, -48);
  c.closePath();
  c.fillStyle = fur;
  c.fill();

  c.beginPath();
  c.moveTo(-59, 14);
  c.bezierCurveTo(-43, 7, -29, 17, -17, 12);
  c.bezierCurveTo(-6, 1, 6, 1, 17, 12);
  c.bezierCurveTo(29, 17, 43, 7, 59, 14);
  c.bezierCurveTo(54, 36, 33, 46, 0, 47);
  c.bezierCurveTo(-33, 46, -54, 36, -59, 14);
  c.fillStyle = mimoPalette.cream;
  c.fill();

  c.beginPath();
  c.moveTo(-58, 16);
  c.bezierCurveTo(-51, 37, -30, 46, 0, 47);
  c.bezierCurveTo(30, 46, 51, 37, 58, 16);
  stroke(c, mimoPalette.creamShade, 1.6);
  c.save(); c.translate(p.faceX, p.faceY);
  c.save();
  c.globalAlpha *= Math.min(1, p.blush);
  for (const side of [-1, 1]) {
    const x = side * 39;
    const cheek = c.createRadialGradient(x, 19, 1, x, 20, 13);
    cheek.addColorStop(0, mimoPalette.blush);
    cheek.addColorStop(1, '#F3A39855');
    ellipse(c, x, 20, 12.5, 7, cheek, side * 0.07);
    for (const [dx, dy, radius] of [[-4, 0, 1.25], [0, -2, 1.45], [4, 1, 1.1]]) {
      ellipse(c, x + side * dx, 20 + dy, radius, radius, '#FFF1E1B3');
    }
  }
  c.restore();
  ellipse(c, -24, -17 - p.browRaise * 3, 7, 3, mimoPalette.cream, -0.12 - p.browRaise * 0.12);
  ellipse(c, 24, -17 - p.browRaise, 7, 3, mimoPalette.cream, 0.12);
  eye(c, -24, p); eye(c, 24, p);
  if (p.browConcern > 0) { c.save(); c.globalAlpha *= p.browConcern * 0.8; c.beginPath(); c.moveTo(-32, -12); c.quadraticCurveTo(-24, -13, -18, -18); c.moveTo(32, -12); c.quadraticCurveTo(24, -13, 18, -18); stroke(c, '#98654C', 2.8); c.restore(); }
  mouth(c, p);
  c.restore(); c.restore();
}
function spark(c: CanvasRenderingContext2D, x: number, y: number, size: number, amount: number) {
  c.save(); c.globalAlpha *= amount; c.translate(x, y); c.fillStyle = mimoPalette.gold;
  c.beginPath(); c.moveTo(0, -size); c.quadraticCurveTo(1, -1, size, 0); c.quadraticCurveTo(1, 1, 0, size); c.quadraticCurveTo(-1, 1, -size, 0); c.quadraticCurveTo(-1, -1, 0, -size); c.fill(); c.restore();
}
function details(c: CanvasRenderingContext2D, p: Pose) {
  if (p.sparkles > 0) {
    const spread = p.sparkleSpread;
    spark(c, 82 + spread * 15, -175 - spread * 19, 9, p.sparkles);
    spark(c, -79 - spread * 19, -134 - spread * 25, 6, p.sparkles);
    spark(c, 74 + spread * 18, -98 - spread * 15, 5, p.sparkles * (1 - spread * 0.45));
  }
  if (p.thought > 0) { c.save(); c.globalAlpha *= p.thought; c.beginPath(); c.moveTo(72, -178); c.bezierCurveTo(70, -193, 94, -193, 92, -178); c.bezierCurveTo(92, -170, 82, -172, 82, -163); stroke(c, mimoPalette.lavender, 5); ellipse(c, 82, -154, 2.5, 2.5, mimoPalette.lavender); c.restore(); }
  if (p.sleep > 0) { c.save(); c.globalAlpha *= p.sleep; for (const [x, y, s] of [[71, -145, 9], [87, -170, 12]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x + s, y + s); stroke(c, mimoPalette.lavender, 2.5); } c.restore(); }
}
/** Draw one complete vector character in a fixed, feet-anchored coordinate rig. */
export function drawMimo(c: CanvasRenderingContext2D, p: Pose, width: number, height: number) {
  const scale = height * 0.84 / 270;
  c.save(); c.translate(width / 2, height * 0.91); c.scale(scale, scale);
  ellipse(c, 0, 2, 44 * p.shadowScale, 5 * p.shadowScale, `rgba(65,99,75,${p.shadowOpacity})`);
  c.translate(p.x, p.y); c.rotate(p.rotation);
  body(c, p);
  const shoulderX = 32 * p.scaleX;
  const shoulderY = -70 * p.scaleY;
  arm(c, -1, p.leftArm, 0, shoulderX, shoulderY);
  arm(c, 1, p.rightArm, p.rightPawCurl, shoulderX, shoulderY);
  head(c, p);
  details(c, p); c.restore();
}
