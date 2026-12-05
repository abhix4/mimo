# Mimo

A private journal with AI reflection. This pnpm monorepo contains the existing UI and a modular Cloudflare API.

## Workspace

- `apps/web`: React, Vite, Tailwind. Feature folders contain authentication, thoughts, and reflection. Existing UI components remain JavaScript/JSX during incremental TypeScript adoption; the entry point and API transport are TypeScript.
- `apps/api`: Hono Worker, authentication middleware, thought services, reflection routes, Drizzle schema, SQL migrations, and indexing jobs.
- `packages/contracts`: browser-safe Zod schemas and API types. Database and Cloudflare code stay in the API.

## Local development

Use Node 22+ and pnpm 10.15.1.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env
cp apps/api/.dev.vars.example apps/api/.dev.vars
```

Fill in the Supabase project URL in both files and its public anon key in the frontend file. Enable Google login and allow `http://localhost:3000` as an OAuth redirect. The API verifies ES256/RS256 tokens using Supabase JWKS. Legacy HS256 sessions are verified through Supabase Auth and require `SUPABASE_ANON_KEY` in the API environment (the same public anon/publishable key used by the web app). Never use the service-role key or JWT secret for this setting.

```bash
pnpm db:migrate
pnpm dev
```

Web: http://localhost:3000. API health: http://localhost:8787/health.

```bash
pnpm typecheck
pnpm test
pnpm build
```

While Wrangler is running, trigger local scheduled events with `curl http://localhost:8787/cdn-cgi/local/scheduled`. Vectorize and Workers AI require configured Cloudflare resources; local journal CRUD can be developed independently of AI. Remote AI usage can incur charges.

## Mimo design system and unified onboarding

Visit `/design-system` for the component gallery and `/onboarding/preview` for the local-only version of the same conversation. Both work with the frontend alone (`pnpm dev:web`). Tokens live in `apps/web/src/styles/tokens.css`; shared components live in `apps/web/src/components/ui/mimo`. See that folder’s README for visual rules. Run interaction-state checks with `pnpm test:web`.

After login, accounts without a saved profile go to `/onboarding`. The single conversation asks for a preferred name, optional age and gender, journaling goal, expression style, and conversation tone, then celebrates. Final confirmation saves all answers through authenticated `PUT /api/profile` into D1; goals skipped by the user remain empty rather than inventing a preference. Skipping the name uses the Google display name or “Friend.” Failed saves keep the answers on screen for retry.

Legacy `/setup/*` links redirect into this flow. Completed accounts skip onboarding. `/onboarding/preview` uses the same component without saving or requiring login. Draft answers live in React state and reset on reload; completed profiles persist in D1. Existing profiles remain completed after the additive migration.

Apply local migrations with `pnpm db:migrate` before starting this version. Production requires a separately reviewed remote migration. Session restoration and routing are managed by `SessionGate`; profile load failures show a retry screen instead of treating existing users as new accounts. The existing landing page is unchanged.

## Mimo’s Little World

Signed-in home (`/`) shows the meadow scene and existing bunny, a profile-based greeting, gentle idle movement, drifting clouds, and a character-dialogue conversation. For frontend-only review, visit `/world/preview`. The public landing remains separate and unchanged.

Conversations use scripted mock replies and a simulated 1.1–1.6 second pause. Mimo thinks, then speaks through a gentle typewriter animation in the single dialogue area. Reveal a passage immediately or page through longer replies; messages never stack into a chat feed. Quick replies can continue the conversation.

The input grows to fit several lines. Enter sends, Shift+Enter adds a new line, and IME composition does not accidentally submit. Users can keep drafting during the thinking pause. Reduced-motion preferences disable typing and environmental movement, including changes made mid-visit.

“Little moments” opens a small memory index. Pick a conversation and a moment to revisit it in Mimo’s dialogue area; “Fresh thought” starts another conversation. History lives only in React state and disappears when the scene is left or reloaded. No conversation text is sent, persisted, or processed by an AI service. Pending timers are cleaned up when switching moments or leaving the screen.

Calendar and Insights remain “coming soon” dialogs. The optional daily pause has a local “I noticed something” completion that makes Mimo celebrate; the carrot balance remains a static placeholder. The account menu retains access to the existing journal, profile, and sign-out.

Scene code lives in `apps/web/src/features/world`. `WorldHome` supplies the existing authenticated name and sign-out callback; `LittleWorld` owns presentation and local interactions. Conversation state, scripted replies, pagination, typewriter rendering, and memory browsing are separate modules. No new backend or reward logic is involved.

## Expressive Canvas mascot

