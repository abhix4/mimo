import { env, applyD1Migrations } from 'cloudflare:test';
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { indexThoughts, dispatchIndexing } from '../src/jobs/index-thoughts';
import { Hono } from 'hono';
import { profileSchema } from '@wishper/contracts';
import { profileRoutes } from '../src/modules/profile/routes';
import type { AppEnv } from '../src/env';
import { app } from '../src/index';
import { saveThought, removeThought, listThoughts } from '../src/modules/thoughts/service';
import type { Bindings } from '../src/env';
const bindings = env as unknown as Bindings;
beforeAll(async () => { await applyD1Migrations(env.DB, env.TEST_MIGRATIONS); });
describe('API boundaries', () => {
  it('exposes health without authentication', async () => {
    const res = await app.request('/health', {}, bindings);
    expect(res.status).toBe(200);
  });
  it.each(['/api/profile', '/api/thoughts', '/api/chat', '/thoughts/get', '/chat'])('rejects unauthenticated access to %s', async path => {
    const res = await app.request(path, { method: path === '/api/thoughts' ? 'GET' : 'POST' }, bindings);
    expect(res.status).toBe(401);
  });
  it('rejects forged tokens', async () => {
    const res = await app.request('/api/thoughts', { headers: { Authorization: 'Bearer forged' } }, bindings);
    expect(res.status).toBe(401);
  });
});
describe('thought ownership and durable indexing', () => {
  it('advances by date and ID across concurrent journal changes, ties and undated entries', async () => {
    const user = 'insights-owner';
    const add = (id: string, date: number | null, owner = user) => env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at) VALUES (?, ?, ?, ?)').bind(id, 'Note', owner, date);
    await env.DB.batch([add('c', 101), add('b', 100), add('a', 100), add('y', null), add('x', null), add('z', null, 'another')]);
    const first = await listThoughts(bindings, user, 2);
    expect(first.map(t => t.id)).toEqual(['c', 'b']);
    await env.DB.batch([add('d', 102), add('e', 103), env.DB.prepare("DELETE FROM thoughts WHERE id='b'")]);
    const second = await listThoughts(bindings, user, 2, 0, first[1]);
    expect(second.map(t => t.id)).toEqual(['a', 'y']);
    const last = await listThoughts(bindings, user, 2, 0, second[1]);
    expect(last.map(t => t.id)).toEqual(['x']);
  });
  it('prevents another user from reading, updating, or deleting a thought', async () => {
    const saved = await saveThought(bindings, 'owner', 'Private memory');
    const id = saved![0].id;
    expect(await listThoughts(bindings, 'other')).toEqual([]);
    expect(await saveThought(bindings, 'other', 'Hijacked', id)).toBeNull();
    expect(await removeThought(bindings, 'other', id)).toBe(false);
    expect((await listThoughts(bindings, 'owner'))[0].content).toBe('Private memory');
  });
  it('records indexing tasks atomically and replaces them on edit/delete', async () => {
    const saved = await saveThought(bindings, 'owner', 'Original');
    const id = saved![0].id;
    await saveThought(bindings, 'owner', 'Edited', id);
    const task = await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first();
    expect(task).toMatchObject({ version: 2, operation: 'upsert' });
    expect(await removeThought(bindings, 'owner', id)).toBe(true);
    expect(await env.DB.prepare('SELECT * FROM thoughts WHERE id = ?').bind(id).first()).toBeNull();
    expect(await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first()).toMatchObject({ operation: 'delete', version: 3 });
  });
});

