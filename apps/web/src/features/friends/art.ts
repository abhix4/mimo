import type { FriendId } from '@wishper/contracts';
import { createLayers, degrees, type Layers } from '../mascot/engine/mimo/layers';
import { clamp } from '../mascot/engine/mimo/pose';
import type { Pose } from '../mascot/engine/mimo/rig';
import { tailCurl } from './pose';
import { positionFriend } from './rig';
import pip from './pip.svg?raw';
import clover from './clover.svg?raw';

function drawPip({ move, opacity, morph }: Layers, p: Pose) {
  const sway = Math.sin(p.emotePhase * .32) * p.emoteMotion;
  const lag = p.rightEarBend - p.leftEarBend;
  move('sprout', `rotate(${6 * sway + 54 * lag - 34 * p.headTilt} 100 33)`);
  move('wing-L', `translate(69 121) rotate(${degrees(p.leftArm) + 3 * sway}) scale(-1 1)`);
  move('wing-R', `translate(131 121) rotate(${degrees(p.rightArm) - 3 * sway})`);
  const open = clamp(p.mouthOpen + .4 * p.noseTwitch);
  move('bill', `translate(0 ${-1.5 * p.noseTwitch}) scale(${1 + .09 * p.grin} 1)`);
  morph('jaw', { open });
  opacity('chin', 1 - open * 4);
  move('tongue', `translate(0 ${(open - 1) * 8}) scale(${open} 1)`);
  opacity('tongue', (open - .35) * 3);
}

function drawClover({ move, opacity, morph }: Layers, p: Pose) {
  morph('tail', { curl: tailCurl(p) });
  move('ear-L', `rotate(${degrees(p.leftEar + .19 + p.leftEarBend * .5)} 55 50)`);
  move('ear-R', `rotate(${degrees(p.rightEar - .19 + p.rightEarBend * .5)} 131 50) translate(186 0) scale(-1 1)`);
  move('scarf', `translate(0 ${p.headY * .5}) rotate(${degrees(p.headTilt) * .45} 93 117)`);
  move('whiskers', `translate(${p.faceX} ${p.faceY - 2 * p.noseTwitch})`);
  move('muzzle', `translate(0 ${-2 * p.noseTwitch})`);
  morph('mouth', { open: p.mouthOpen });
  move('tongue', `translate(0 ${(p.mouthOpen - 1) * 11}) scale(${p.mouthOpen} 1)`);
  opacity('tongue', (p.mouthOpen - .38) * 3);

  const wave = p.leftPawFront;
  morph('arm', { wave });
  morph('toes', { open: wave });
  opacity('pads', (wave - .29) * 3);
  opacity('lines', 1 - wave * 3);
}

export function createFriend(friend: FriendId) {
  const duck = friend === 'pip';
  const layers = createLayers(duck ? pip : clover, friend);
  const { svg, move, morph, opacity } = layers;
  const draw = duck ? drawPip : drawClover;
  return {
    svg,
    update(p: Pose) {
      move('shadow', `translate(100 182) scale(${p.shadowScale}) translate(-100 -182)`);
      opacity('shadow', p.shadowOpacity * 9);
      const { cx, top } = positionFriend(move, friend, p);
      move('features', `translate(${p.faceX} ${p.faceY})`);
      move('cheeks', `translate(0 ${-2 * p.eyeSmile}) scale(${1 + .07 * p.grin})`);
      opacity('cheeks', p.blush);
      move('brows', `translate(0 ${-3 * p.browRaise}) rotate(${p.browRaise * 2})`);
      move('eyes', `translate(${p.gazeX} ${p.gazeY})`);
      const smile = clamp(p.eyeSmile);
      const blink = (1 - smile) * clamp(1 - p.eyeOpen);
      morph('lid', { blink, smile });
      opacity('glints', (1 - smile - blink - .49) * 3);
      draw(layers, p);

      opacity('heart', p.hearts);
      if (p.hearts) move('heart', `translate(${cx + p.emoteBob} ${top - 12 - p.emoteBob}) rotate(-9) scale(${p.hearts * p.emotePulse})`);
      opacity('glow', p.sparkles);
      if (p.sparkles) move('glow', `translate(${cx} ${top - 9 * p.sparkleSpread}) scale(${.9 + p.sparkleSpread * .16})`);
    },
  };
}
