import { conversationRoutes } from './modules/conversations/routes';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { ZodError } from '@wishper/contracts';
import { authenticate } from './middleware/auth';
import { rateLimit } from './middleware/rate-limit';
import { profileRoutes } from './modules/profile/routes';
import { thoughtRoutes, legacyThoughtRoutes } from './modules/thoughts/routes';
import { reflectionRoutes } from './modules/reflection/routes';
import { indexThoughts, dispatchIndexing } from './jobs/index-thoughts';
import type { AppEnv, Bindings } from './env';
export const app = new Hono<AppEnv>();
app.use('*', cors({ origin: (origin, c) => origin === c.env.WEB_ORIGIN ? origin : undefined, exposeHeaders: ['Retry-After'] }));
app.use('*', bodyLimit({ maxSize: 65536 }));
app.get('/health', c => c.json({ status: 'ok' }));
app.use('/api/*', authenticate, rateLimit);
app.use('/thoughts/*', authenticate, rateLimit);
app.use('/chat', authenticate, rateLimit);
app.get('/api/rewards', async c => {
  const row = await c.env.DB.prepare('SELECT COALESCE(SUM(carrots), 0) AS carrots FROM journal_rewards WHERE user_id = ?').bind(c.get('userId')).first<{ carrots: number }>();
  return c.json({ carrots: row?.carrots ?? 0 });
});
app.route('/api/profile', profileRoutes);
app.route('/api/thoughts', thoughtRoutes);
app.route('/thoughts', legacyThoughtRoutes);
app.route('/api/conversations', conversationRoutes);
app.route('/api/chat', reflectionRoutes);
app.route('/chat', reflectionRoutes);
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
  if (error instanceof ZodError || error instanceof SyntaxError) return c.json({ error: 'Invalid request' }, 400);
  return c.json({ error: 'Internal server error' }, 500);
});
export default {
  fetch: app.fetch,
  scheduled: (_event: ScheduledController, env: Bindings, ctx: ExecutionContext) => { ctx.waitUntil(dispatchIndexing(env)); },
  queue: async (batch: MessageBatch<{ thoughtId: string }>, env: Bindings) => {
    for (const message of batch.messages) {
      try { await indexThoughts(env, message.body.thoughtId); message.ack(); }
      catch { message.retry({ delaySeconds: 60 }); }
    }
  },
};