describe('indexing recovery', () => {
  it('keeps failed tasks and retries successfully, including vector deletion', async () => {
    const saved = await saveThought(bindings, 'owner', 'Index me');
    const id = saved![0].id;
    const upsert = vi.fn().mockRejectedValueOnce(new Error('unavailable')).mockResolvedValue({});
    const deleteByIds = vi.fn().mockResolvedValue({});
    const configured = { ...bindings, AI: { run: vi.fn().mockResolvedValue({ data: [[0.1, 0.2]] }) }, VECTORIZE: { upsert, deleteByIds } } as unknown as Bindings;
    await expect(indexThoughts(configured, id)).rejects.toThrow('Indexing task failed');
    expect(await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first()).not.toBeNull();
    await indexThoughts(configured, id);
    expect(upsert).toHaveBeenLastCalledWith([expect.objectContaining({ id, metadata: { thoughtId: id, createdBy: 'owner', version: 1 } })]);
    expect(await env.DB.prepare('SELECT indexed_version FROM thoughts WHERE id = ?').bind(id).first()).toMatchObject({ indexed_version: 1 });
    expect(await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first()).toBeNull();
    await indexThoughts(configured, id);
    expect(upsert).toHaveBeenCalledTimes(2);
    await removeThought(bindings, 'owner', id);
    await indexThoughts(configured, id);
    expect(deleteByIds).toHaveBeenCalledWith([id]);
    expect(await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first()).toBeNull();
  });
  it('preserves newer tasks when a thought changes during embedding', async () => {
    const saved = await saveThought(bindings, 'owner', 'First version');
    const id = saved![0].id;
    const configured = { ...bindings, AI: { run: vi.fn().mockImplementation(async () => {
      await saveThought(bindings, 'owner', 'New version', id);
      return { data: [[0.1, 0.2]] };
    }) }, VECTORIZE: { upsert: vi.fn().mockResolvedValue({}) } } as unknown as Bindings;
    await indexThoughts(configured, id);
    expect(await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(id).first()).toMatchObject({ version: 2 });
    expect(await env.DB.prepare('SELECT indexed_version FROM thoughts WHERE id = ?').bind(id).first()).toMatchObject({ indexed_version: null });
  });
  it('retains outbox records if queue dispatch fails', async () => {
    await saveThought(bindings, 'owner', 'Awaiting queue');
    const configured = { ...bindings, INDEXING_QUEUE: { sendBatch: vi.fn().mockRejectedValue(new Error('queue unavailable')) } } as unknown as Bindings;
    await expect(dispatchIndexing(configured)).rejects.toThrow('queue unavailable');
    expect((await env.DB.prepare('SELECT * FROM indexing_tasks').all()).results.length).toBeGreaterThan(0);
  });
});

