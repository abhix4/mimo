import { Hono } from 'hono';
import { isCheckInId, z, type CheckInId } from '@wishper/contracts';
import type { AppEnv } from '../../env';
import { createConversation, ownConversation, readMessages, sendMessage, type StoredConversation } from './service';

const identifier = z.string().uuid();
const sendSchema = z.object({
  query: z.string().trim().min(1).max(2000),
  requestId: identifier,
  checkInId: z.custom<CheckInId>(isCheckInId).optional(),
  timeZone: z.string().max(80).optional(),
});
export const conversationRoutes = new Hono<AppEnv>();
conversationRoutes.get('/', async c => {
  const offset = z.coerce.number().int().min(0).parse(c.req.query('offset') ?? 0);
  const rows = await c.env.DB.prepare('SELECT id, title, created_at, updated_at FROM conversations WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 51 OFFSET ?')
    .bind(c.get('userId'), offset).all<StoredConversation>();
  return c.json({ conversations: rows.results.slice(0, 50), hasMore: rows.results.length > 50 });
});
conversationRoutes.post('/', async c => {
  const { id } = z.object({ id: identifier }).parse(await c.req.json());
  return c.json(await createConversation(c.env, c.get('userId'), id), 201);
});
conversationRoutes.get('/:id', async c => {
  const id = identifier.parse(c.req.param('id'));
  const before = z.coerce.number().int().positive().parse(c.req.query('before') ?? Number.MAX_SAFE_INTEGER);
  const conversation = await ownConversation(c.env, c.get('userId'), id);
  return c.json({ conversation, ...await readMessages(c.env, c.get('userId'), id, 100, before) });
});
conversationRoutes.post('/:id/messages', async c => {
  const { query, requestId, checkInId, timeZone } = sendSchema.parse(await c.req.json());
  const { response, conversationId } = await sendMessage(c.env, c.get('userId'), identifier.parse(c.req.param('id')), requestId, query, checkInId, timeZone);
  return c.json({ response, conversationId, requestId });
});
conversationRoutes.delete('/:id', async c => {
  const id = identifier.parse(c.req.param('id'));
  await ownConversation(c.env, c.get('userId'), id);
  await c.env.DB.prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?').bind(id, c.get('userId')).run();
  return c.json({ deleted: true });
});
