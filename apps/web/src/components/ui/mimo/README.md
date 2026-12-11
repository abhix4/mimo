# Mimo UI

This is the shared visual foundation for new Mimo screens. Existing landing and authenticated screens retain their current styles until deliberately migrated.

## Usage

```tsx
import { Button, Card, TextField, Progress, Choice, Dialog, Tooltip, Navigation } from './components/ui/mimo';

<div className="mimo-ui">
  <Card>
    <TextField label="Your name" hint="A nickname is lovely, too." />
    <Button>Continue</Button>
  </Card>
</div>
```

Components import the token and component CSS. Wrap screens in `mimo-ui`; dialogs apply that scope automatically through their portal.

## Visual rules

- Source of truth: `src/styles/tokens.css`. Use the eight named palette tokens rather than ad hoc accent colors.
- Forest and ink for readable text. Pastels for backgrounds and icon accents, not light text on cream.
- Warm cream for surfaces; paper for editable fields. No glass effects or gradient backgrounds.
- Baloo 2 for expressive headings, DM Sans for body and controls. Reuses the app's existing font loading.
- A 4px spacing scale, 12/20/28px corner radii, 2px borders. Prefer space and borders to drop shadows.
- Buttons have a solid 4px base that presses down on activation. Primary actions use forest; secondary actions use cream. Disabled states are inert.
- New screens use `mimo-ui` scope so styles do not override the existing landing page.

## Components

- `Button`: primary, secondary, ghost; normal, small, icon. Use a label or `aria-label` for icon-only buttons.
- `TextField`: explicit label, optional hint/error, native input props and forwarded ref.
- `AutoResizeTextarea`: controlled multiline input with a forwarded ref, visible or screen-reader label, and bounded automatic height.
- `useReducedMotionPreference`: live subscription to the system motion preference for interactive scenes.
- `Card`: a cream surface with a rounded outline.
- `Choice`: native radio input with an icon, title, description, and visible selected state. Place related choices inside a fieldset with a legend.
- `Progress`: bounded numeric value/max with an accessible progressbar label.
- `Dialog`: existing Radix Dialog dependency for focus trapping, Escape, focus restoration, title, and description.
- `Tooltip`: available on hover/focus, dismisses with Escape. Reserve for supplemental information, not required instructions.
- `Navigation`: shared Mimo wordmark and an action slot.

Keyboard focus uses a forest outline. Motion respects `prefers-reduced-motion`. Controls have comfortable tap targets; small text is supporting content only.

## Preview routes

- `/design-system`: interactive palette, typography, and component gallery.
- `/onboarding/preview`: local-only preview of the unified onboarding conversation.
- `/onboarding`: authenticated account setup; final confirmation saves the profile.

The gallery and local preview load independently of authentication and never save answers. Account onboarding uses the same component with a save callback and replaces the old `/setup` form; old setup links redirect to `/onboarding`. The bunny uses the optimized `public/mimo.webp` asset with different poses and decorative mood cues; no new expression sprites are generated.
