import type { Bindings } from '../env';
import { embed } from '../integrations/ai';
interface Task { thought_id: string; user_id: string; version: number; operation: 'upsert' | 'delete' }
export async function dispatchIndexing(env: Bindings) {
  const pending = await env.DB.prepare('SELECT thought_id FROM indexing_tasks LIMIT 25').all<{ thought_id: string }>();
  if (pending.results.length) await env.INDEXING_QUEUE.sendBatch(pending.results.map(t => ({ body: { thoughtId: t.thought_id } })));
}
export async function indexThoughts(env: Bindings, thoughtId: string) {
  const tasks = await env.DB.prepare('SELECT * FROM indexing_tasks WHERE thought_id = ?').bind(thoughtId).all<Task>();
  for (const task of tasks.results) {
    try {
      if (task.operation === 'delete') await env.VECTORIZE.deleteByIds([task.thought_id]);
      else {
        const thought = await env.DB.prepare('SELECT title, content, content_version FROM thoughts WHERE id = ? AND created_by = ?').bind(task.thought_id, task.user_id).first<{ title: string; content: string; content_version: number }>();
        if (!thought || thought.content_version !== task.version) continue;
        const values = await embed(thought.title ? thought.title + '\n\n' + thought.content : thought.content, env);
        await env.VECTORIZE.upsert([{ id: task.thought_id, values, metadata: { createdBy: task.user_id, thoughtId: task.thought_id, version: task.version } }]);
      }
      await env.DB.batch([
        env.DB.prepare('UPDATE thoughts SET indexed_version = ? WHERE id = ? AND content_version = ?').bind(task.version, task.thought_id, task.version),
        env.DB.prepare('DELETE FROM indexing_tasks WHERE thought_id = ? AND version = ? AND operation = ?').bind(task.thought_id, task.version, task.operation),
      ]);
    } catch { throw new Error('Indexing task failed'); }
  }
}
