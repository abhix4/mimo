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

function* words({ entry, text }: Passage) {
  for (const title of [false, true]) {
    const source = title ? entry.title : text;
    for (const token of source.matchAll(/https?:\/\/\S+|[\p{L}\p{M}\p{N}]+/giu)) {
      if (token[0].includes('/')) continue;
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
  'which while will with would wrote yesterday your'
).split(' '));

function recurringWords(passages: Passage[]) {
  const counts = new Map<string, number>();
  for (const passage of passages) {
    const seen = new Set<string>();
    for (const { word } of words(passage)) {
      const key = word.toLowerCase();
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
      const theme = lookup.get(match.word.toLowerCase());
      if (!theme || theme.passages.at(-1)?.entry === passage.entry) continue;
      theme.passages.push({ ...passage, match });
    }
  }
}

export function journalInsights(entries: Entry[]) {
  const dates = new Set<string>();
  const weekdays = Array.from({ length: 7 }, (): Passage[] => []);
  const passages = entries.map(entry => ({ entry, text: plainText(entry) }));
  for (const passage of passages) {
    const date = new Date(passage.entry.createdAt);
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
  const repeated = entries.length > 1 && !ranked.some(theme => theme.passages.length > 1) ? recurringWords(passages) : [];
  return {
    themes: repeated.length ? repeated : ranked.slice(0, 3), showWords: repeated.length > 0,
    weekdays, days: dates.size, total: entries.length, recent: passages.slice(0, 3),
  };
}
