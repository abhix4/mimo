# Mimo's vector animation

Mimo is an editable, layered SVG driven by the app's TypeScript state machine. Open `engine/mimo/mimo.svg` on its own to see the resting illustration. The same artwork powers the meadow, onboarding, expression playground and shop previews. The bunny animation sheet remains a visual reference.

## Structure

- `engine/mimo/mimo.svg` contains the contours, paint, clipping paths, accessories and reaction marks. Every animated part has a named layer.
- `engine/mimo/layers.ts` scopes the illustration's IDs and local references per instance. It binds the layers once and updates only attributes that change.
- `engine/mimo/contours.ts` blends matching control points. To edit a motion, keep the same path commands and coordinate count in the resting `d` and its `data-*` targets. For example, each eyelid has a relaxed blink and a smiling closure.
- `engine/mimo/minimal.ts` and `engine/mimo/rig.ts` define rest dimensions, pose controls and joint positions. The floor is at zero in local coordinates.
- `engine/mimo/machine.ts` defines the ordered activity rules, transition times, reaction priorities and walk/run blend.
- `engine/mimo/pose.ts` samples keyframes in seconds for gestures and speech, then blends the controls across transitions.
- `engine/mimo/idle.ts` adds small, temporary movements to the current breath. These leave the activity and reaction layers unchanged.
- `engine/mimo/paws.ts` bends each arm from the shoulder to the wrist. The elbow follows the upper arm, then the wrist turns. The fingertips can stay planted on the cheek or chin as the head moves.
- `engine/mimo/index.ts` applies the pose. Each arm joins the open, relaxed or cupped finger contour in the SVG. Only the tips pass in front of the face, and the far arm swings behind the torso in profile.
- `engine/controller.ts` runs the state machine. Each mascot has its own inputs, clocks and pending events.
- `engine/motion.ts` supplies anticipation, flight, landing springs and secondary motion for the head, ears and shadow.
- `engine/renderer.ts` schedules updates with `requestAnimationFrame` at up to 60 frames per second.
- `MimoMascot.tsx` manages the renderer lifetime, accessibility and input events. React only receives changes to the active expression and machine layers.
- `MascotPlayground.tsx` exposes the inputs, triggers, active layers and most recent transition in development.

## Usage

```tsx
const mimo = useRef<MimoHandle>(null);
<MimoMascot
  ref={mimo}
  expression="curious"
  inputs={{ typing: hasDraft, pending: waitingForReply, speaking: revealingText }}
  onMachineChange={inspectLayers}
/>

mimo.current?.fire('wink');
mimo.current?.fire('hop');
mimo.current?.play('happy');
mimo.current?.reset();
```

## State machine

Send inputs together to avoid passing through intermediate states. The first matching row wins. Other inputs keep their values until changed.

| Input | Activity |
| --- | --- |
| `pending` | Thinking |
| `typing` | Listening |
| `speaking` | Talking |
| `speed` above zero | Walk through 50, then blend into a run at 100. The feet stay in phase. |
| Otherwise | The `expression` prop, which defaults to idle |

For imperative control, `mimo.current?.setInputs({ speed: 65 })` patches the current inputs. A change to the React input props supplies a fresh batch. Reset clears all layers and restores default inputs.

The activity clock keeps running under temporary reactions. A new activity interrupts the current reaction, starting its blend from the visible pose. Most transitions take 300 ms. Dialogue transitions take 340–460 ms. Speech starts as the paws settle so even a short reply has a visible first syllable.

Adjust `msPerSecond` in `engine/motion.ts` to change playback speed. One second of gesture keyframes takes 1.2 seconds to play. Walking, running, speech, breathing, blinks and idle gestures take 1.1 seconds per authored second. These clocks leave the frame rate, tap recognition window and idle schedule unchanged. Passing a duration to `play` sets a deadline in real milliseconds.

| Layer | Triggers and behavior |
| --- | --- |
| Reaction | `greet` waves from idle. `tap` gives a happy reaction outside dialogue. `giggle` and `celebrate` take priority in that order. Explicit `play` has highest priority. |
| Face | `blink` and `wink` affect the eyes while the current gesture and speech continue. |
| Motion | `hop` and `tap` start a hop or queue one landing follow-up. Repeated taps outside dialogue can become a giggle. |

`onMachineChange` receives the activity, reaction, face, motion, and transition when a layer changes. `onExpressionChange`, `tap()`, `celebrate()`, and `play()` remain available. Controller time uses milliseconds. Tests can inject a deterministic random source.

## Home idle