describe('onboarding profiles', () => {
  function asUser(userId: string) {
    const router = new Hono<AppEnv>();
    router.use('*', async (c, next) => { c.set('userId', userId); await next(); });
    router.route('/profile', profileRoutes);
    router.onError((_error, c) => c.json({ error: 'Invalid request' }, 400));
    return router;
  }
  const profile = { name: 'Alex', age: null, gender: null, genderDescription: '', goals: ['Make time to reflect'], visitReason: null, expressionStyle: null, conversationTone: null };
  it('returns null for a new user', async () => {
    const response = await asUser('new-user').request('/profile', {}, bindings);
    expect(await response.json()).toEqual({ profile: null });
  });
  it('saves, retrieves, and updates a profile without exposing it to another user', async () => {
    const owner = asUser('profile-owner');
    const save = await owner.request('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, userId: 'someone-else' }) }, bindings);
    expect(save.status).toBe(200);
    expect(await (await owner.request('/profile', {}, bindings)).json()).toEqual({ profile });
    expect(await (await asUser('someone-else').request('/profile', {}, bindings)).json()).toEqual({ profile: null });
    await owner.request('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, name: 'New name', age: 29, gender: 'Non-binary' }) }, bindings);
    expect(await (await owner.request('/profile', {}, bindings)).json()).toEqual({ profile: { ...profile, name: 'New name', age: 29, gender: 'Non-binary' } });
  });
  it('round-trips merged onboarding preferences and optional skipped goals', async () => {
    const owner = asUser('onboarding-owner');
    const completed = { ...profile, age: 25, gender: 'Non-binary', goals: ['Understand my feelings'], visitReason: 'feelings', expressionStyle: 'both', conversationTone: 'gentle' };
    const response = await owner.request('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(completed) }, bindings);
    expect(response.status).toBe(200);
    expect(await (await owner.request('/profile', {}, bindings)).json()).toEqual({ profile: completed });
    const skipped = { ...profile, goals: [] };
    expect((await owner.request('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(skipped) }, bindings)).status).toBe(200);
    expect(await (await owner.request('/profile', {}, bindings)).json()).toEqual({ profile: skipped });
  });
  it.each([
    { ...profile, name: ' ' }, { ...profile, age: 0 }, { ...profile, age: 150 }, { ...profile, age: 22.5 },
    { ...profile, visitReason: 'unsupported' }, { ...profile, expressionStyle: 'unsupported' }, { ...profile, conversationTone: 'unsupported' }, { ...profile, goals: ['unsupported'] }, { ...profile, gender: 'Self-describe' },
  ])('rejects invalid setup data', async invalid => {
    expect(profileSchema.safeParse(invalid).success).toBe(false);
    const response = await asUser('invalid-profile').request('/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(invalid) }, bindings);
    expect(response.status).toBe(400);
    expect(await (await asUser('invalid-profile').request('/profile', {}, bindings)).json()).toEqual({ profile: null });
  });
});

describe('chat journal retrieval', () => {
  async function reflectAs(userId: string, vectorQuery = vi.fn().mockResolvedValue({ matches: [] })) {
    const { reflectionRoutes } = await import('../src/modules/reflection/routes');
    const run = vi.fn().mockImplementation(async model => model.includes('bge')
      ? { data: [[0.1, 0.2]] }
      : { response: 'I found your journal entry.' });
    const configured = { ...bindings, AI: { run }, VECTORIZE: { query: vectorQuery } } as unknown as Bindings;
    const router = new Hono<AppEnv>();
    router.use('*', async (c, next) => { c.set('userId', userId); await next(); });
    router.route('/chat', reflectionRoutes);
    const response = await router.request('/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'What did I write?' }),
    }, configured);
    return { response, run };
  }

  it('supplies saved entries before their vectors are indexed', async () => {
    await saveThought(bindings, 'chat-pending', 'I visited the botanical garden.');
    await saveThought(bindings, 'chat-stranger', 'A private entry from another account.');
    const { response, run } = await reflectAs('chat-pending');
    expect(response.status).toBe(200);
    const body = await response.json() as { result: { content: string }[] };
    expect(body.result.map(entry => entry.content)).toEqual(['I visited the botanical garden.']);
    const prompt = run.mock.calls.at(-1)![1].messages[1].content;
    expect(prompt).toContain('botanical garden');
    expect(prompt).not.toContain('private entry');
  });

  it('uses current D1 content and rejects foreign vector matches', async () => {
    const own = (await saveThought(bindings, 'chat-owner', 'Old note'))![0];
    const other = (await saveThought(bindings, 'chat-other', 'Private note'))![0];
    await saveThought(bindings, 'chat-owner', 'Updated note', own.id);
    const query = vi.fn().mockResolvedValue({ matches: [{ id: own.id }, { id: other.id }] });
    const { response } = await reflectAs('chat-owner', query);
    const body = await response.json() as { result: { content: string }[] };
    expect(body.result.map(entry => entry.content)).toEqual(['Updated note']);
    expect(query.mock.calls[0][1].filter).toEqual({ createdBy: 'chat-owner' });
  });

  it('keeps saved entries available when vector search fails', async () => {
    await saveThought(bindings, 'chat-search-down', 'A walk by the river.');
    const { response } = await reflectAs('chat-search-down', vi.fn().mockRejectedValue(new Error('Unavailable')));
    expect(response.status).toBe(200);
    const body = await response.json() as { result: { content: string }[] };
    expect(body.result[0].content).toBe('A walk by the river.');
  });
});

describe('Mimo conversation requests', () => {
  it('combines signed-in preferences, journal evidence, and history for a follow-up', async () => {
    const { reflectionRoutes } = await import('../src/modules/reflection/routes');
    await saveThought(bindings, 'mimo-context-owner', 'I walked by the river after work.');
    await env.DB.prepare("INSERT INTO user_profiles (user_id, name, age, gender, gender_description, goals, visit_reason, expression_style, conversation_tone, setup_completed_at, updated_at) VALUES (?, ?, NULL, NULL, '', ?, ?, ?, ?, 1, 1)")
      .bind('mimo-context-owner', 'Alex', '["Make time to reflect"]', 'calm', 'conversation', 'gentle').run();
    const run = vi.fn().mockImplementation(async model => model.includes('bge')
      ? { data: [[0.1]] } : { response: 'You wrote about walking by the river.' });
    const router = new Hono<AppEnv>();
    router.use('*', async (c, next) => { c.set('userId', 'mimo-context-owner'); await next(); });
    router.route('/chat', reflectionRoutes);
    const response = await router.request('/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Where was that?', history: [{ role: 'user', content: 'I went for a walk.' }, { role: 'assistant', content: 'How did it feel?' }] }),
    }, { ...bindings, AI: { run }, VECTORIZE: { query: vi.fn().mockResolvedValue({ matches: [] }) } } as unknown as Bindings);
    expect(response.status).toBe(200);
    const messages = run.mock.calls.at(-1)![1].messages;
    const packet = JSON.parse(messages[1].content);
    expect(packet.preferences.conversationTone).toBe('gentle');
    expect(packet.journalEntries[0].content).toContain('river');
    expect(messages.at(-1).content).toBe('Where was that?');
    expect(messages.some((message: { content: string }) => message.content === 'How did it feel?')).toBe(false);
  });

  it('allows casual conversation without entries when semantic retrieval is unavailable', async () => {
    const { reflectionRoutes } = await import('../src/modules/reflection/routes');
    const run = vi.fn().mockImplementation(async model => {
      if (model.includes('bge')) throw new Error('Embedding unavailable');
      return { response: 'Hey! I was enjoying a little patch of sunshine.' };
    });
    const router = new Hono<AppEnv>();
    router.use('*', async (c, next) => { c.set('userId', 'mimo-new-user'); await next(); });
    router.route('/chat', reflectionRoutes);
    const response = await router.request('/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: 'Hey Mimo!' }) }, { ...bindings, AI: { run } } as unknown as Bindings);
    expect(response.status).toBe(200);
    const body = await response.json() as { result: unknown[]; refinedResponse: { response: string } };
    expect(body.result).toEqual([]);
    expect(body.refinedResponse.response).toContain('Hey!');
  });
});

describe('journal content formats', () => {
  it('keeps legacy text plain and round-trips formatted entries', async () => {
    const plain = (await saveThought(bindings, 'format-owner', 'Literal **stars** and <words>'))![0];
    expect(plain.contentFormat).toBe('plain');
    expect(plain.content).toBe('Literal **stars** and <words>');
    const rich = (await saveThought(bindings, 'format-owner', '# My day\n\nA **small win**.', undefined, 'markdown'))![0];
    expect(rich.contentFormat).toBe('markdown');
    await saveThought(bindings, 'format-owner', '## Updated\n\n- A thought', rich.id, 'markdown');
    const entries = await listThoughts(bindings, 'format-owner');
    expect(entries.find(entry => entry.id === rich.id)).toMatchObject({ contentFormat: 'markdown', content: '## Updated\n\n- A thought' });
    expect(entries.find(entry => entry.id === plain.id)?.content).toBe('Literal **stars** and <words>');
  });
});

describe('journal names', () => {
  it('saves titles and preserves them when an older client omits the field', async () => {
    const saved = (await saveThought(bindings, 'title-owner', 'An evening walk.', undefined, 'markdown', 'Evening notes'))![0];
    expect(saved.title).toBe('Evening notes');
    const edited = (await saveThought(bindings, 'title-owner', 'An updated walk.', saved.id, 'markdown'))![0];
    expect(edited.title).toBe('Evening notes');
    const cleared = (await saveThought(bindings, 'title-owner', 'An updated walk.', saved.id, 'markdown', ''))![0];
    expect(cleared.title).toBe('');
    expect((await listThoughts(bindings, 'another-user')).some(entry => entry.id === saved.id)).toBe(false);
  });
});

describe('journal emojis', () => {
  it('defaults old entries and persists emoji changes without losing them on legacy edits', async () => {
    const original = (await saveThought(bindings, 'emoji-owner', 'A thought.'))![0];
    expect(original.emoji).toBe('📔');
    const edited = (await saveThought(bindings, 'emoji-owner', 'A thought.', original.id, 'plain', 'Evening', '🌙'))![0];
    expect(edited.emoji).toBe('🌙');
    const legacy = (await saveThought(bindings, 'emoji-owner', 'Updated thought.', original.id))![0];
    expect(legacy.emoji).toBe('🌙');
    expect(legacy.title).toBe('Evening');
  });
});

describe('first journal entry', () => {
  it('marks only the first successful creation per account, even after deletion', async () => {
    const first = (await saveThought(bindings, 'first-owner', 'Morning walk'))![0];
    expect(first).toMatchObject({ isFirstEntry: true });
    expect((await listThoughts(bindings, 'first-owner'))[0]).not.toHaveProperty('isFirstEntry');
    const edited = await saveThought(bindings, 'first-owner', 'Long walk', first.id);
    expect(edited![0]).not.toHaveProperty('isFirstEntry');
    await removeThought(bindings, 'first-owner', first.id);
    expect((await saveThought(bindings, 'first-owner', 'Another day'))![0]).not.toHaveProperty('isFirstEntry');
    expect((await saveThought(bindings, 'another-owner', 'Hello'))![0]).toMatchObject({ isFirstEntry: true });
  });

  it('recognizes entries written before carrot rewards existed', async () => {
    await env.DB.prepare("INSERT INTO thoughts (id, content, created_by) VALUES ('old', 'Earlier note', 'legacy-owner')").run();
    expect((await saveThought(bindings, 'legacy-owner', 'Today'))![0]).not.toHaveProperty('isFirstEntry');
  });

  it('celebrates only one of two simultaneous new entries', async () => {
    const entries = await Promise.all(['One', 'Two'].map(content => saveThought(bindings, 'first-race', content)));
    expect(entries.filter(result => 'isFirstEntry' in result![0])).toHaveLength(1);
  });
});

describe('journal carrot rewards', () => {
  async function balance(user: string) {
    const row = await bindings.DB.prepare('SELECT COALESCE(SUM(carrots), 0) AS carrots FROM journal_rewards WHERE user_id = ?').bind(user).first<{ carrots: number }>();
    return row!.carrots;
  }
  it('awards five per creation and none for edits, deletion, or failed updates', async () => {
    const journal = (await saveThought(bindings, 'reward-owner', 'A new journal'))![0];
    expect(await balance('reward-owner')).toBe(5);
    await saveThought(bindings, 'reward-owner', 'Edited', journal.id);
    expect(await balance('reward-owner')).toBe(5);
    expect(await saveThought(bindings, 'reward-owner', 'Missing', 'missing')).toBeNull();
    expect(await balance('reward-owner')).toBe(5);
    await removeThought(bindings, 'reward-owner', journal.id);
    expect(await balance('reward-owner')).toBe(5);
    expect(await balance('other-reward-owner')).toBe(0);
  });

  it('does not duplicate an entry or award on concurrent create retries', async () => {
    const creationId = crypto.randomUUID();
    const create = () => saveThought(bindings, 'reward-retry', 'One entry', undefined, 'plain', '', '📔', creationId);
    const results = await Promise.all([create(), create()]);
    expect(results[0]![0].id).toBe(creationId);
    expect(results[1]![0].id).toBe(creationId);
    expect(results.filter(result => 'isFirstEntry' in result![0])).toHaveLength(1);
    expect((await listThoughts(bindings, 'reward-retry')).length).toBe(1);
    expect(await balance('reward-retry')).toBe(5);
    await expect(saveThought(bindings, 'reward-retry', 'Changed request', undefined, 'plain', '', '📔', creationId)).rejects.toMatchObject({ status: 409 });
    await removeThought(bindings, 'reward-retry', creationId);
    expect(await create()).toBeNull();
    expect(await balance('reward-retry')).toBe(5);
    expect(await saveThought(bindings, 'reward-stranger', 'One entry', undefined, 'plain', '', '📔', creationId)).toBeNull();
    expect(await balance('reward-stranger')).toBe(0);
  });

  it('rolls back journal creation if the reward cannot be recorded', async () => {
    await bindings.DB.prepare("CREATE TRIGGER fail_reward BEFORE INSERT ON journal_rewards WHEN NEW.user_id = 'reward-failure' BEGIN SELECT RAISE(ABORT, 'test failure'); END").run();
    try {
      await expect(saveThought(bindings, 'reward-failure', 'Should roll back')).rejects.toThrow();
      expect(await listThoughts(bindings, 'reward-failure')).toEqual([]);
      expect(await balance('reward-failure')).toBe(0);
    } finally {
      await bindings.DB.prepare('DROP TRIGGER fail_reward').run();
    }
    const retried = await saveThought(bindings, 'reward-failure', 'Saved on retry');
    expect(retried![0]).toMatchObject({ isFirstEntry: true });
  });

  it('protects the balance endpoint with authentication', async () => {
    expect((await app.request('/api/rewards', {}, bindings)).status).toBe(401);
  });
});