Mimo is redrawn directly in Canvas 2D using Bézier paths and ellipses for its ears, peach head, cream muzzle, rosy cheeks, body, belly, and paws. The supplied bunny sheet is a visual reference only; it is not imported or sampled at runtime. Eyes, mouth, brows, ears, head, and arms animate independently through a reusable procedural rig.

The controller supports idle breathing, blinking, ear movements, happy, curious, thinking, listening, talking, concerned, laughing, sleepy, and celebrating states. Existing typing/listening, response/thinking/talking, tap/hop, repeated tap/giggle, and daily activity/celebration hooks are preserved.

The native RAF renderer draws at a 60 FPS cap, pauses offscreen/hidden, and respects live reduced-motion preferences. Joint values interpolate smoothly, including interrupted expressions, without replacing or crossfading character images. Animation timing and drawing remain separate from React. Movement includes a brief crouch, a ballistic hop, soft landing compression, damped ear/head follow-through, and a height-aware ground shadow. Rapid taps never restart an airborne hop; queued motion and giggles settle naturally. Flexible ear tips settle behind the head, nearby pointer movements invite a brief glance, and waves/speech include natural resting pauses.

The temporary playground is available at `/dev/mascot` during `pnpm dev:web` only, and is excluded from production builds. See `apps/web/src/features/mascot/README.md` for engine boundaries and usage.

## Request and storage flow

The web API client attaches a Supabase access token. Hono verifies signature, issuer, audience, and expiry and derives the user ID from the token. Request-supplied ownership fields are ignored. Every thought read and mutation is scoped to the authenticated owner.

D1 is the source of truth. A D1 batch transaction writes a thought mutation and a durable `indexing_tasks` record together. A scheduled dispatcher sends pending thought IDs to Cloudflare Queues. The queue consumer reads the current task, generates an embedding, and updates Vectorize. Failed tasks remain in D1 and are retried. Deletion creates a durable vector deletion task. Queue consumer concurrency must remain **one** to serialize vector writes; stale task completions only clear the task version they processed. Vectorize is eventually consistent, so new changes may take time to appear in reflection.

Reflection embeds a question, searches up to five vectors filtered by owner, rechecks ownership in D1, and returns an answer with its source thought records. Journal entries are treated as untrusted prompt data. Context and request sizes are bounded.

## API

| Method | Endpoint | Body |
| --- | --- | --- |
| GET | `/api/profile` | — |
| PUT | `/api/profile` | `{ "name": "...", "age": null, "gender": null, "genderDescription": "", "goals": ["Make time to reflect"] }` |
| GET | `/api/thoughts?limit=50&offset=0` | — |
| POST | `/api/thoughts` | `{ "content": "..." }` |
| PATCH | `/api/thoughts/:id` | `{ "content": "..." }` |
| DELETE | `/api/thoughts/:id` | — |
| POST | `/api/chat` | `{ "query": "..." }` |

Temporary authenticated adapters under `/thoughts/*` and `/chat` preserve older clients; the web app uses the REST routes. All list endpoints are bounded; the current UI displays the first 50 entries. Thought mutation responses retain the existing array shape. Chat returns `{ result, refinedResponse: { response } }`; `result` contains source records.

## Cloudflare provisioning and deployment

The repository retains the existing D1 database ID and Vectorize index name. Replace them with resources belonging to your account before deploying a new environment.

Before using remote bindings, log in with `pnpm --filter @wishper/api exec wrangler login` and complete Workers onboarding in the Cloudflare dashboard, including registration of a `workers.dev` subdomain.

1. Configure D1 and a Vectorize index with 768 dimensions and cosine distance for the BGE embedding model.
2. Add a Vectorize **string metadata index** on `createdBy` before indexing data, so owner filters work.
3. Create the queue: `pnpm --filter @wishper/api exec wrangler queues create wishper-indexing`.
4. Set `SUPABASE_URL` and the deployed `WEB_ORIGIN` in Worker configuration. These values are not secrets.
5. Review and apply remote migrations explicitly: `pnpm --filter @wishper/api exec wrangler d1 migrations apply idea-vault --remote`.
6. Deploy the API with its existing deploy script, and deploy `apps/web/dist` to a static host with SPA fallback. Set the web build environment to the deployed API URL.

The migrations support an existing original `thoughts` table: the first creates it if missing, the second adds versioning and queues existing thoughts for indexing. Back up a production database before migration. No remote migrations or deployments are performed by workspace build commands.

## Remaining product work

Add user-facing source links, pagination controls, AI rate limits, and end-to-end testing against configured services before production launch. A future companion belongs in `apps/web/src/features/companion` and can react to journal events while using the existing reflection API.

The original npm lockfiles are retained as `package-lock.legacy.json` migration references, including pre-existing user changes to the web lockfile. pnpm uses the root `pnpm-lock.yaml` exclusively.
