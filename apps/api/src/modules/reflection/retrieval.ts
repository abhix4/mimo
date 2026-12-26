import { and, eq, inArray, desc, isNull, ne, or, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { Bindings } from '../../env';
import { thoughts } from '../../db/thoughts';
import { embed } from '../../integrations/ai';
import { asksAboutJournal, relevance, searchTerms } from './evidence';
import { withDeadline } from './deadline';

async function semanticIds(query: string, userId: string, env: Bindings) {
  const vector = await embed(query, env);
  const { matches } = await env.VECTORIZE.query(vector, {
    topK: 5, filter: { createdBy: userId }, returnMetadata: 'all',
  });
  return matches.map(match => match.id);
}

export async function retrieveJournalEntries(query: string, userId: string, env: Bindings) {
  if (/^(?:hi|hello|hey|thanks|thank you|good (?:morning|night))(?:[,\s]+mimo)?[.!?\s]*$/i.test(query)) return [];
  const db = drizzle(env.DB);
  const owned = eq(thoughts.createdBy, userId);
  const terms = searchTerms(query);
  const order = [desc(thoughts.updatedAt), desc(thoughts.id)];
  const [ids, recent, pending] = await Promise.all([
    withDeadline(semanticIds(query, userId, env), 2000).catch((): string[] => []),
    db.select().from(thoughts).where(owned).orderBy(...order).limit(5),
    db.select().from(thoughts)
      .where(and(owned, or(isNull(thoughts.indexedVersion), ne(thoughts.indexedVersion, thoughts.contentVersion))))
      .orderBy(...order).limit(10),
  ]);
  // A journal question can refer to an older note even when indexing is down.
  // Limit the text search to explicit lookups, using bound literal terms.
  const lookup = asksAboutJournal(query) && terms.size > 0;
  const [matched, words] = await Promise.all([
    ids.length ? db.select().from(thoughts).where(and(owned, inArray(thoughts.id, ids))) : [],
    lookup ? db.select().from(thoughts).where(and(owned, or(...[...terms].map(term =>
      sql`instr(lower(${thoughts.title} || ' ' || ${thoughts.content}), ${term}) > 0`
    )))).orderBy(...order).limit(10).catch(() => []) : [],
  ]);
  // SQL IN does not preserve Vectorize rank. Always use the current owned rows.
  matched.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const unique = new Map([...matched, ...words, ...recent, ...pending].map(row => [row.id, row]));
  const ranked = [...unique.values()].filter(row => typeof row.content === 'string').map(row => ({
    row, score: terms.size ? relevance(row.title + ' ' + row.content, terms) : 0,
  }));
  return ranked.filter(({ row, score }) => !lookup || score || ids.includes(row.id))
    .sort((a, b) => b.score - a.score).slice(0, 20).map(({ row }) => row);
}