On arrival Mimo waves once for 1.44 seconds and settles over 480 ms. The resting breath has a short inhale, a longer exhale and a pause. The feet stay planted. Automatic blinks stay on the face layer so the accessible name stays stable.

After 9–14 quiet seconds Mimo can sniff twice and flick one ear, glance up, or relax into a little closed-eye smile. A gesture never repeats immediately. The next one waits 14–24 seconds after the last gesture finishes. After a minute at rest that gap grows to 24–38 seconds. A nearby pointer takes over the gaze, and a tap or new activity blends from the visible pose. Missed gestures expire while the tab is hidden.

On the home screen a paused draft lets Mimo rest after six seconds. Another edit resumes listening. In the conversation preview, the response expression lasts 2.4 seconds after the passage finishes. Reading a saved moment skips that reaction.

## Expressions

- Automatic blinks close and reopen the eyelids while the current gesture continues.
- Mimo waves a rounded paw beside the cheek. With reduced motion, Mimo holds the raised paw still.
- Ears: independent roots and flexible Bézier tips, with delayed settling.
- Happy brings both paws up to the cheeks as the smile widens. The squeeze peaks with the tap hop. A held smile relaxes into occasional squints, and reduced motion holds the squeeze still.
- Curious: head tilt, asymmetric ears, raised brow, and curious gaze.
- Thinking: eyes glance upward and a paw moves to the chin.
- Listening: perked ears and attentive eyes.
- Speech uses timed mouth shapes, quiet pauses and a nod followed by the ear tips.
- Concerned: lowered ears, worried brows, and a softer mouth.
- Laughing: closed smiling eyes, open mouth, blush, and a little body giggle.
- Sleepy: heavy eyelids, a drooped head, a small yawn, and drawn Z marks.
- Celebrating: raised arms, sparkles, and a small bounce.

The existing world hooks remain: typing/listening, response delay/thinking, response text/talking, tap/hop, repeated taps/giggle, and local daily activity/celebration. No rewards, AI, or database behavior is added.

A hop has a 132 ms anticipation tuck, 600 ms flight, and 576 ms spring settle. The 1.68-second tap reaction gives both paws time to lower after landing. A second tap queues one follow-up hop and holds the grin through both landings. Entering a giggle cancels the queued hop and lets the current landing finish. Both poses in a transition share the same hop, so starting a response mid-air cannot pull Mimo back to the floor. The ears spread as the paws tuck at the top of the jump. Celebration bounds gradually lose energy.

When idle, curious, or listening, Mimo glances toward a nearby mouse pointer, eases into the look, and returns to center after a short pause. Attention never overrides thinking or other focused expressions, ignores touch events, and is disabled with reduced motion. Pointer targets stay inside the local controller and are never stored or sent. Pointer handling feeds the existing capped RAF loop rather than triggering React updates or extra animation frames.

## Lifecycle and accessibility

Live reduced-motion preferences disable breathing, hopping, rotation, random idle motion and animation loops while retaining expressive poses. Temporary reactions use a single expiry timer to return to the base state. Playback pauses offscreen and while the document is hidden. Disposal removes the SVG, observers, event listeners, animation callbacks and timers.

The SVG viewBox scales with the host and leaves room above the ear tips during jumps. The app uses `public/mimo.webp` as an accessible fallback if the animated character fails to initialize.

## Meadow friends

Pip and Clover share the controller, renderer, scoped SVG layers and contour blending with Mimo. Each instance has its own clocks, pointer target and reactions. The artwork in `../friends/pip.svg` and `../friends/clover.svg` opens at rest. Edit the timing in `../friends/pose.ts` and the attachment points in `../friends/rig.ts`. Keep the head and torso as siblings so that only the torso compresses during a hop.

Tapping Mimo greets both visitors. Tapping a visitor starts a hop and makes Mimo celebrate. Pip flutters and opens the bill. Clover lifts a paw while the tail curves behind the body. Both look toward an active draft and return to rest with Mimo. Reduced motion holds the greeting or smile until it expires.

## Development

Select **Show Pip and Clover** on `/dev/mascot` to try both friends without a shop purchase. Tap each friend, try three quick taps for a giggle, or enable **User typing** to check their attention. **Reduce motion** applies to all three.

Run `pnpm dev:web` and open `/dev/mascot`. Choose **Run conversation** to follow the transitions, or combine several inputs to test priority. Fire a wink and a hop during speech to watch the layers overlap. The Expressions panel previews individual clips. `/world/preview` exercises the real scene and mock conversation without authentication.

Run `pnpm test:web` to check artwork references, contour compatibility, keyframe timing, state transitions, reduced motion and the surrounding app flows.
