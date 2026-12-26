import type { Thought } from '@wishper/contracts';

type Entry = Pick<Thought, 'id' | 'createdAt' | 'content' | 'contentFormat' | 'emoji' | 'title'>;
type Topic = { label: string; sticker: Entry['emoji']; words: string; question: string };

// Keep each observation traceable to words the author actually used.
const topics: Topic[] = [
  {
    label: 'Friends', sticker: '🥰', words: 'friend friends pal friendship friendships bestie buddies roommate roommates',
    question: 'What’s a moment with a friend you’d like to remember?',
  },
  {
    label: 'Family', sticker: '❤️', words: 'family families parent parents mom mum mother dad father sister brother daughter son sibling siblings grandma grandpa cousin cousins kids children aunt uncle',
    question: 'What do you wish someone in your family understood about you?',
  },
  {
    label: 'Nature', sticker: '🌱', words: 'nature garden gardens gardening park parks outdoors sunset sunrise beach forest woods tree trees flower flowers plants lake river mountain mountains ocean sky',
    question: 'What did you notice the last time you spent a few minutes outside?',
  },
  {
    label: 'Work', sticker: '📓', words: 'work workplace office job career manager boss coworker coworkers colleague colleagues meeting meetings deadline deadlines client clients',
    question: 'What part of your work has stayed with you after the day ended?',
  },
  {
    label: 'Learning', sticker: '📔', words: 'school college university class classes homework exam exams study studying teacher course lessons learning',
    question: 'What’s something you understand a little better now?',
  },
  {
    label: 'Movement', sticker: '🏃', words: 'walk walks walked walking exercise workout workouts gym running jog jogging hiking cycling swimming yoga',
    question: 'How do you feel before and after you move your body?',
  },
  {
    label: 'Rest', sticker: '🌙', words: 'sleep sleeping slept bedtime rest nap naps napping tired exhausted insomnia',
    question: 'What would help you feel a little more rested?',
  },
  {
    label: 'Creativity', sticker: '🎨', words: 'art drawing sketch sketching paint painting poem poetry photography creative creativity',
    question: 'What would you make if you had an hour just to play?',
  },
  {
    label: 'Food', sticker: '🍰', words: 'food meal meals dinner breakfast lunch recipe cooking cooked baking baked restaurant picnic',
    question: 'Which meal do you remember most clearly, and what made it stand out?',
  },
  {
    label: 'Travel', sticker: '🗺️', words: 'trip trips travel traveling travelling flight vacation holiday roadtrip journey',
    question: 'What do you notice about yourself when you’re away from home?',
  },
  {
    label: 'Relationships', sticker: '🥹', words: 'relationship relationships partner boyfriend girlfriend husband wife marriage wedding dating breakup',
    question: 'When have you felt most like yourself with someone else?',
  },
  {
    label: 'Music', sticker: '🎵', words: 'music song songs playlist piano guitar singing concert album',
    question: 'Which song takes you back to a particular moment?',
  },
  {
    label: 'Gratitude', sticker: '💚', words: 'grateful thankful gratitude appreciate appreciated appreciation',
    question: 'What’s one small kindness you want to hold on to?',
  },
  {
    label: 'Worries', sticker: '💭', words: 'worry worries worried worrying stress stressed stressful anxious anxiety overwhelmed nervous',
    question: 'What’s one thing you’d like a little help with right now?',
  },
];

export function periodStart(days: number, today = new Date()) {
  // Include today and use local midnights, including across daylight saving changes.
  return days === 0 ? 0 : new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1).getTime();
}

export function entryCount(count: number) {
  return count === 1 ? '1 entry' : count.toLocaleString() + ' entries';
}

export function validJournalPage(page: Entry[], before?: Entry) {
  if (!Array.isArray(page)) return false;
  let previous = before;
  for (const row of page) {
    if (!row || typeof row.id !== 'string' || !row.id || typeof row.content !== 'string' ||
        typeof row.title !== 'string' || (row.createdAt !== null &&
          (!Number.isSafeInteger(row.createdAt) || !Number.isFinite(new Date(row.createdAt).getTime())))) return false;
    // Reject a replayed or out-of-order page rather than looping or displaying partial counts.
    if (previous && ((row.createdAt ?? -Infinity) > (previous.createdAt ?? -Infinity) ||
      (row.createdAt === previous.createdAt && row.id >= previous.id))) return false;
    previous = row;
  }
  return true;
}

function plainText(entry: Entry) {
  if (entry.contentFormat !== 'markdown') return entry.content;
  return entry.content.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-+*]|\d+\.)\s+/gm, '')
    .replace(/[*_~\x60]/g, '');
}

type Match = { title: boolean; index: number; word: string };
export type Passage = { entry: Entry; text: string; match?: Match };
type Theme = Pick<Topic, 'label' | 'sticker' | 'question'> & { passages: Passage[] };

