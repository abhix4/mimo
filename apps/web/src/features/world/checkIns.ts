import type { CheckInId, UserProfile } from '@wishper/contracts';

const goals: Record<UserProfile['goals'][number], CheckInId> = {
  'Build a journaling habit': 'habit',
  'Understand my feelings': 'feeling',
  'Remember the good things': 'memory',
  'Organize my thoughts': 'thoughts',
  'Make time to reflect': 'reflect',
};

const interests = new Map<string, CheckInId>([
  ['Nature', 'nature'], ['Music', 'music'], ['Creativity', 'creativity'], ['Food', 'food'],
  ['Movement', 'movement'], ['Learning', 'learning'], ['Gratitude', 'memory'],
]);

export function chooseCheckIn(profile: UserProfile | null, previous?: CheckInId, themes: string[] = [], now = new Date()): CheckInId {
  // Only use broad, everyday interests. Never display an excerpt, name or raw keyword.
  for (const theme of themes) {
    const interest = interests.get(theme);
    if (interest && interest !== previous) return interest;
  }
  const hour = now.getHours();
  const choices: CheckInId[] = hour < 5 || hour >= 22 ? ['quiet', 'gentle']
    : hour < 12 ? ['morning', 'intention']
    : hour < 18 ? ['afternoon', 'pause'] : ['evening', 'unwind'];
  for (const goal of profile?.goals ?? []) choices.push(goals[goal]);
  if (profile?.conversationTone === 'playful') choices.push('playful');
  if (profile?.visitReason === 'calm') choices.push('gentle');
  const available = choices.filter(id => id !== previous);
  return available[now.getDate() % available.length];
}

export function canCheckIn(last: { role: string; status: string; created_at: number }, now = Date.now()) {
  return last.role === 'assistant' && last.status === 'complete' && now - last.created_at >= 8 * 60 * 60 * 1000;
}

export function followUpFor(messages: { role: string; status: string; content: string }[]): CheckInId | undefined {
  const turns = messages.filter(message => message.role === 'user' && message.status === 'complete').slice(-3);
  // Only follow a lead given by the person. Don't assume a planned event took place.
  for (const { content } of turns.reverse()) {
    if (/\b(don['’]?t ask|stop asking|no more questions|leave me alone|rather not|change the subject|not now)\b/i.test(content)) return;
    if (/\binterview\b/i.test(content)) return 'interview';
    if (/\bexam\b/i.test(content)) return 'exam';
    if (/\bpresentation\b/i.test(content)) return 'presentation';
    if (/\bproject\b/i.test(content)) return 'project';
    if (/\b(took|went (?:out )?for|enjoyed|finished) (?:a |my |the )?(?:\w+ )?walk\b/i.test(content)) return 'walk';
  }
  return turns.length ? 'followUp' : undefined;
}

// The only persisted information is the day on which a check-in was offered.
export function offeredToday(key: string) {
  try { return localStorage.getItem(key) === new Date().toDateString(); }
  catch { return false; }
}

export function markOffered(key: string) {
  try { localStorage.setItem(key, new Date().toDateString()); }
  catch { /* The app can also be used with storage disabled. */ }
}
