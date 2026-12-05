import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { chatSchema } from '@wishper/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { AppEnv } from '../../env';
import { thoughts } from '../../db/thoughts';
import { embed, answer } from '../../integrations/ai';
export const reflectionRoutes = new Hono<AppEnv>();
reflectionRoutes.post('/', async c => {
  const { query } = chatSchema.parse(await c.req.json());
  const userId = c.get('userId');
  let vector: number[];
  try {
    vector = await embed(query, c.env);
  } catch {
    throw new HTTPException(503, { message: 'Mimo’s embedding service is unavailable. Please try again.' });
  }
  let ids: string[];
  try {
    const matches = await c.env.VECTORIZE.query(vector, { topK: 5, filter: { createdBy: userId }, returnMetadata: 'all' });
    ids = matches.matches.map(match => match.id);
  } catch {
    throw new HTTPException(503, { message: 'Journal search is unavailable. Please try again.' });
  }
  const result = ids.length ? await drizzle(c.env.DB).select().from(thoughts).where(and(eq(thoughts.createdBy, userId), inArray(thoughts.id, ids))) : [];
  const context = JSON.stringify(result.map(t => ({ id: t.id, content: t.content, createdAt: t.createdAt }))).slice(0, 30000);
  try {
    return c.json({ result, refinedResponse: await answer(query, context, c.env) });
  } catch {
    throw new HTTPException(503, { message: 'Mimo’s response service is unavailable. Please try again.' });
  }
});
