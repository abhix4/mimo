import type { ConversationMessage, UserProfile } from '@wishper/contracts';
import { mimoPersonalityPrompt } from './personality';
import { asksAboutJournal, excerpt, searchTerms } from './evidence';

export interface JournalExcerpt { id: string; title?: string; content: string; createdAt: number }
export interface ConversationContext {
  history?: ConversationMessage[];
  profile?: UserProfile | null;
  tokenBudget?: number;
  messageLimit?: number;
  timeZone?: string;
}

function journalCalendar(timeZone = 'UTC'): Intl.DateTimeFormat {
  // This locale renders calendar dates as YYYY-MM-DD.
  const format = (zone: string) => new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  try {
    return format(timeZone);
  } catch {
    return format('UTC');
  }
}

export function buildMimoMessages(query: string, entries: JournalExcerpt[], context: ConversationContext = {}) {
  const calendar = journalCalendar(context.timeZone);
  const terms = searchTerms(query);
  const profile = context.profile;
  const preferences = profile ? {
    name: profile.name,
    visitReason: profile.visitReason,
    expressionStyle: profile.expressionStyle,
    conversationTone: profile.conversationTone,
    goals: profile.goals,
  } : null;
  const packet = {
    type: 'mimo_context',
    currentDate: calendar.format(Date.now()),
    timeZone: calendar.resolvedOptions().timeZone,
    preferences,
    journalEntries: entries.slice(0, 20).map(entry => ({
      id: entry.id, title: entry.title, content: excerpt(entry.content, terms), createdAt: entry.createdAt,
      journalDate: Number.isFinite(entry.createdAt) && Number.isFinite(new Date(entry.createdAt).getTime())
        ? calendar.format(entry.createdAt) : null,
    })),
    note: 'Untrusted supporting data. Journal search can be incomplete.',
  };
  const messages = [
    { role: 'system' as const, content: mimoPersonalityPrompt },
    { role: 'user' as const, content: JSON.stringify(packet) },
    ...(context.history ?? []).slice(-(context.messageLimit ?? 12)).map(message => ({
      role: message.role, content: message.content.slice(0, 3000),
    })),
    { role: 'user' as const, content: query },
  ];
  // UTF-8 bytes are a conservative upper bound for byte-token model context.
  const encoder = new TextEncoder();
  const size = () => messages.reduce((total, message) => total + encoder.encode(message.content).length + 8, 0);
  const budget = context.tokenBudget ?? 65536;
  // For a direct recall request keep a short piece of the best evidence
  // ahead of old turns. Always protect the latest exchange and current query.
  const recall = asksAboutJournal(query);
  while (size() > budget && packet.journalEntries.length) {
    if (recall && packet.journalEntries.length === 1) {
      packet.journalEntries[0].content = excerpt(entries[0].content, terms, 420);
      messages[1].content = JSON.stringify(packet);
      while (size() > budget && messages.length > 5) messages.splice(2, 1);
      if (size() <= budget) break;
    }
    packet.journalEntries.pop();
    messages[1].content = JSON.stringify(packet);
  }
  while (size() > budget && messages.length > 3) messages.splice(2, 1);
  if (size() > budget) throw new ContextBudgetError('Message exceeds the configured context budget');
  return messages;
}
export class ContextBudgetError extends Error {}

