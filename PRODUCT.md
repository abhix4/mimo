# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mimo is for people who want to reflect on their day but find a blank journal hard to start. They may have a moment in mind, a feeling they can’t quite name, or just a few words.

## Product Purpose

Help someone turn a thought into a journal entry they want to keep. A successful visit ends with a saved entry. Over time, success means the person returns to write and builds a habit at their own pace.

## Positioning

Mimo is a journal with an AI bunny companion. In the meadow, someone can begin with a single thought and decide whether to write it down or talk it through. Mimo can draw on relevant journal entries in conversation. Insights lets the writer revisit the passages behind a recurring theme and use a related question to start another entry.

## Operating Context

- Visitors can try a chat with sample replies before signing in. The preview does not save messages.
- After Google sign-in, people can skip any onboarding question, choose how Mimo speaks to them, and start with a writing prompt or head to the meadow.
- On Home, **Write in journal** opens an unsaved draft. **Send to Mimo** sends the thought to Talk. Signed-in chats are saved separately in Conversations.
- In Journals, a few words are enough to save an entry. A title and sticker are optional. People can search, reread, and edit their entries.

## Capabilities and Constraints

- Keep unsaved journal text out of URLs, browser history, and persisted account state. Preserve the draft if saving fails.
- Talk uses recent conversation history, preferences, and relevant excerpts from the writer’s own journal. Indexing takes time. Never promise immediate or complete recall.
- Insights matches words in journal entries over a selected period. Show the source passages and let the writer decide what a pattern means.
- New entries earn carrots for accessories and visits from Pip and Clover in the meadow.

## Brand Commitments

Keep Mimo the bunny, the meadow, and a gentle, pressure-free voice. Speak plainly and respond to the particular detail someone shared. Let playfulness follow their mood. If they ask Mimo to just listen, leave out advice and follow-up questions. Be clear that Mimo is AI. Avoid diagnoses, forced reassurance, and guilt about time away.

## Evidence on Hand

- The [product tour](apps/web/src/features/landing/Landing.jsx) uses a sample journal entry about a walk home to illustrate Talk and Insights.
- [Mimo’s voice and boundaries](apps/api/src/modules/reflection/personality.ts) and [bunny artwork](apps/web/src/features/mascot/engine/mimo/mimo.svg) define the companion.
- Mimo celebrates the first saved entry with a full-screen meadow scene on [desktop](docs/screenshots/first-entry-desktop.jpg) and [mobile](docs/screenshots/first-entry-mobile.jpg). Continue returns to the saved entry.
- [Check-in tests](apps/web/test/check-ins.test.mjs) and [Insights tests](apps/web/test/insights.test.mjs) document how prompts and themes use personal context.

## Product Principles

1. Make the first line easy. Offer a specific, skippable opening and leave room for the writer’s own subject.
2. Let the writer choose what happens to their words. Keep drafting, saving, and sending distinct.
3. Ground reflection in what the person actually wrote. Leave interpretation to them.
4. Make returning easy after a gap. Keep rewards secondary to the act of writing.

## Accessibility & Inclusion

Support keyboard and touch input, visible focus, and screen-reader labels. Respect reduced motion by keeping Mimo’s expressions readable in still poses and making dialogue available without waiting for animation.
