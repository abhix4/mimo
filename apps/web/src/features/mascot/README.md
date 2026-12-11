# Procedural Mimo mascot

Mimo is drawn directly with Canvas 2D paths, ellipses, Bézier curves, and subtle fur shading. The supplied bunny sheet is a visual reference for the long pink-lined ears, peach head, cream muzzle, rosy cheeks, brown body, oval belly, and small paws. It is not loaded, cropped, traced, or drawn at runtime. The reference file itself remains untouched.

Rounded radial shading, soft upper-left highlights, recessed inner ears, a shaded muzzle and belly, and feathered head/ground contact shadows give the character more depth. Lighting uses the existing palette and follows the local animated rig; it adds no bitmap assets, blur filters, or rendering dependencies.

## Structure

- `engine/mimo/minimal.ts` and `engine/mimo/rig.ts`: Mimo's palette, rest dimensions, pose contract, and resolved attachment points. The rig uses local coordinates with the floor at zero.
- `engine/mimo/pose.ts`: samples poses from elapsed time and interpolates their controls. Dialogue transitions have their own timing, and can be interrupted from the current pose.
- `engine/mimo/index.ts`: the character's Canvas drawing entry point. `drawMimo` draws a resolved pose at a caller-supplied foot position and scale. It draws the paws behind the torso, then reveals the front portions needed for gestures.
- `engine/controller.ts`: owns the action clock, temporary expressions, blinks, hop queue, pointer attention, and reduced-motion state. It samples the character rig without needing a canvas.
- `engine/motion.ts`: deterministic anticipation, eased hop, impact/settling springs, head/ear lag, shadow response, and diminishing celebration bounces. All curves use elapsed time rather than frame counts.
- `engine/renderer.ts`: native `requestAnimationFrame` drawing capped at 60 draws/second. It draws one interpolated character, rather than crossfading multiple images. There is no sprite atlas or bitmap-processing pipeline.
- `MimoMascot.tsx`: React lifecycle and accessibility adapter. React passes semantic states/events to the engine; it does not render animation frames.
- `MascotPlayground.tsx`: temporary development-only controls for every expression. The route and its lazy chunk are excluded from production builds.

## Usage

```tsx
const mimo = useRef<MimoHandle>(null);
<MimoMascot ref={mimo} expression="listening" />

mimo.current?.tap();             // Hop; rapid repeated taps become a giggle.
mimo.current?.celebrate();       // Temporary celebration, then base expression.
mimo.current?.play('curious');   // Temporary expression.
mimo.current?.reset();
```

The `expression` prop is the base state. Temporary reactions return to it, while new lifecycle states promptly take over. Controller time is supplied in milliseconds and randomness can be injected for deterministic tests.

## Expressions

- Idle: gentle breathing, natural blinks, occasional ear movements/daydreams.
- Blink: eyelids close and reopen without replacing the body or facial identity.
- Ears: independent roots and flexible Bézier tips, with delayed settling.
- Happy: smiling eyes and a warm wave that raises, waves briefly, then lowers the paw naturally.
- Curious: head tilt, asymmetric ears, raised brow, and curious gaze.
- Thinking: eyes glance upward and a paw moves to the chin.
- Listening: perked ears and attentive eyes.
- Talking: short syllable groups, quiet pauses, and subtle head movement; body proportions remain stable.
- Concerned: lowered ears, worried brows, and a softer mouth.
- Laughing: closed smiling eyes, open mouth, blush, and a little body giggle.
- Sleepy: heavy eyelids, a drooped head, a small yawn, and drawn Z marks.
- Celebrating: raised arms, sparkles, and a small bounce.

The existing world hooks remain: typing/listening, response delay/thinking, response text/talking, tap/hop, repeated taps/giggle, and local daily activity/celebration. No rewards, AI, or database behavior is added.

A hop has a 110ms anticipation tuck, 500ms flight, and 480ms spring settle. Mid-air taps queue at most one follow-up instead of restarting the trajectory. Entering a giggle cancels surplus queued hops but lets the current landing finish. Hops apply after expression interpolation, so starting a response mid-air cannot pull Mimo back to the floor. Ears, head, and paws lag behind the body; the ground shadow contracts and fades with height. Celebration bounds gradually lose energy. Successive hops vary gently in strength without changing an already airborne trajectory. Character proportions and colors stay unchanged. Eyes use one deforming Bézier outline for open, closed, and smiling shapes; facial features shift subtly within the head as attention changes.

When idle, curious, or listening, Mimo glances toward a nearby mouse pointer, eases into the look, and returns to center after a short pause. Attention never overrides thinking or other focused expressions, ignores touch events, and is disabled with reduced motion. Pointer targets stay inside the local controller and are never stored or sent. Pointer handling feeds the existing capped RAF loop rather than triggering React updates or extra animation frames.

## Lifecycle and accessibility

Live reduced-motion preferences disable breathing, hopping, rotation, random idle motion, and animation loops while retaining static expressive poses. Temporary reactions use a single expiry timer to return to the base state. Rendering pauses when the canvas is offscreen or the document is hidden. RAF callbacks, observers, event listeners, and timers are disposed together. Backing resolution is capped at device pixel ratio 2.

If Canvas is unsupported, `public/mimo.webp` (optimized from the original `mimo.png`) provides a static accessible fallback. The normal Canvas rendering path makes zero `drawImage` calls and has no dependency on the animation sheet.

## Development

Run `pnpm dev:web` and open `/dev/mascot` to test all expressions, one-shot playback, hops, giggles, celebrations, and reduced motion. `/world/preview` exercises the real scene and mock-conversation integration without authentication.

Run `pnpm test:web` for joint interpolation, state priority, hop/giggle timing, blink/ear/mouth controls, reduced motion, and existing conversation/onboarding tests.