// Keep the original character offsets for highlighting and expansion.
export function passagePreview({ text, match }: Passage) {
  if (!match || text.length <= 420) return null;
  const index = match.title ? 0 : match.index;
  let start = Math.max(0, Math.min(index - 160, text.length - 420));
  let end = start + 420;
  if (start > 0) {
    const space = text.slice(start, start + 60).search(/\s/);
    if (space >= 0) start += space + 1;
    else if (/[\uDC00-\uDFFF]/.test(text[start])) start++;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end);
    if (space > end - 60) end = space;
    else if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--;
  }
  const prefix = start > 0 ? '…' : '';
  return {
    text: prefix + text.slice(start, end) + (end < text.length ? '…' : ''),
    match: match.title ? undefined : { ...match, index: index - start + prefix.length },
  };
}

function canonical(word: string) {
  return word.normalize('NFC').toLowerCase();
}

function* words({ entry, text }: Passage) {
  for (const title of [false, true]) {
    const source = title ? entry.title : text;
    for (const token of source.matchAll(/(?:https?:\/\/|www\.)\S+|[\w.+-]{1,64}@[\w.-]+|[\p{L}\p{M}\p{N}]+/giu)) {
      if (token[0].includes('/') || token[0].includes('@') || /^www\./i.test(token[0])) continue;
      // Avoid common uses of these words that have nothing to do with the theme.
      const key = canonical(token[0]);
      if (key === 'rest' && /^\s+of\b/i.test(source.slice(token.index + 4))) continue;
      if (key === 'work' && /\b(?:doesn['’]t|didn['’]t|won['’]t|does not|did not|wouldn['’]t)\s+$/i.test(source.slice(Math.max(0, token.index - 24), token.index))) continue;
      yield { title, index: token.index, word: token[0] };
    }
  }
}

// If there is no recurring topic, look for repeated words in the author's own vocabulary.
const commonWords = new Set((
  'about after again also always another around away back been before being came come could didn does down each even every ' +
  'everything feel feeling felt finally first from getting going good great have here into just know last like little made make ' +
  'many more most much myself need never next only other over really said same something some still such than that their them ' +
  'then there these they think this those through time today tomorrow tonight untitled very want went were what when where ' +
  'which while will with would wrote yesterday your because doing having hasn things though without ' +
  'couldn wasn weren should doesn aren wouldn haven hadn shouldn'
).split(' '));

function recurringWords(passages: Passage[]) {
  const counts = new Map<string, number>();
  for (const passage of passages) {
    const seen = new Set<string>();
    for (const { word } of words(passage)) {
      const key = canonical(word);
      if (key.length < 4 || key.length > 24 || commonWords.has(key) || /\p{N}/u.test(key) || seen.has(key)) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      seen.add(key);
    }
  }
  const top = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const groups = new Map<string, Theme>();
  for (const [key] of top) {
    groups.set(key, {
      label: key, sticker: '💭', passages: [],
      question: 'What comes to mind when you read the word “' + key + '” in your journal?',
    });
  }
  if (groups.size) collectMatches(passages, groups);
  return [...groups.values()];
}

function collectMatches(passages: Passage[], lookup: Map<string, Theme>) {
  for (const passage of passages) {
    // Body matches take precedence over titles. Count a theme just once per entry.
    for (const match of words(passage)) {
      const theme = lookup.get(canonical(match.word));
      if (!theme || theme.passages.at(-1)?.entry === passage.entry) continue;
      theme.passages.push({ ...passage, match });
    }
  }
}

export function journalInsights(entries: Entry[]) {
  const dates = new Set<string>();
  const weekdays = Array.from({ length: 7 }, (): Passage[] => []);
  const seen = new Set<string>();
  const passages: Passage[] = [];
  const undated: Passage[] = [];
  for (const entry of entries) {
    if (entry.id && seen.has(entry.id)) continue;
    seen.add(entry.id);
    passages.push({ entry, text: plainText(entry) });
  }
  for (const passage of passages) {
    const date = new Date(passage.entry.createdAt);
    if (!Number.isFinite(passage.entry.createdAt) || !Number.isFinite(date.getTime())) {
      undated.push(passage);
      continue;
    }
    dates.add(date.toDateString());
    weekdays[(date.getDay() + 6) % 7].push(passage);
  }

  const themes: Theme[] = topics.map(topic => ({ ...topic, passages: [] }));
  const lookup = new Map<string, Theme>();
  for (const [index, topic] of topics.entries()) {
    for (const word of topic.words.split(' ')) lookup.set(word, themes[index]);
  }
  collectMatches(passages, lookup);
  const ranked = themes.filter(theme => theme.passages.length).sort((a, b) => b.passages.length - a.passages.length);
  const repeated = passages.length > 1 && !ranked.some(theme => theme.passages.length > 1) ? recurringWords(passages) : [];
  return {
    themes: repeated.length ? repeated : ranked.slice(0, 3), showWords: repeated.length > 0,
    weekdays, days: dates.size, total: passages.length, recent: passages.slice(0, 3), undated,
  };
}
