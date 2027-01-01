<p align="center">
  <img src="apps/web/public/mimo1.png" alt="Mimo the bunny" width="160" />
</p>

<h1 align="center">Mimo</h1>

<p align="center">A journal with AI-powered reflection and a bunny companion.</p>

Mimo is a pnpm monorepo with a React frontend, a Cloudflare Workers API, and shared validation schemas.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, TypeScript and JavaScript, React Router, Recoil |
| UI | Tailwind CSS, Radix UI, Framer Motion, animated SVG characters |
| Journal editor | Tiptap, Markdown, React Markdown |
| Authentication | Supabase Auth with Google OAuth |
| API | Hono, TypeScript, Cloudflare Workers, jose |
| Database | Cloudflare D1, Drizzle ORM, SQL migrations |
| AI and search | Cloudflare Workers AI, BGE embeddings, Vectorize |
| Background jobs | Cloudflare Queues and scheduled Workers |
| Shared contracts | Zod schemas and TypeScript types |
| Testing | Node test runner for the frontend; Vitest with Cloudflare Workers integration for the API |
| Tooling and hosting | pnpm workspaces, Wrangler, GitHub Actions, Vercel frontend hosting |

## File structure

```text
.
├── apps/
│   ├── chrome-extension/           # One-click Chrome toolbar launcher
│   ├── web/
│   │   ├── public/                 # Static public assets
│   │   ├── src/
│   │   │   ├── app/                # Routing and application state
│   │   │   ├── assets/             # Illustrations, animations, and stickers
│   │   │   ├── components/         # Shared UI and navigation
│   │   │   ├── features/
│   │   │   │   ├── auth/           # Sign-in, session handling, and profile
│   │   │   │   ├── design-system/  # Component gallery
│   │   │   │   ├── friends/        # Pip and Clover artwork and animation
│   │   │   │   ├── insights/       # Insights screen
│   │   │   │   ├── landing/        # Public landing page
│   │   │   │   ├── mascot/         # Mimo and the shared SVG animation engine
│   │   │   │   ├── onboarding/     # Account onboarding
│   │   │   │   ├── reflection/     # Reflection UI and API client
│   │   │   │   ├── thoughts/       # Journal editor and entries
│   │   │   │   └── world/          # Home, chat, and saved conversations
│   │   │   ├── lib/                # API transport and utilities
│   │   │   └── styles/             # Shared tokens, layout, and motion
│   │   └── test/                   # Frontend tests
│   └── api/
│       ├── migrations/             # D1 SQL migrations
│       ├── src/
│       │   ├── db/                 # Database schemas
│       │   ├── integrations/       # Workers AI integration
│       │   ├── jobs/               # Journal embedding and indexing jobs
│       │   ├── middleware/         # Authentication
│       │   ├── modules/            # Profile, thoughts, conversations, reflection
│       │   ├── env.ts              # Worker binding types
│       │   └── index.ts            # HTTP, queue, and scheduled handlers
│       ├── test/                   # API tests
│       └── wrangler.jsonc          # Worker configuration and bindings
├── packages/
│   └── contracts/src/              # Shared Zod schemas and API types
├── .github/workflows/              # CI and API deployment
├── pnpm-workspace.yaml
└── vercel.json                     # Frontend build and SPA routing
```

## Architecture

The frontend signs users in through Supabase and attaches their access token to API requests. The Hono API verifies the token and scopes data access to the authenticated user. Shared contracts keep request validation and types consistent across the frontend and API.

D1 stores profiles, journal entries, conversations, messages, and rewards. Journal mutations also create durable indexing tasks in the same database batch. A scheduled dispatcher sends pending tasks to Cloudflare Queues; the consumer generates embeddings with Workers AI and updates Vectorize. Indexing is asynchronous, so recent journal changes may take time to appear in AI retrieval.

Authenticated API requests are limited per user to 120 requests per minute. Chat POST requests share an additional allowance of 10 per minute across `/api/conversations/:id/messages`, `/api/chat`, and `/chat`. Legacy journal endpoints share the general API allowance. Limits are configured under `ratelimits` in `apps/api/wrangler.jsonc`; namespace IDs must be unique within the Cloudflare account unless sharing counters is intentional. Cloudflare's native rate limits are approximate and apply per location, not as strict worldwide quotas. Rejected requests return HTTP 429 with a JSON `error` and `Retry-After: 60` (also exposed to browser clients). Authentication runs first; health checks and CORS preflight requests do not consume these allowances. Limiter failures use the normal HTTP 500 error handler rather than bypassing protection.

Chat combines recent messages in the current conversation with profile preferences and selected passages from the writer’s journal. Vectorize supplies candidate IDs. D1 rechecks ownership and provides the current text. Explicit journal questions also use a bounded set of search terms to find older entries in D1. Search can miss entries, and a match alone does not establish what happened. The web client supplies the browser time zone for writing dates. Other clients default to UTC.

Semantic search has a two-second deadline. Chat can continue without optional profile or journal context. A generation that exceeds 30 seconds leaves the user message available for retry. Retrying with the same request ID reuses an existing reply if one was already saved.

Insights groups words in journal entries on the device and highlights the original matches. Each entry counts once per theme. Date ranges use local calendar days. Entries without dates appear under All time and stay out of weekday counts. For journals spanning multiple pages, Insights uses the last entry’s date and ID to fetch the next page. Deploy the API with cursor support before updating the web client.

