import { ContextBudgetError } from '../reflection/context';
import { mimoCheckIns, type CheckInId } from '@wishper/contracts';
import { HTTPException } from 'hono/http-exception';
import type { Bindings } from '../../env';
import { retrieveJournalEntries } from '../reflection/retrieval';
import { getProfile } from '../profile/service';
import { generateMimoReply } from '../reflection/generation';
import { conversationLimits } from './settings';
import { withDeadline } from '../reflection/deadline';

export interface StoredConversation { id: string; title: string; created_at: number; updated_at: number }
export interface StoredMessage {
  sequence: number; id: string; conversation_id: string; request_id: string;
  role: 'user' | 'assistant'; content: string; status: 'pending' | 'complete' | 'failed'; created_at: number;
}
export async function ownConversation(env: Bindings, userId: string, id: string) {
  const row = await env.DB.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?').bind(id, userId).first<StoredConversation>();
  if (!row) throw new HTTPException(404, { message: 'Conversation not found' });
  return row;
}
export async function createConversation(env: Bindings, userId: string, id: string) {
  const now = Date.now();
  await env.DB.prepare('INSERT INTO conversations (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(id, userId, now, now).run();
  return ownConversation(env, userId, id);
}
export async function readMessages(env: Bindings, userId: string, id: string, limit: number, before = Number.MAX_SAFE_INTEGER) {
  await ownConversation(env, userId, id);
  const rows = await env.DB.prepare('SELECT * FROM messages WHERE conversation_id = ? AND sequence < ? AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ?) ORDER BY sequence DESC LIMIT ?').bind(id, before, userId, limit + 1).all<StoredMessage>();
  return { messages: rows.results.slice(0, limit).reverse(), hasMore: rows.results.length > limit };
}

export async function sendMessage(env: Bindings, userId: string, id: string, requestId: string, query: string, checkInId?: CheckInId, timeZone?: string) {
  await ownConversation(env, userId, id);
  const previous = await env.DB.prepare('SELECT * FROM messages WHERE conversation_id = ? AND request_id = ? AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ?) ORDER BY sequence').bind(id, requestId, userId).all<StoredMessage>();
  const user = previous.results.find(message => message.role === 'user');
  if (user && user.content !== query) throw new HTTPException(409, { message: 'Request ID already used for a different message' });
  const reply = previous.results.find(message => message.role === 'assistant');
  if (reply) return { response: reply.content, requestId, conversationId: id };

  const token = crypto.randomUUID();
  const now = Date.now();
  const lease = await env.DB.prepare('UPDATE conversations SET lease_token = ?, lease_until = ? WHERE id = ? AND user_id = ? AND (lease_token IS NULL OR lease_until < ?) RETURNING id')
    .bind(token, now + 120000, id, userId, now).first();
  if (!lease) throw new HTTPException(409, { message: 'Mimo is already replying. Please retry shortly.' });
  try {
    // Recheck after acquiring the lease in case a concurrent retry just finished.
    const existing = await env.DB.prepare("SELECT content FROM messages WHERE conversation_id = ? AND request_id = ? AND role = 'assistant' AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ? AND c.lease_token = ?)").bind(id, requestId, userId, token).first<{ content: string }>();
    const latestUser = await env.DB.prepare("SELECT content, sequence FROM messages WHERE conversation_id = ? AND request_id = ? AND role = 'user' AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ? AND c.lease_token = ?)").bind(id, requestId, userId, token).first<{ content: string; sequence: number }>();
    if (latestUser && latestUser.content !== query) throw new HTTPException(409, { message: 'Request ID already used for a different message' });
    if (existing) return { response: existing.content, requestId, conversationId: id };
    if (latestUser) {
      const newer = await env.DB.prepare("SELECT id FROM messages WHERE conversation_id = ? AND role = 'user' AND sequence > ? AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ? AND c.lease_token = ?) LIMIT 1").bind(id, latestUser.sequence, userId, token).first();
      if (newer) throw new HTTPException(409, { message: 'A newer message exists. Send your thought as a new message.' });
    }
    // Commit an answered check-in and the user's reply together. A distinct request
    // key keeps the opening in model history without treating it as the generated reply.
    const opening = checkInId && !latestUser
      ? env.DB.prepare("INSERT INTO messages (id, conversation_id, request_id, role, content, status, created_at) SELECT ?, id, ?, 'assistant', ?, 'complete', ? FROM conversations WHERE id = ? AND user_id = ? AND lease_token = ?")
          .bind(crypto.randomUUID(), 'check-in:' + requestId, mimoCheckIns[checkInId], now, id, userId, token)
      : null;
    await env.DB.batch([
      ...(opening ? [opening] : []),
      env.DB.prepare("UPDATE messages SET status = 'failed' WHERE conversation_id = ? AND role = 'user' AND status = 'pending' AND request_id != ? AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ? AND c.lease_token = ?)").bind(id, requestId, userId, token),
      env.DB.prepare("INSERT INTO messages (id, conversation_id, request_id, role, content, status, created_at) SELECT ?, id, ?, 'user', ?, 'pending', ? FROM conversations WHERE id = ? AND user_id = ? AND lease_token = ? ON CONFLICT(conversation_id, request_id, role) DO UPDATE SET status = 'pending'")
        .bind(crypto.randomUUID(), requestId, query, now, id, userId, token),
      env.DB.prepare("UPDATE conversations SET updated_at = ?, title = CASE WHEN title = 'New conversation' THEN ? ELSE title END WHERE id = ? AND user_id = ? AND lease_token = ?")
        .bind(now, query.slice(0, 60), id, userId, token),
    ]);
    const limits = conversationLimits(env);
    const rows = await env.DB.prepare("SELECT role, content FROM messages WHERE conversation_id = ? AND status = 'complete' AND request_id != ? AND EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND c.user_id = ? AND c.lease_token = ?) ORDER BY sequence DESC LIMIT ?")
      .bind(id, requestId, userId, token, limits.historyMessages).all<{ role: 'user' | 'assistant'; content: string }>();
    // Optional context should never hold the conversation lease indefinitely.
    const [entries, profile] = await Promise.all([
      withDeadline(retrieveJournalEntries(query, userId, env), 4000).catch(() => []),
      withDeadline(getProfile(env, userId), 2000).catch(() => null),
    ]);
    const answer = await withDeadline(generateMimoReply(query, entries, env, {
      history: rows.results.reverse(), profile, timeZone,
      tokenBudget: limits.contextTokens, messageLimit: limits.historyMessages,
    }), 30_000);
    const finished = Date.now();
    const results = await env.DB.batch([
      env.DB.prepare("INSERT INTO messages (id, conversation_id, request_id, role, content, status, created_at) SELECT ?, id, ?, 'assistant', ?, 'complete', ? FROM conversations WHERE id = ? AND user_id = ? AND lease_token = ? AND lease_until >= ? ON CONFLICT(conversation_id, request_id, role) DO NOTHING")
        .bind(crypto.randomUUID(), requestId, answer.response, finished, id, userId, token, finished),
      env.DB.prepare("UPDATE messages SET status = 'complete' WHERE conversation_id = ? AND request_id = ? AND role = 'user' AND EXISTS (SELECT 1 FROM conversations WHERE id = ? AND user_id = ? AND lease_token = ? AND lease_until >= ?)")
        .bind(id, requestId, id, userId, token, finished),
      env.DB.prepare('UPDATE conversations SET updated_at = ? WHERE id = ? AND user_id = ? AND lease_token = ?').bind(finished, id, userId, token),
    ]);
    if (!results[0].meta.changes) throw new HTTPException(409, { message: 'Conversation changed while replying. Please retry.' });
    return { response: answer.response, requestId, conversationId: id, result: entries };
  } catch (error) {
    await env.DB.prepare("UPDATE messages SET status = 'failed' WHERE conversation_id = ? AND request_id = ? AND role = 'user' AND status = 'pending' AND EXISTS (SELECT 1 FROM conversations WHERE id = ? AND user_id = ? AND lease_token = ?)")
      .bind(id, requestId, id, userId, token).run();
    if (error instanceof HTTPException) throw error;
    if (error instanceof ContextBudgetError) throw new HTTPException(413, { message: error.message });
    throw new HTTPException(503, { message: 'Mimo couldn’t reply. Your message is saved and can be retried.' });
  } finally {
    await env.DB.prepare('UPDATE conversations SET lease_token = NULL, lease_until = NULL, updated_at = ? WHERE id = ? AND user_id = ? AND lease_token = ?').bind(Date.now(), id, userId, token).run();
  }
}
