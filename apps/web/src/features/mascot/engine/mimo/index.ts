import { accessories, type Accessory } from '@wishper/contracts';
import { updateEmotes } from './emotes';
import { createLayers, degrees, type Layers } from './layers';
import art from './mimo.svg?raw';
import { mimoGeometry } from './minimal';
import { clamp } from './pose';
import { armContour, resolvePaw } from './paws';
import { resolveMimoRig, type MimoRig, type Pose } from './rig';

const sides = ['L', 'R'] as const;
type Side = typeof sides[number];

function updateBody(layers: Layers, p: Pose, rig: MimoRig) {
  const { move, morph, opacity } = layers;
  move('motion', `translate(${p.x} ${p.y}) rotate(${degrees(p.rotation)})`);
  opacity('shadow', p.shadowOpacity * 3.6);
  move('shadow', `scale(${p.shadowScale})`);
  opacity('tail', p.profile);
  move('torso', `scale(${rig.torsoScaleX * p.scaleX} ${p.scaleY})`);
  morph('body', { side: p.profile });
  move('belly', `translate(${30 * p.profile} 0) scale(${1 - .57 * p.profile} 1)`);
  move('collar', `translate(${p.headX} ${p.headY * .6}) rotate(${degrees(p.headTilt) * .42} 0 -75)`);

  for (const side of sides) {
    const left = side === 'L';
    const sign = left ? -1 : 1;
    const hip = sign * (18 - p.profile * 14);
    const ankle = sign * p.stride;
    const lift = (left ? p.leftFootLift : p.rightFootLift) + p.footTuck * 4;
    // Keep the hips attached while the foot swings out, plants and rolls off.
    const tilt = degrees(Math.atan2(ankle, 32 - lift));
    move(`leg-${side}`, `translate(${hip} 0)`);
    move(`shin-${side}`, `translate(${ankle} ${-lift}) skewX(${tilt}) scale(${1 - p.profile * .17} ${1 - lift / 32})`);
    const toe = p.profile * lift * .95 - sign * p.footTuck * 13;
    move(`foot-${side}`, `translate(${ankle + p.profile * (left ? 6 : 3)} ${-lift}) rotate(${toe}) scale(${sign * (1 - .17 * p.profile)} 1)`);
  }
}

function updatePaws({ move, opacity, skin }: Layers, p: Pose, rig: MimoRig) {
  for (const side of sides) {
    const paw = resolvePaw(p, rig, side);
    const transform = `scale(${paw.sign} 1) translate(${paw.x} ${paw.y}) rotate(${-degrees(paw.angle)})`;
    const curl = clamp(Math.abs(paw.curl)) * (1 - paw.contact - paw.open);
    skin(`skin-${side}`, { cup: paw.contact, open: paw.open, curl }, armContour(paw));
    move(`front-${side}`, transform);
    if (side === 'L') {
      move('back-L', transform);
      opacity('back-L', p.profile);
      opacity('front-L', 1 - p.profile);
    }
    // Only the hand passes over the cheek. The shoulder stays under the head.
    opacity(`cup-${side}`, clamp((paw.lift - .38) * 3.5));
    if (paw.lift) move(`cup-${side}`, transform);
  }
}

function updateEar({ move, morph }: Layers, side: Side, p: Pose) {
  const left = side === 'L';
  const sign = left ? -1 : 1;
  const angle = sign * (left ? p.leftEar : p.rightEar) + .14 * (1 - p.profile);
  const bend = sign * (left ? p.leftEarBend : p.rightEarBend);
  const fold = clamp((angle - .66) / .65);
  const base = sign * (18 - p.profile * (left ? 2 : 9));
  const flex = (1 - fold) * bend;
  move(`ear-${side}`, `translate(${base} -31) scale(${sign} 1) rotate(${degrees(angle)}) skewX(${-degrees(flex) * .52})`);
  for (const part of ['rim', 'inner', 'glint']) morph(`${part}-${side}`, { fold: fold + flex * .56 });
}

