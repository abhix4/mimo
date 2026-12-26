import test from 'node:test';
import assert from 'node:assert/strict';
import { entryCount, journalInsights, periodStart } from '../src/features/insights/journalInsights.ts';

const monday = new Date(2026, 0, 5, 9).getTime();
const entry = (content, title = '', createdAt = monday) => ({ content, title, createdAt, contentFormat: 'plain' });

test('date filters start at local midnight and include today across month and year boundaries', () => {
  const now = new Date(2026, 0, 3, 18, 41);
  assert.equal(periodStart(7, now), new Date(2025, 11, 28).getTime());
  assert.equal(periodStart(30, now), new Date(2025, 11, 5).getTime());
  assert.equal(periodStart(0, now), 0);
});

test('entries count once per theme, even with repeated words and a matching title', () => {
  const { themes, total } = journalInsights([
    entry('A garden walk. More flowers in the garden!', 'Gardening'),
    entry('I painted at home.', 'A day at the BEACH'),
    entry('A visit to the lake. I walked with a friend.'),
  ]);
  assert.equal(total, 3);
  assert.deepEqual(themes.map(theme => [theme.label, theme.passages.length]), [
    ['Nature', 3], ['Movement', 2], ['Friends', 1],
  ]);
  const [body, title] = themes[0].passages;
  assert.deepEqual(body.match, { title: false, word: 'garden', index: 2 });
  assert.deepEqual(title.match, { title: true, word: 'BEACH', index: 13 });
});

test('highlight the actual word and ignore substrings, Markdown syntax and URL destinations', () => {
  const { themes } = journalInsights([{
    ...entry('## Artwork\nA network of **work** friends. [More](https://example.com/garden) https://site.test/sleep'),
    contentFormat: 'markdown',
  }]);
  assert.deepEqual(themes.map(group => group.label).sort(), ['Friends', 'Work']);
  const passage = themes.find(group => group.label === 'Work').passages[0];
  assert.equal(passage.text.slice(passage.match.index, passage.match.index + 4), 'work');
  assert.equal(passage.match.index, passage.text.indexOf('work friends'));
});

test('writing days use local dates and group the same weekday across weeks', () => {
  const { days, total, weekdays } = journalInsights([
    entry('A'), entry('B', '', new Date(2026, 0, 5, 23, 59).getTime()),
    entry('C', '', new Date(2026, 0, 11, 23, 59).getTime()),
    entry('D', '', new Date(2026, 0, 12, 0, 1).getTime()),
  ]);
  assert.equal(total, 4);
  assert.equal(days, 3);
  assert.deepEqual(weekdays.map(rows => rows.length), [3, 0, 0, 0, 0, 0, 1]);
  assert.equal(entryCount(1), '1 entry');
});

test('repeated personal words can surface when there is no recurring theme', () => {
  const { themes, showWords } = journalInsights([
    entry('Today I went to the café. Café again.', 'Work'),
    entry('A café I found today.'),
  ]);
  assert.equal(showWords, true);
  assert.deepEqual(themes.map(theme => theme.label), ['café']);
  assert.equal(themes[0].passages.length, 2);
});

test('an empty journal or a single unrelated note produces no invented themes', () => {
  assert.equal(journalInsights([]).total, 0);
  const single = entry('Rain, rain, rain.');
  const { themes, recent } = journalInsights([single]);
  assert.deepEqual(themes, []);
  assert.equal(recent[0].entry, single);
});
