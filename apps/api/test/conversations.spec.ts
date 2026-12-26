import { env, applyD1Migrations } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { mimoCheckIns } from '@wishper/contracts';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv, Bindings } from '../src/env';
import { conversationRoutes } from '../src/modules/conversations/routes';
import { app } from '../src/index';
import { createConversation, sendMessage } from '../src/modules/conversations/service';
import { buildMimoMessages, ContextBudgetError } from '../src/modules/reflection/context';
import { saveThought } from '../src/modules/thoughts/service';

beforeAll(async () => { await applyD1Migrations(env.DB, env.TEST_MIGRATIONS); });
function setup(userId = 'owner') {
  const run = vi.fn().mockImplementation(async model => model.includes('bge') ? { data: [[0.1]] } : { response: 'A saved Mimo reply.' });
  const bindings = { ...env, AI: { run }, VECTORIZE: { query: vi.fn().mockResolvedValue({ matches: [] }) } } as unknown as Bindings;
  const router = new Hono<AppEnv>();
  router.use('*', async (c, next) => { c.set('userId', userId); await next(); });
  router.route('/conversations', conversationRoutes);
  router.onError((error, c) => error instanceof HTTPException ? c.json({ error: error.message }, error.status) : c.json({ error: error.message }, 500));
  const request = (path: string, method = 'GET', body?: unknown) => router.request('/conversations' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }, bindings);
  return { bindings, request, run };
}
describe('persistent conversations', () => {
  it('finds a detail beyond the recent window and first passage without semantic search', async () => {
    const user = 'recall-owner';
    const { bindings, request, run } = setup(user);
    vi.mocked(bindings.VECTORIZE.query).mockRejectedValue(new Error('offline'));
    const old = (await saveThought(bindings, user, 'A day indoors. '.repeat(300) + 'Saw a kingfisher by the lake.'))![0];
    await env.DB.prepare('UPDATE thoughts SET updated_at=1, indexed_version=content_version WHERE id=?').bind(old.id).run();
    await saveThought(bindings, 'someone-else', 'My private kingfisher photo.');
    for (let i = 0; i < 6; i++) await saveThought(bindings, user, 'Unrelated note ' + i);
    const id = crypto.randomUUID();
    await request('', 'POST', { id });
    const result = await request('/' + id + '/messages', 'POST', {
      query: 'What did I write about the kingfisher?', requestId: crypto.randomUUID(), timeZone: 'America/New_York',
    });
    expect(result.status).toBe(200);
    const packet = JSON.parse(run.mock.calls.at(-1)![1].messages[1].content);
    expect(packet.timeZone).toBe('America/New_York');
    expect(packet.journalEntries.map((entry: any) => entry.id)).toEqual([old.id]);
    expect(packet.journalEntries[0].content).toContain('kingfisher by the lake');
  });

  it('preserves semantic order through the database lookup and skips journal search for greetings', async () => {
    const user = 'rank-owner';
    const { bindings, run } = setup(user);
    const ids = [crypto.randomUUID(), crypto.randomUUID()].sort().reverse();
    for (const id of ids) await saveThought(bindings, user, 'Walking home', undefined, 'plain', '', undefined, id);
    const query = vi.mocked(bindings.VECTORIZE.query);
    query.mockResolvedValue({ count: ids.length, matches: ids.map(id => ({ id, score: .87 })) });
    const id = crypto.randomUUID();
    await createConversation(bindings, user, id);
    await sendMessage(bindings, user, id, crypto.randomUUID(), 'Hey Mimo!');
    expect(query).not.toHaveBeenCalled();
    expect(JSON.parse(run.mock.calls.at(-1)![1].messages[1].content).journalEntries).toEqual([]);
    await sendMessage(bindings, user, id, crypto.randomUUID(), 'What did I write?');
    const packet = JSON.parse(run.mock.calls.at(-1)![1].messages[1].content);
    expect(packet.journalEntries.map((entry: any) => entry.id)).toEqual(ids);
  });

  it('continues with a completed chat turn when the optional profile cannot be read', async () => {
    const user = 'broken-profile';
    const { bindings, run } = setup(user);
    await env.DB.prepare("INSERT INTO user_profiles (user_id, name, goals, setup_completed_at, updated_at) VALUES (?, 'Alex', 'bad json', 1, 1)").bind(user).run();
    const id = crypto.randomUUID();
    await createConversation(bindings, user, id);
    await expect(sendMessage(bindings, user, id, crypto.randomUUID(), 'Hello')).resolves.toMatchObject({ response: 'A saved Mimo reply.' });
    expect(JSON.parse(run.mock.calls.at(-1)![1].messages[1].content).preferences).toBeNull();
  });

  it('keeps an answered check-in before the user in history, including after retries', async () => {
    const { request, run } = setup('check-in-owner');
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    await request('', 'POST', { id });
    const body = { query: 'The garden.', requestId, checkInId: 'nature' };
    const path = '/' + id + '/messages';
    run.mockImplementation(async model => {
      if (model.includes('bge')) return { data: [[1]] };
      throw new Error('offline');
    });
    expect((await request(path, 'POST', body)).status).toBe(503);
    run.mockResolvedValue({ response: 'What caught your eye?' });
    expect((await request(path, 'POST', { ...body, checkInId: 'learning' })).status).toBe(200);
    expect(run.mock.calls.at(-1)![1].messages.slice(-2)).toEqual([
      { role: 'assistant', content: mimoCheckIns.nature },
      { role: 'user', content: 'The garden.' },
    ]);
    await request(path, 'POST', body);
    const detail = await (await request('/' + id)).json() as any;
    expect(detail.messages.map((m: any) => [m.role, m.content])).toEqual([
      ['assistant', mimoCheckIns.nature], ['user', body.query], ['assistant', 'What caught your eye?'],
    ]);
    expect(detail.conversation.title).toBe(body.query);
  });

  it('creates idempotently, saves roles, resumes, and reuses replies on retry', async () => {
    const { request, run } = setup();
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    expect((await request('', 'POST', { id })).status).toBe(201);
    await request('', 'POST', { id });
    const first = await request('/' + id + '/messages', 'POST', { query: 'Remember this thought', requestId });
    expect(first.status).toBe(200);
    const calls = run.mock.calls.length;
    const retry = await request('/' + id + '/messages', 'POST', { query: 'Remember this thought', requestId });
    expect(retry.status).toBe(200);
    expect(run.mock.calls.length).toBe(calls);
    const detail = await (await request('/' + id)).json() as any;
    expect(detail.messages.map((m: any) => m.role)).toEqual(['user', 'assistant']);
    expect(detail.messages[0].content).toBe('Remember this thought');
    expect(detail.messages[1].status).toBe('complete');
    const list = await (await request('')).json() as any;
    expect(list.conversations[0].id).toBe(id);
    expect((await request('/' + id + '/messages', 'POST', { query: 'Different', requestId })).status).toBe(409);
  });

  it('uses server history in chronological order and supports a fresh empty conversation', async () => {
    const { bindings, run } = setup('history-owner');
    const id = crypto.randomUUID();
    await createConversation(bindings, 'history-owner', id);
    await sendMessage(bindings, 'history-owner', id, crypto.randomUUID(), 'I had a busy morning.');
    await sendMessage(bindings, 'history-owner', id, crypto.randomUUID(), 'What did I say?');
    const messages = run.mock.calls.at(-1)![1].messages;
    expect(messages.slice(-3)).toEqual([
      { role: 'user', content: 'I had a busy morning.' },
      { role: 'assistant', content: 'A saved Mimo reply.' },
      { role: 'user', content: 'What did I say?' },
    ]);
    const fresh = crypto.randomUUID();
    await createConversation(bindings, 'history-owner', fresh);
    expect((await bindings.DB.prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?').bind(fresh).first<any>()).count).toBe(0);
    expect((await bindings.DB.prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?').bind(id).first<any>()).count).toBe(4);
  });

  it('saves failed user messages and retries without duplicates or a fake assistant reply', async () => {
    const { bindings, run } = setup('retry-owner');
    const id = crypto.randomUUID(), key = crypto.randomUUID();
    await createConversation(bindings, 'retry-owner', id);
    run.mockImplementation(async model => { if (model.includes('bge')) return { data: [[0.1]] }; throw new Error('AI offline'); });
    await expect(sendMessage(bindings, 'retry-owner', id, key, 'Please listen')).rejects.toMatchObject({ status: 503 });
    const rows = await bindings.DB.prepare('SELECT role, status FROM messages WHERE conversation_id = ?').bind(id).all();
    expect(rows.results).toEqual([{ role: 'user', status: 'failed' }]);
    run.mockResolvedValue({ response: 'I am listening.' });
    await sendMessage(bindings, 'retry-owner', id, key, 'Please listen');
    const count = await bindings.DB.prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?').bind(id).first<any>();
    expect(count.count).toBe(2);
  });

  it('serializes concurrent sends and permits recovery after an expired lease', async () => {
    const { bindings, run } = setup('concurrent-owner');
    const id = crypto.randomUUID(), key = crypto.randomUUID();
    await createConversation(bindings, 'concurrent-owner', id);
    let release!: (value: any) => void;
    let entered!: () => void;
    const ready = new Promise<void>(resolve => { entered = resolve; });
    run.mockImplementation(async model => {
      if (model.includes('bge')) return { data: [[0.1]] };
      entered();
      return new Promise(resolve => { release = resolve; });
    });
    const first = sendMessage(bindings, 'concurrent-owner', id, key, 'One');
    await ready;
    await expect(sendMessage(bindings, 'concurrent-owner', id, key, 'One')).rejects.toMatchObject({ status: 409 });
    release({ response: 'Done' });
    await first;
    await bindings.DB.prepare('UPDATE conversations SET lease_token = ?, lease_until = 1 WHERE id = ?').bind('expired', id).run();
    run.mockResolvedValue({ response: 'Recovered' });
    await expect(sendMessage(bindings, 'concurrent-owner', id, crypto.randomUUID(), 'Two')).resolves.toMatchObject({ response: 'Recovered' });
  });

  it('checks ownership for list, read, send, creation collisions, and deletion', async () => {
    const owner = setup('private-owner'), stranger = setup('stranger');
    const id = crypto.randomUUID();
    await owner.request('', 'POST', { id });
    expect((await stranger.request('/' + id)).status).toBe(404);
    expect((await stranger.request('/' + id, 'DELETE')).status).toBe(404);
    expect((await stranger.request('', 'POST', { id })).status).toBe(404);
    expect((await stranger.request('/' + id + '/messages', 'POST', { query: 'Steal', requestId: crypto.randomUUID() })).status).toBe(404);
    const list = await (await stranger.request('')).json() as any;
    expect(list.conversations).toEqual([]);
    expect((await app.request('/api/conversations', {}, owner.bindings)).status).toBe(401);
    expect((await app.request('/api/conversations/' + id, { method: 'DELETE' }, owner.bindings)).status).toBe(401);
  });

  it('deletes messages with their conversation and prevents replay after deletion', async () => {
    const { bindings, request } = setup('delete-owner');
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    await request('', 'POST', { id });
    await sendMessage(bindings, 'delete-owner', id, requestId, 'Delete me');
    expect((await request('/' + id, 'DELETE')).status).toBe(200);
    expect((await bindings.DB.prepare('SELECT COUNT(*) AS count FROM messages WHERE conversation_id = ?').bind(id).first<any>()).count).toBe(0);
    expect((await request('/' + id)).status).toBe(404);
    await expect(sendMessage(bindings, 'delete-owner', id, requestId, 'Delete me')).rejects.toMatchObject({ status: 404 });
  });

  it('supports chronological pagination and configurable history limits', async () => {
    const { bindings, request, run } = setup('page-owner');
    bindings.CHAT_HISTORY_MESSAGES = '2';
    const id = crypto.randomUUID();
    await createConversation(bindings, 'page-owner', id);
    for (const query of ['First', 'Second', 'Third']) await sendMessage(bindings, 'page-owner', id, crypto.randomUUID(), query);
    const prompt = run.mock.calls.at(-1)![1].messages;
    expect(prompt.slice(2).map((m: any) => m.content)).toEqual(['Second', 'A saved Mimo reply.', 'Third']);
    const detail = await (await request('/' + id)).json() as any;
    const before = detail.messages[2].sequence;
    const earlier = await (await request('/' + id + '?before=' + before)).json() as any;
    expect(earlier.messages.map((m: any) => m.role)).toEqual(['user', 'assistant']);
  });

  it('bounds context while keeping system instructions and the current message', () => {
    const entries = Array.from({ length: 20 }, (_, id) => ({ id: String(id), content: 'x'.repeat(1400), createdAt: 1 }));
    const base = buildMimoMessages('Hello', []);
    const budget = base.reduce((sum, m) => sum + new TextEncoder().encode(m.content).length + 8, 0) + 100;
    const messages = buildMimoMessages('Hello', entries, { tokenBudget: budget });
    expect(messages.at(-1)?.content).toBe('Hello');
    expect(messages[0]).toEqual(base[0]);
    expect(() => buildMimoMessages('Hello', [], { tokenBudget: 1 })).toThrow(ContextBudgetError);
  });
});

describe('conversation recovery boundaries', () => {
  it('releases a stalled generation for retry and ignores its late response', async () => {
    const user = 'deadline-owner';
    const { bindings, run } = setup(user);
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    await createConversation(bindings, user, id);
    let release!: (result: { response: string }) => void;
    let started!: () => void;
    const ready = new Promise<void>(resolve => { started = resolve; });
    run.mockImplementationOnce(() => {
      started();
      return new Promise(resolve => { release = resolve; });
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const pending = sendMessage(bindings, user, id, requestId, 'Hello');
      const failed = expect(pending).rejects.toMatchObject({ status: 503 });
      await ready;
      await vi.advanceTimersByTimeAsync(30_001);
      await failed;
    } finally {
      vi.useRealTimers();
    }
    await sendMessage(bindings, user, id, requestId, 'Hello');
    release({ response: 'Too late' });
    const rows = await bindings.DB.prepare('SELECT content, status FROM messages WHERE conversation_id = ? ORDER BY sequence').bind(id).all();
    expect(rows.results).toEqual([{ content: 'Hello', status: 'complete' }, { content: 'A saved Mimo reply.', status: 'complete' }]);
  });

  it('does not resurrect a conversation deleted while generation is in progress', async () => {
    const { bindings, run } = setup('inflight-delete');
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    await createConversation(bindings, 'inflight-delete', id);
    let complete!: (value: any) => void;
    let started!: () => void;
    const ready = new Promise<void>(resolve => { started = resolve; });
    run.mockImplementation(async model => {
      if (model.includes('bge')) return { data: [[1]] };
      started();
      return new Promise(resolve => { complete = resolve; });
    });
    const pending = sendMessage(bindings, 'inflight-delete', id, requestId, 'A thought');
    await ready;
    await bindings.DB.prepare('DELETE FROM conversations WHERE id = ?').bind(id).run();
    complete({ response: 'Late reply' });
    await expect(pending).rejects.toMatchObject({ status: 409 });
    expect(await bindings.DB.prepare('SELECT id FROM messages WHERE conversation_id = ?').bind(id).first()).toBeNull();
  });

  it('rejects a late completion after another worker takes over an expired lease', async () => {
    const { bindings, run } = setup('lease-owner');
    const id = crypto.randomUUID(), requestId = crypto.randomUUID();
    await createConversation(bindings, 'lease-owner', id);
    let complete!: (value: any) => void;
    let started!: () => void;
    const ready = new Promise<void>(resolve => { started = resolve; });
    run.mockImplementation(async model => {
      if (model.includes('bge')) return { data: [[1]] };
      started();
      return new Promise(resolve => { complete = resolve; });
    });
    const oldWorker = sendMessage(bindings, 'lease-owner', id, requestId, 'A thought');
    await ready;
    await bindings.DB.prepare('UPDATE conversations SET lease_until = 1 WHERE id = ?').bind(id).run();
    run.mockResolvedValue({ response: 'Recovered response' });
    await sendMessage(bindings, 'lease-owner', id, requestId, 'A thought');
    complete({ response: 'Outdated response' });
    await expect(oldWorker).rejects.toMatchObject({ status: 409 });
    const rows = await bindings.DB.prepare("SELECT content FROM messages WHERE conversation_id = ? AND role = 'assistant'").bind(id).all();
    expect(rows.results).toEqual([{ content: 'Recovered response' }]);
  });

  it('can raise the configured history message limit above twelve', () => {
    const history = Array.from({ length: 16 }, (_, index) => ({ role: 'user' as const, content: String(index) }));
    const messages = buildMimoMessages('Now', [], { history, messageLimit: 16 });
    expect(messages.slice(2, -1)).toHaveLength(16);
  });
});