function updateEye({ move, morph, opacity }: Layers, side: Side, p: Pose) {
  const left = side === 'L';
  const sign = left ? -1 : 1;
  const smile = clamp(p.eyeSmile + (left ? 0 : p.wink));
  const blink = (1 - smile) * (1 - p.eyeOpen);
  const aperture = clamp(1 - blink - smile);
  const turn = p.profile;
  // As the face turns, the far eye recedes and the near cheek travels with it.
  const eyeX = 27 * sign + turn * (left ? 49 : 57);
  move(`eye-${side}`, `translate(${eyeX} 0) scale(${left ? 1 : 1 - turn * .75} 1)`);
  move(`brows-${side}`, `translate(0 ${-20 - p.browRaise * (left ? 3 : 1) + p.anger * 5}) rotate(${sign * (6 - 40 * p.anger + p.browRaise * 9)})`);
  opacity(`brow-${side}`, 1 - p.browConcern);
  opacity(`worry-${side}`, p.browConcern);
  move(`look-${side}`, `translate(${p.gazeX} ${p.gazeY - 2 * p.cheekPress}) scale(${1 + .13 * p.grin})`);
  morph(`lid-${side}`, { blink, smile });
  opacity(`glimmer-${side}`, clamp((aperture - .32) / .44));
  opacity(`iris-${side}`, 1 - aperture * (p.hearts + p.starEyes));
  opacity(`love-${side}`, p.hearts * aperture);
  opacity(`star-${side}`, p.starEyes * aperture);
  opacity(`cry-${side}`, p.tears);
  const cheekX = sign * 46 + p.faceX + turn * (left ? 46 : 60);
  move(`cheek-${side}`, `translate(${cheekX} ${18 + p.faceY - 3 * smile - 4 * p.cheekPress}) rotate(${sign * 8}) scale(${1 + .14 * p.grin})`);
  opacity(`cheek-${side}`, p.blush);
}

function updateHead(layers: Layers, p: Pose, rig: MimoRig, item: Accessory | null) {
  const { move, morph, opacity } = layers;
  const scale = mimoGeometry.head.scale;
  move('head', `translate(${p.headX} ${rig.headY}) rotate(${degrees(p.headTilt)}) scale(${rig.headScaleX * scale} ${scale})`);
  morph('face', { side: p.profile });
  morph('bib', { side: p.profile });
  move('markings', `translate(${p.faceX} ${p.faceY})`);
  move('muzzle', `translate(${p.profile * 49} ${-p.noseTwitch * .8}) scale(${1 - p.profile * .24} ${1 + p.mouthOpen * .05})`);
  move('features', `translate(${p.faceX} ${p.faceY})`);
  for (const side of sides) {
    updateEar(layers, side, p);
    updateEye(layers, side, p);
  }

  move('snout', `translate(${p.profile * 55} 0) scale(${1 - p.profile * .27} 1)`);
  move('nose', `translate(0 ${-p.noseTwitch * 1.7})`);
  opacity('philtrum', 1 - p.roundMouth);
  const open = p.mouthOpen * (1 - p.roundMouth);
  const frown = clamp((.8 - p.mouthSmile) / 1.8) * (1 - open) * (1 - p.roundMouth);
  const grin = open * p.grin;
  morph('lips', { open: open - grin, grin, frown, round: p.roundMouth });
  opacity('teeth', clamp((grin - .3) * 4));
  const lipScale = 1 + p.roundMouth * (p.mouthOpen - .72) * .78;
  move('lips', `translate(0 ${26 * (1 - lipScale)}) scale(${lipScale})`);
  move('tongue', `translate(0 ${(open - 1) * 10})`);
  opacity('tongue', clamp((open - .18) * 4));

  for (const { id } of accessories) opacity(id, item === id ? 1 : 0);
  if (item) move('pin', `translate(${-37 + p.profile * 25} -48) rotate(${degrees(p.leftEar) * .45 - 12})`);
}

/** Reuse the same SVG tree across expressions, interruptions, and accessory changes. */
export function createMimo() {
  const layers = createLayers(art, 'mimo');
  return {
    svg: layers.svg,
    update(p: Pose, accessory: Accessory | null = null) {
      const rig = resolveMimoRig(p);
      updateBody(layers, p, rig);
      updatePaws(layers, p, rig);
      updateHead(layers, p, rig, accessory);
      updateEmotes(layers, p);
    },
  };
}
