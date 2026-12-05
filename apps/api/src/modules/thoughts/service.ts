import { and, desc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { thoughts } from '../../db/thoughts';
import type { Bindings } from '../../env';
export function listThoughts(env: Bindings, userId: string, limit = 50, offset = 0) {
  return drizzle(env.DB).select().from(thoughts).where(eq(thoughts.createdBy, userId)).orderBy(desc(thoughts.createdAt), desc(thoughts.id)).limit(limit).offset(offset);
}
export async function saveThought(env: Bindings, userId: string, content: string, id?: string) {
  const thoughtId = id ?? crypto.randomUUID();
  const now = Date.now();
  const mutation = id
    ? env.DB.prepare('UPDATE thoughts SET content = ?, updated_at = ?, content_version = content_version + 1 WHERE id = ? AND created_by = ? RETURNING id').bind(content, now, id, userId)
    : env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(thoughtId, content, userId, now, now);
  const [result] = await env.DB.batch([
    mutation,
    env.DB.prepare("INSERT INTO indexing_tasks (thought_id, user_id, version, operation) SELECT id, created_by, content_version, 'upsert' FROM thoughts WHERE id = ? AND created_by = ? ON CONFLICT(thought_id) DO UPDATE SET version = excluded.version, operation = 'upsert'").bind(thoughtId, userId),
  ]);
  if (!result.results.length) return null;
  return drizzle(env.DB).select().from(thoughts).where(and(eq(thoughts.id, thoughtId), eq(thoughts.createdBy, userId)));
}
export async function removeThought(env: Bindings, userId: string, id: string) {
  const [, deleted] = await env.DB.batch([
    env.DB.prepare("INSERT INTO indexing_tasks (thought_id, user_id, version, operation) SELECT id, created_by, content_version + 1, 'delete' FROM thoughts WHERE id = ? AND created_by = ? ON CONFLICT(thought_id) DO UPDATE SET version = excluded.version, operation = 'delete'").bind(id, userId),
    env.DB.prepare('DELETE FROM thoughts WHERE id = ? AND created_by = ? RETURNING id').bind(id, userId),
  ]);
  return deleted.results.length > 0;
}
