import { env, applyD1Migrations } from 'cloudflare:test';
import { expect, it } from 'vitest';

it('migrates legacy thoughts with missing timestamps without losing entries or indexing tasks', async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, 1));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at) VALUES (?, ?, ?, ?)')
      .bind('dated', 'An older entry', 'owner', 1700000000000),
    env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at) VALUES (?, ?, ?, ?)')
      .bind('undated', 'An entry without a date', 'owner', null),
    env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at) VALUES (?, ?, ?, ?)')
      .bind('unowned', 'An entry without an owner', null, null),
  ]);

  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

  const rows = await env.DB.prepare('SELECT id, content, created_by, created_at, updated_at, content_version, indexed_version FROM thoughts ORDER BY id').all();
  expect(rows.results).toEqual([
    { id: 'dated', content: 'An older entry', created_by: 'owner', created_at: 1700000000000, updated_at: 1700000000000, content_version: 1, indexed_version: null },
    { id: 'undated', content: 'An entry without a date', created_by: 'owner', created_at: null, updated_at: 0, content_version: 1, indexed_version: null },
    { id: 'unowned', content: 'An entry without an owner', created_by: null, created_at: null, updated_at: 0, content_version: 1, indexed_version: null },
  ]);
  const tasks = await env.DB.prepare('SELECT thought_id, user_id, version, operation FROM indexing_tasks ORDER BY thought_id').all();
  expect(tasks.results).toEqual([
    { thought_id: 'dated', user_id: 'owner', version: 1, operation: 'upsert' },
    { thought_id: 'undated', user_id: 'owner', version: 1, operation: 'upsert' },
  ]);
  // A deployment retry must skip migrations already applied successfully.
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  expect((await env.DB.prepare('SELECT COUNT(*) AS count FROM thoughts').first())?.count).toBe(3);
});
