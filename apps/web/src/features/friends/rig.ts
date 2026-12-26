import type { FriendId } from '@wishper/contracts';
import { degrees, type Layers } from '../mascot/engine/mimo/layers.ts';
import type { Pose } from '../mascot/engine/mimo/rig.ts';

// Both illustrations share these two landmarks in their 200-unit viewBox.
const floor = 183;
const chin = 119;

export function positionFriend(move: Layers['move'], friend: FriendId, p: Pose) {
  const cx = friend === 'pip' ? 100 : 93;
  const lift = p.y * (friend === 'pip' ? 1.34 : .86);
  // Compress the torso around the feet. The head follows the neckline
  // without inheriting the torso's scale, even at the bottom of a landing.
  const headY = p.headY + (floor - chin) * (1 - p.scaleY);
  move('motion', `translate(${p.x} ${lift})`);
  move('torso', `translate(${cx} ${floor}) scale(${p.scaleX} ${p.scaleY}) translate(${-cx} ${-floor})`);
  move('head', `translate(${p.headX} ${headY}) rotate(${degrees(p.headTilt)} ${cx} 88)`);

  if (friend === 'pip') {
    const y = floor - 6 * p.footTuck;
    move('foot-L', `translate(82 ${y}) rotate(${16 * p.footTuck}) scale(-1 1)`);
    move('foot-R', `translate(118 ${y}) rotate(${-16 * p.footTuck})`);
  } else {
    // Follow the end of the forearm, then turn the mitten around its heel.
    const wave = p.leftPawFront;
    const wristX = cx - (17 + 36 * wave) * p.scaleX;
    const wristY = floor - (8.5 + 68.5 * wave) * p.scaleY;
    move('paw', `translate(${wristX} ${wristY}) scale(.85) rotate(${degrees(p.leftPawCurl) * wave} 0 9)`);
  }

  return { cx, top: lift + headY };
}
