import { HTTPException } from 'hono/http-exception';
import { and, desc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { thoughts } from '../../db/thoughts';
import type { Bindings } from '../../env';
export function listThoughts(env: Bindings, userId: string, limit = 50, offset = 0) {
  return drizzle(env.DB).select().from(thoughts).where(eq(thoughts.createdBy, userId)).orderBy(desc(thoughts.createdAt), desc(thoughts.id)).limit(limit).offset(offset);
}
export async function saveThought(env: Bindings, userId: string, content: string, id?: string, contentFormat: 'plain' | 'markdown' = 'plain', title?: string, emoji?: string, creationId?: string) {
  const thoughtId = id ?? creationId ?? crypto.randomUUID();
  const now = Date.now();
  const mutation = id
    ? env.DB.prepare('UPDATE thoughts SET emoji = COALESCE(?, emoji), title = COALESCE(?, title), content = ?, content_format = ?, updated_at = ?, content_version = content_version + 1 WHERE id = ? AND created_by = ? RETURNING id').bind(emoji ?? null, title ?? null, content, contentFormat, now, id, userId)
    : env.DB.prepare('INSERT INTO thoughts (id, content, created_by, created_at, updated_at, content_format, title, emoji) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM journal_rewards WHERE journal_id = ?) ON CONFLICT(id) DO NOTHING RETURNING id').bind(thoughtId, content, userId, now, now, contentFormat, title ?? '', emoji ?? '📔', thoughtId);
  const [result] = await env.DB.batch([
    mutation,
    ...(!id ? [env.DB.prepare('INSERT INTO journal_rewards (journal_id, user_id, carrots, created_at) SELECT id, created_by, 5, ? FROM thoughts WHERE id = ? AND created_by = ? AND changes() > 0 ON CONFLICT(journal_id) DO NOTHING').bind(now, thoughtId, userId)] : []),
    env.DB.prepare("INSERT INTO indexing_tasks (thought_id, user_id, version, operation) SELECT id, created_by, content_version, 'upsert' FROM thoughts WHERE id = ? AND created_by = ? ON CONFLICT(thought_id) DO UPDATE SET version = excluded.version, operation = 'upsert'").bind(thoughtId, userId),
  ]);
  if (!result.results.length) {
    if (id) return null;
    const existing = await drizzle(env.DB).select().from(thoughts).where(and(eq(thoughts.id, thoughtId), eq(thoughts.createdBy, userId)));
    if (!existing.length) return null;
    const saved = existing[0];
    if (saved.content !== content || saved.contentFormat !== contentFormat || saved.title !== (title ?? '') || saved.emoji !== (emoji ?? '📔')) {
      throw new HTTPException(409, { message: 'This entry was already saved with different content. Reload your journal before editing it.' });
    }
    return existing;
  }
  // The outbox above is durable. Send immediately so local development and new
  // entries do not have to wait for the scheduled outbox dispatcher.
  try {
    await env.INDEXING_QUEUE.send({ thoughtId });
  } catch {
    // A scheduled dispatch can retry the already-committed outbox task.
  }
  return drizzle(env.DB).select().from(thoughts).where(and(eq(thoughts.id, thoughtId), eq(thoughts.createdBy, userId)));
}
export async function removeThought(env: Bindings, userId: string, id: string) {
  const [, deleted] = await env.DB.batch([
    env.DB.prepare("INSERT INTO indexing_tasks (thought_id, user_id, version, operation) SELECT id, created_by, content_version + 1, 'delete' FROM thoughts WHERE id = ? AND created_by = ? ON CONFLICT(thought_id) DO UPDATE SET version = excluded.version, operation = 'delete'").bind(id, userId),
    env.DB.prepare('DELETE FROM thoughts WHERE id = ? AND created_by = ? RETURNING id').bind(id, userId),
  ]);
  return deleted.results.length > 0;
}