```mermaid
flowchart LR
  Web[React frontend] --> Auth[Supabase Auth]
  Web -->|Access token| API[Hono Worker]
  API --> D1[(D1)]
  API --> Vectorize[(Vectorize)]
  API --> AI[Workers AI]
  D1 -->|Pending indexing tasks| Jobs[Scheduled dispatcher]
  Jobs --> Queue[Cloudflare Queue]
  Queue --> Indexer[Indexing consumer]
  Indexer --> D1
  Indexer --> AI
  Indexer --> Vectorize
```

## Voice typing

Place the cursor in a journal entry, on Home or in Talk. Select the microphone, allow access and speak in English. Words appear in the same field. The meter responds to your voice and the timer counts the audio captured.

**Pause** mutes the microphone and freezes the timer. **Resume** continues the same draft. Select **Done** to finish and edit in place, or choose **×** or Escape to restore the original draft. Saving a journal or sending a message is a separate action.

The first session downloads about 35 MB from [TinyASR on GitHub](https://github.com/dkaraush/tinyasr). The speech worker fetches the runtime and models from a pinned commit, checks their SHA-256 digests and caches the files when browser storage allows. Mimo processes audio on the device and discards it after transcription. The usual journal and chat storage rules apply to the text you choose to save or send.

Voice typing requires HTTPS or localhost and a browser with WebAssembly, AudioWorklet and DecompressionStream. No additional API keys or server setup are needed. See the [runtime and model licenses](apps/web/public/dictation-licenses.txt).

Preview inline dictation on [Home](docs/screenshots/dictation-home.jpg) and in [Journals](docs/screenshots/dictation-journal.jpg).

## Chrome extension

Click the Mimo bunny on Chrome’s toolbar to open [Mimo](https://ideavault.abhii.space/) in a new tab. The extension requests no browser permissions.

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select [apps/chrome-extension](apps/chrome-extension). If you downloaded the ZIP, extract it first and select the folder containing `manifest.json`.
3. Open Chrome’s **Extensions** menu and pin **Mimo Journal**. Keep the folder in place while the extension is installed.

No build is required. To create a ZIP for distribution, run the following from the repository root.

```bash
mkdir -p dist
cd apps/chrome-extension
zip -r ../../dist/mimo-chrome-extension.zip manifest.json background.js icons
```

## Local development

Use Node.js 22+ and pnpm 10.15.1, the version pinned in `package.json`.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env
cp apps/api/.dev.vars.example apps/api/.dev.vars
```

Configure the environment files:

| File | Variables |
| --- | --- |
| `apps/web/.env` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_BASE_URL`, `VITE_REDIRECT_URL` |
| `apps/api/.dev.vars` | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `WEB_ORIGIN` |

Use the same Supabase project for both apps. Enable Google sign-in and allow `http://localhost:3000` as an authentication redirect. Use the public anon/publishable key, not the service-role key. The API anon key supports verification of legacy HS256 sessions.

The example files use `http://localhost:3000` for the frontend and `http://localhost:8787` for the API. `VITE_BASE_URL` is the API origin without an `/api` suffix; `WEB_ORIGIN` must match the frontend origin.

```bash
pnpm db:migrate
pnpm dev
```

Open the frontend at `http://localhost:3000`. Check the API at `http://localhost:8787/health`.

Workers AI and Vectorize use remote Cloudflare bindings configured in `apps/api/wrangler.jsonc`. To work on AI features, configure resources in your Cloudflare account, authenticate Wrangler, and create a 768-dimensional cosine Vectorize index with a string metadata index on `createdBy`. The indexing queue is named `wishper-indexing`; its consumer concurrency stays at one to serialize vector writes. Journal CRUD can be developed without AI services.

For frontend UI work, run `pnpm dev:web`. Preview routes include `/design-system`, `/onboarding/preview`, `/world/preview`, and the development-only `/dev/mascot`.

To preview the public flow without a Google account, keep the example values in `apps/web/.env` and run `VITE_MIMO_PREVIEW=true pnpm dev:web`. **Start your journal** will open the onboarding preview. Practice entries and sample chats are never saved. Leave the flag unset for normal Google sign-in and account setup.

The notebook on the homepage opens a practice draft directly at `/onboarding/preview?prompt=memories`. The other topics are `calm` and `feelings`. Unknown topics start the regular preview. Signed-in setup ignores this parameter.

## Contributing

Create a branch for your change and keep it focused. Put feature-specific UI and styles in the matching frontend feature folder, reusable UI in `components`, API behavior in the corresponding backend module, and shared request schemas in `packages/contracts`. Include a D1 migration for schema changes.

Run the checks before opening a pull request:

```bash
pnpm typecheck
pnpm test:web
pnpm test
pnpm build
```

`pnpm test:web` runs frontend tests; `pnpm test` runs API tests. `pnpm build` builds the frontend and creates a dry-run Worker bundle. CI runs these same checks for pull requests and pushes to `main`.

In your pull request, describe the behavior changed, how you verified it, and any migrations or configuration required. Include screenshots for visual changes. Commit the root `pnpm-lock.yaml` when dependencies change, and keep local environment files and credentials out of commits.

For component and animation conventions, see the [UI component guide](apps/web/src/components/ui/mimo/README.md) and [mascot guide](apps/web/src/features/mascot/README.md).
