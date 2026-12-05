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
