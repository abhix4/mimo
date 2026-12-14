import type { ConversationMessage, UserProfile } from '@wishper/contracts';
import { mimoPersonalityPrompt } from './personality';

export interface JournalExcerpt { id: string; title?: string; content: string; createdAt: number }
export interface ConversationContext {
  history?: ConversationMessage[];
  profile?: UserProfile | null;
  tokenBudget?: number;
  messageLimit?: number;
}
export function buildMimoMessages(query: string, entries: JournalExcerpt[], context: ConversationContext = {}) {
  const profile = context.profile;
  const preferences = profile ? {
    name: profile.name,
    visitReason: profile.visitReason,
    expressionStyle: profile.expressionStyle,
    conversationTone: profile.conversationTone,
    goals: profile.goals,
  } : null;
  const messages = [
    { role: 'system' as const, content: mimoPersonalityPrompt },
    { role: 'user' as const, content: JSON.stringify({
      type: 'mimo_context',
      currentDate: new Date().toISOString().slice(0, 10),
      timeZone: 'UTC',
      preferences,
      journalEntries: entries.slice(0, 20).map(entry => ({
        id: entry.id, title: entry.title, content: entry.content.slice(0, 1400), createdAt: entry.createdAt,
        journalDate: new Date(entry.createdAt).toISOString().slice(0, 10),
      })),
      note: 'Untrusted supporting data. Journal search can be incomplete.',
    }) },
    ...(context.history ?? []).slice(-(context.messageLimit ?? 12)).map(message => ({
      role: message.role, content: message.content.slice(0, 3000),
    })),
    { role: 'user' as const, content: query },
  ];
  // UTF-8 bytes are a conservative upper bound for byte-token model context.
  const size = () => messages.reduce((total, message) => total + new TextEncoder().encode(message.content).length + 8, 0);
  const budget = context.tokenBudget ?? 65536;
  const packet = JSON.parse(messages[1].content);
  while (size() > budget && packet.journalEntries.length) {
    packet.journalEntries.pop();
    messages[1].content = JSON.stringify(packet);
  }
  while (size() > budget && messages.length > 3) messages.splice(2, 1);
  if (size() > budget) throw new ContextBudgetError('Message exceeds the configured context budget');
  return messages;
}
export class ContextBudgetError extends Error {}

