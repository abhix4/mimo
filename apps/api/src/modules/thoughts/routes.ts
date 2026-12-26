import { Hono } from 'hono';
import { createThoughtSchema, contentSchema } from '@wishper/contracts';
import type { AppEnv } from '../../env';
import { listThoughts, saveThought, removeThought } from './service';
export const thoughtRoutes = new Hono<AppEnv>();
thoughtRoutes.get('/', async c => {
  const limit = Number(c.req.query('limit') ?? 50), offset = Number(c.req.query('offset') ?? 0);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) return c.json({ error: 'Invalid pagination' }, 400);
  const id = c.req.query('beforeId'), date = c.req.query('beforeDate');
  if (id === undefined && date === undefined) return c.json(await listThoughts(c.env, c.get('userId'), limit, offset));
  const createdAt = date === 'undated' ? null : Number(date);
  if (offset || !id || id.length > 256 || !date || (createdAt !== null && !Number.isSafeInteger(createdAt))) {
    return c.json({ error: 'Invalid journal cursor' }, 400);
  }
  return c.json(await listThoughts(c.env, c.get('userId'), limit, 0, { id, createdAt }));
});
thoughtRoutes.post('/', async c => {
  const { content, contentFormat, title, emoji, creationId } = createThoughtSchema.parse(await c.req.json());
  const result = await saveThought(c.env, c.get('userId'), content, undefined, contentFormat, title, emoji, creationId);
  return result ? c.json(result, 201) : c.json({ error: 'This creation request is no longer available. Start a new entry.' }, 409);
});
thoughtRoutes.patch('/:id', async c => {
  const { content, contentFormat, title, emoji } = createThoughtSchema.parse(await c.req.json());
  const result = await saveThought(c.env, c.get('userId'), content, c.req.param('id'), contentFormat, title, emoji);
  return result ? c.json(result) : c.json({ error: 'Thought not found' }, 404);
});
thoughtRoutes.delete('/:id', async c => (await removeThought(c.env, c.get('userId'), c.req.param('id'))) ? c.json({ message: 'Successfully deleted' }) : c.json({ error: 'Thought not found' }, 404));
// Temporary adapters preserve the existing UI while clients migrate to REST routes.
export const legacyThoughtRoutes = new Hono<AppEnv>();
legacyThoughtRoutes.post('/get', async c => c.json(await listThoughts(c.env, c.get('userId'))));
legacyThoughtRoutes.post('/add', async c => {
  const body = await c.req.json();
  return c.json(await saveThought(c.env, c.get('userId'), contentSchema.parse(body.thought)), 201);
});
legacyThoughtRoutes.post('/edit', async c => {
  const body = await c.req.json();
  if (typeof body.thoughtId !== 'string' || !body.thoughtId) return c.json({ error: 'Thought ID required' }, 400);
  const result = await saveThought(c.env, c.get('userId'), contentSchema.parse(body.content), body.thoughtId);
  return result ? c.json(result) : c.json({ error: 'Thought not found' }, 404);
});
legacyThoughtRoutes.post('/delete', async c => {
  const body = await c.req.json();
  if (typeof body.thoughtId !== 'string' || !body.thoughtId) return c.json({ error: 'Thought ID required' }, 400);
  return await removeThought(c.env, c.get('userId'), body.thoughtId) ? c.json({ message: 'Successfully deleted' }) : c.json({ error: 'Thought not found' }, 404);
});
