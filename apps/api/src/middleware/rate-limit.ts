import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';

// All chat aliases share one allowance, including separate conversations.
function isChatRequest(method: string, path: string) {
  return method === 'POST' && (
    /^\/(?:api\/)?chat\/?$/.test(path)
    || /^\/api\/conversations\/[^/]+\/messages\/?$/.test(path)
  );
}

export const rateLimit = createMiddleware<AppEnv>(async (c, next) => {
  // Run after authentication: never trust a client-supplied user ID or token claim.
  const key = c.get('userId');
  const api = await c.env.API_RATE_LIMITER.limit({ key });
  if (!api.success) {
    c.header('Retry-After', '60');
    return c.json({ error: 'Too many requests. Please try again in a minute.' }, 429);
  }
  if (isChatRequest(c.req.method, c.req.path)) {
    const chat = await c.env.CHAT_RATE_LIMITER.limit({ key });
    if (!chat.success) {
      c.header('Retry-After', '60');
      return c.json({ error: 'Too many messages. Please try again in a minute.' }, 429);
    }
  }
  await next();
});
