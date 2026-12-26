import { mimoGeometry } from './minimal.ts';
import type { MimoRig, Pose } from './rig.ts';

const mix = (a: number, b: number, weight: number) => a + (b - a) * weight;
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const sinc = (x: number) => Math.abs(x) < .001 ? 1 : Math.sin(x) / x;
const { arm, head, bodyScale } = mimoGeometry;

// Face anchors store the angle multiplied by the reach weight. For a
// cheek-to-chin handoff, unwrap the turn at the planted end of the gesture
// so the wrist can travel past vertical without rotating through the belly.
export function blendTouchAngle(previous: Pose, next: Pose, pose: Pose, ease: number) {
  const from = previous.leftPawFront + previous.cheekPress;
  const to = next.leftPawFront + next.cheekPress;
  const angle = pose.leftTouchAngle;
  if (previous.leftTouchAngle * next.leftTouchAngle >= 0) return angle;
  const turn = Math.sign(previous.leftTouchAngle) * Math.PI * 2;
  if (from === 1 && to === 1) {
    // Also keep the shorter route back to rest if this move is interrupted.
    return angle + turn * (pose.leftArm * turn < 0 ? ease - 1 : ease);
  }
  if (from === 1 || from <= arm.contactStart) return angle - turn * from * (1 - ease);
  return to === 1 ? angle + turn * ease : angle;
}

/**
 * Work in mirrored body space, with positive angles pointing out from the belly.
 * The arm bends along an arc. Its chord shortens as the elbow folds, while the
 * paw can turn independently at the wrist.
 */
export function resolvePaw(p: Pose, rig: MimoRig, side: 'L' | 'R') {
  const left = side === 'L';
  const sign = left ? -1 : 1;
  const aim = left ? p.leftArm : -p.rightArm;
  const elbow = left ? p.leftElbow : p.rightElbow;
  const curl = left ? p.leftPawCurl : -p.rightPawCurl;
  const press = p.cheekPress;
  const chin = left ? p.thought : 0;
  const listen = Math.max(0, (left ? p.leftPawFront : p.rightPawFront) - chin);
  const wave = left ? 0 : p.wave;
  const lift = press + listen + chin;
  // When the paw travels from cheek to chin, drop the elbow underneath it
  // instead of swinging the whole arm down and back up.
  const across = 4 * chin * (listen + press);
  const shoulderX = (left ? rig.leftShoulderX : rig.rightShoulderX) - 2 + 4 * wave + 2 * chin;
  const shoulderY = rig.shoulderY + 3 + 9 * press + 15 * chin + 7 * listen + 11 * across;
  const chord = arm.length * sinc(elbow / 2);
  let angle = aim + elbow / 2 + curl * .72;
  let x = shoulderX + Math.sin(aim) * chord;
  let y = shoulderY + Math.cos(aim) * chord;

  // Keep the fingers planted on the moving face. The elbow takes up the
  // difference as the head tilts or the body compresses on landing.
  const contact = smooth((lift - arm.contactStart) / (1 - arm.contactStart));
  if (contact > 0) {
    const tilt = sign * p.headTilt;
    const scale = head.scale / bodyScale;
    const px = (2 * chin + 69 * listen + 46 * press) / lift;
    const py = (46 * chin + 16 * listen + 18 * press) / lift + 6 * across;
    const tipX = sign * p.headX / bodyScale + scale * (px * Math.cos(tilt) - py * Math.sin(tilt));
    const tipY = rig.headY / bodyScale + scale * (py * Math.cos(tilt) + px * Math.sin(tilt));
    const touch = (left ? p.leftTouchAngle / lift : arm.cheekAngle) - tilt;
    angle = mix(angle, touch, contact);
    x = mix(x, tipX - Math.sin(touch) * arm.tip, contact);
    y = mix(y, tipY - Math.cos(touch) * arm.tip, contact);
  }

  const open = (1 - contact) * Math.max(wave, smooth((aim - .9) / .7));
  return { x, y, angle, elbow, curl, sign, shoulderX, shoulderY, contact, lift, open };
}

type Paw = ReturnType<typeof resolvePaw>;

/**
 * Complete the open paw contour in wrist space. The two rails have independent
 * lengths, so the outside sweeps around the bend and the inside creases gently.
 */
export function armContour(paw: Paw) {
  const { x, y, angle, shoulderX, shoulderY, elbow } = paw;
  const dx = x - shoulderX, dy = y - shoulderY;
  const length = Math.hypot(dx, dy);
  const heading = Math.atan2(dx, dy) - angle;
  const root = heading - elbow / 2;
  // Cubic arc handles get longer on the outside of the elbow. A lower
  // bound keeps the inside edge smooth even in the tight chin pose.
  const point = (x: number, y: number) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  const rail = (side: number) => {
    const handle = Math.max(2.4, (length - side * 18 * Math.sin(elbow / 2)) / (3 * Math.cos(elbow / 4) ** 2));
    const atShoulder = (along: number) => point(
      -length * Math.sin(heading) + side * 9.5 * Math.cos(root) + along * Math.sin(root),
      -length * Math.cos(heading) - side * 9.5 * Math.sin(root) + along * Math.cos(root),
    );
    return { join: atShoulder(handle), base: atShoulder(0), cap: atShoulder(-10), handle: Math.round(handle * 100) / 100 };
  };
  const a = rail(-1), b = rail(1);
  return `C-8.5 ${-a.handle} ${a.join} ${a.base} C${a.cap} ${b.cap} ${b.base} C${b.join} 8.5 ${-b.handle} 8.5 0Z`;
}
