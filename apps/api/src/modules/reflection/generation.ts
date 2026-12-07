import { conversationLimits } from '../conversations/settings';
import type { Bindings } from '../../env';
import { buildMimoMessages, type ConversationContext, type JournalExcerpt } from './context';

export async function generateMimoReply(query: string, entries: JournalExcerpt[], env: Bindings, context: ConversationContext = {}) {
  const result = await env.AI.run('@cf/meta/llama-3.1-8b-instruct-fast', {
    messages: buildMimoMessages(query, entries, context),
    max_tokens: conversationLimits(env).responseTokens,
  });
  if (!result || !('response' in result) || typeof result.response !== 'string' || !result.response.trim()) {
    throw new Error('AI returned an empty response');
  }
  return { response: result.response.trim() };
}
