import { and, eq, inArray, desc, isNull, ne, or } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { Bindings } from '../../env';
import { thoughts } from '../../db/thoughts';
import { embed } from '../../integrations/ai';

export async function retrieveJournalEntries(query: string, userId: string, env: Bindings) {
  const db = drizzle(env.DB);
  const owned = eq(thoughts.createdBy, userId);
  const recent = await db.select().from(thoughts).where(owned)
    .orderBy(desc(thoughts.updatedAt), desc(thoughts.id)).limit(5);
  const awaitingIndex = await db.select().from(thoughts)
    .where(and(owned, or(isNull(thoughts.indexedVersion), ne(thoughts.indexedVersion, thoughts.contentVersion))))
    .orderBy(desc(thoughts.updatedAt), desc(thoughts.id)).limit(10);
  let matched: typeof recent = [];
  try {
    const vector = await embed(query, env);
    const matches = await env.VECTORIZE.query(vector, {
      topK: 5, filter: { createdBy: userId }, returnMetadata: 'all',
    });
    const ids = matches.matches.map(match => match.id);
    if (ids.length) matched = await db.select().from(thoughts)
      .where(and(owned, inArray(thoughts.id, ids)));
  } catch {
    // Recent records remain usable while the semantic index is unavailable.
    // Conversation can continue without journal evidence.
  }
  return [...new Map([...matched, ...awaitingIndex, ...recent].map(entry => [entry.id, entry])).values()];
}
