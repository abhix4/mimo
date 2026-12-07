<p align="center">
  <img src="apps/web/public/mimo1.png" alt="Mimo the bunny" width="160" />
</p>

<h1 align="center">Mimo</h1>

<p align="center">A private journal with AI-powered reflection.</p>

This pnpm monorepo contains a React web app and a modular Cloudflare API.

## Contents

- [Workspace](#workspace)
- [Local development](#local-development)
- [Design system and onboarding](#mimo-design-system-and-unified-onboarding)
- [Mimo's Little World](#mimos-little-world)
- [Mascot](#expressive-canvas-mascot)
- [Request and storage flow](#request-and-storage-flow)
- [API](#api)
- [Deploying the web app](#deploying-the-existing-vercel-project)
- [Cloudflare deployment](#cloudflare-provisioning-and-deployment)
- [GitHub Actions](#github-actions-ci-and-api-deployment)
- [Remaining product work](#remaining-product-work)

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

Home sends a thought to `/talk`. Talk uses the existing Mimo personality, onboarding preferences, journal retrieval, BGE embeddings, and Workers AI response generation. The frontend-only `/world/preview` retains scripted replies.

Talk restores the latest conversation from D1 on refresh. The reset control creates a fresh conversation and keeps previous chats. “Conversations” opens saved chats and offers permanent deletion of a conversation and all its messages. Messages are stored in the authenticated account. Chat text is not indexed into Vectorize.

Each send has a stable request ID. The user message is saved before generation, and a successful assistant response is committed once. Failed responses leave a retryable user message. Per-conversation leases serialize sends, expire after 120 seconds, and prevent stale workers from committing. Retries reuse a completed response or retry the same saved user message. A failed earlier turn cannot be retried after a newer user turn has been sent.

The API constructs recent history from D1, ordered by message sequence with user and assistant roles preserved. Client-provided history on the compatibility chat endpoint is ignored. Conversation list pages contain 50 records; message pages contain 100 records and support loading older messages.

Configuration in `apps/api/wrangler.jsonc`:
- `CHAT_HISTORY_MESSAGES` defaults to 12, with a maximum of 40.
- `CHAT_CONTEXT_TOKENS` defaults to 16384. Context construction uses UTF-8 bytes plus message overhead as a conservative token estimate. It trims journal excerpts first, then oldest history, while retaining the system prompt and current message. A mandatory context that exceeds the budget returns 413.
- `CHAT_RESPONSE_TOKENS` defaults to 320, with a maximum of 1024.

Apply migration `0005_conversations.sql` with `pnpm db:migrate` for local development. Apply it to the remote D1 database before deploying this version to production. Endpoints under `/api/conversations` support list, create, read, send, and delete, and check authenticated ownership.

Journal creation and editing use Tiptap with headings, lists, quotes, inline formatting, undo/redo, and a slash block menu. Rich entries are saved as Markdown in the existing content field with `contentFormat: "markdown"`. Migration `0006_journal_format.sql` adds the format column, defaulting older entries to plain text. Apply it to remote D1 before deploying the rich editor. The card renderer supports formatted entries and displays legacy plain text literally. Formatting does not introduce conversation or journal embeddings beyond the existing indexing pipeline.

New journal entries earn 5 carrots. The journal, indexing task, and reward are committed in one D1 batch. A stable creation ID prevents a retried save from creating another entry or awarding twice. Editing does not earn carrots, and deleting an entry keeps already-earned carrots. Entries created before migration `0009_journal_rewards.sql` are not backfilled. The navbar loads the authenticated balance from `GET /api/rewards`. Apply that migration before deploying the rewards version.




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

## Deploying the existing Vercel project

Vercel hosts the Vite frontend. The API is deployed separately to Cloudflare Workers because it uses D1, Vectorize, Workers AI, Queues, and scheduled jobs.

The root `vercel.json` builds only `@wishper/web`, publishes `apps/web/dist`, and rewrites browser routes such as `/onboarding` and `/talk` to `index.html`. The root `pnpm build` remains a workspace-wide check; Vercel should use the frontend build command from `vercel.json`.

Update the existing project's build settings:

| Setting | Value |
| --- | --- |
| Root Directory | Repository root (leave empty; remove any old frontend directory) |
| Framework Preset | Vite |
| Node.js Version | 22.x |
| Install Command | Automatic; remove any old npm/yarn override |
| Build Command | `pnpm --filter @wishper/web build` (configured in `vercel.json`) |
| Output Directory | `apps/web/dist` (configured in `vercel.json`) |

Configure these Vercel environment variables for the deployment environment:

| Variable | Value |
| --- | --- |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1`, to use the root `packageManager` pin (`pnpm@10.15.1`) |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public anon/publishable key |
| `VITE_BASE_URL` | Your deployed Cloudflare Worker origin, without an `/api` suffix |
| `VITE_REDIRECT_URL` | Your production frontend origin |

The browser client already adds `/api` to endpoint paths. Vite embeds `VITE_*` variables during the build, so changing them requires a new deployment. Never use a service-role key as a frontend variable.

For the Worker, set `WEB_ORIGIN` to the exact frontend origin (scheme and hostname, without a trailing slash) and configure `SUPABASE_URL` and, when needed for legacy HS256 sessions, `SUPABASE_ANON_KEY`. The current CORS configuration permits only that one origin; a Vercel preview URL needs an API environment configured for that origin. Add the production frontend URL to Supabase's allowed authentication redirect URLs too.

Follow the Cloudflare provisioning and migration steps below before deploying the API. Commit the complete workspace, shared contracts, `pnpm-lock.yaml`, and `vercel.json`, then push to the existing Vercel project's production branch. After changing the old project's settings, redeploy without the old build cache. Verify a direct load of `/onboarding`, an authenticated profile request, and a journal save.

Deployment references: [Vite SPA routing](https://vercel.com/docs/frameworks/frontend/vite), [build configuration](https://vercel.com/docs/project-configuration/vercel-json), and [package manager detection](https://vercel.com/docs/package-managers).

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

## GitHub Actions CI and API deployment

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`. It installs the pinned pnpm version and Node 22, checks the frozen lockfile, typechecks every package, runs frontend tests and API tests in local Workers runtimes, and builds the frontend plus a dry-run Worker bundle. It does not need Cloudflare or Supabase credentials and does not publish anything. Require the `Typecheck, test, and build` check in your branch rules if merges must wait for CI.

Vercel continues to deploy the frontend through its existing Git integration. These workflows do not change Vercel's deployment timing or make Vercel wait for CI.

The separate `Deploy API` workflow is started from GitHub's Actions tab. It deploys only the repository's default branch, reruns CI against the selected commit, and serializes production deployments without cancelling one in progress.

Before the first API deployment:

1. Complete the Cloudflare provisioning above and confirm the D1 ID in `apps/api/wrangler.jsonc` points to the intended production database.
2. Set the Worker secret once with `pnpm --filter @wishper/api exec wrangler secret put SUPABASE_ANON_KEY` if your Supabase project uses legacy HS256 tokens. Use the public anon/publishable key. The workflow preserves existing Worker secrets; it does not upload `.dev.vars`.
3. In GitHub repository **Settings → Environments**, create `production` and configure the following values. Repository-level Actions secrets and variables also work as fallbacks.

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | A Cloudflare Worker deployment token scoped to your account; include D1 edit access if applying migrations |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |
| Variable | `WEB_ORIGIN` | Your production frontend HTTPS origin, without a trailing slash |
| Variable | `SUPABASE_URL` | Your Supabase HTTPS project origin, without a trailing slash |

The workflow passes the two production URLs to Wrangler explicitly, so the local development origin in the checked-in configuration is not deployed by this workflow. Keep Cloudflare credentials in GitHub secrets, never in a `VITE_*` variable.

Commit and push the workflow files to `main`, then open **Actions → Deploy API → Run workflow**, select the default branch, and run it. Every API deployment automatically applies pending production D1 migrations before publishing the Worker. Already-applied migrations are skipped. Review migration changes before merging and back up an existing production database before deploying schema changes. A failed migration stops the deployment; successfully applied migrations are not automatically rolled back if the subsequent Worker deployment fails.

After the workflow succeeds, use the Worker URL printed in its deployment log as Vercel's `VITE_BASE_URL`, then redeploy the frontend. Check `/health`, sign in, and save a journal entry. Routine API deployments use the same workflow; resource creation remains a one-time setup task.

Workflow references: [GitHub reusable workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) and [Wrangler deployment](https://developers.cloudflare.com/workers/wrangler/commands/workers/).

## Remaining product work

Add user-facing source links, pagination controls, AI rate limits, and end-to-end testing against configured services before production launch. A future companion belongs in `apps/web/src/features/companion` and can react to journal events while using the existing reflection API.

Legacy npm lockfiles are retained as migration references. The workspace uses the root `pnpm-lock.yaml`.
