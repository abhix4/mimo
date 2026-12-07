import { Hono } from 'hono';
import { chatSchema } from '@wishper/contracts';
import type { AppEnv } from '../../env';
import { createConversation, sendMessage } from '../conversations/service';

// Compatibility endpoint. Client-supplied history is ignored.
export const reflectionRoutes = new Hono<AppEnv>();
reflectionRoutes.post('/', async c => {
  const { query, conversationId, requestId } = chatSchema.parse(await c.req.json());
  const id = conversationId ?? crypto.randomUUID();
  if (!conversationId) await createConversation(c.env, c.get('userId'), id);
  const reply = await sendMessage(c.env, c.get('userId'), id, requestId ?? crypto.randomUUID(), query);
  return c.json({ conversationId: id, requestId: reply.requestId, result: reply.result ?? [], refinedResponse: { response: reply.response } });
});
