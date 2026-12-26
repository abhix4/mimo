import test from 'node:test';
import assert from 'node:assert/strict';
import { entryCount, journalInsights, passagePreview, periodStart, validJournalPage } from '../src/features/insights/journalInsights.ts';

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

test('replayed entries cannot create recurring themes or inflate writing days', () => {
  const row = { ...entry('A walk by the river'), id: 'a' };
  const summary = journalInsights([row, { ...row, createdAt: monday - 86400000 }]);
  assert.equal(summary.total, 1);
  assert.equal(summary.days, 1);
  assert.equal(summary.themes[0].passages.length, 1);
});

test('undated legacy entries keep their passages without an invented weekday', () => {
  const summary = journalInsights([entry('Some music.', '', null), entry('More music.')]);
  assert.equal(summary.total, 2);
  assert.equal(summary.days, 1);
  assert.equal(summary.undated.length, 1);
  assert.equal(summary.weekdays.flat().length, 1);
  assert.equal(summary.themes[0].passages.length, 2);
});

test('common expressions, email addresses and link targets do not imply themes', () => {
  const note = entry('It didn’t work. The rest of my book was at www.example.org/garden. Email family@school.com.');
  assert.deepEqual(journalInsights([note]).themes, []);
  assert.deepEqual(journalInsights([entry('I need some rest after work.')]).themes.map(t => t.label), ['Work', 'Rest']);
});

test('equivalent spellings match without moving source highlights', () => {
  const summary = journalInsights([entry('Because I visited a café.'), entry('Because I found the cafe\u0301.')]);
  assert.equal(summary.showWords, true);
  assert.deepEqual(summary.themes.map(t => t.label), ['café']);
  const { text, match } = summary.themes[0].passages[1];
  assert.equal(text.slice(match.index, match.index + match.word.length), 'cafe\u0301');
});

test('long entry previews highlight the original match and keep the complete text available', () => {
  const original = '🌱 '.repeat(500) + 'I saw a garden. ' + 'A nice day. '.repeat(90);
  const [passage] = journalInsights([entry(original)]).themes[0].passages;
  const { text, match } = passagePreview(passage);
  assert.equal(text.slice(match.index, match.index + match.word.length), 'garden');
  assert.ok(text.startsWith('…') && text.endsWith('…') && text.length <= 422);
  assert.equal(passage.text, original);
  const [title] = journalInsights([entry('A nice day. '.repeat(100), 'Garden')]).themes[0].passages;
  assert.equal(passagePreview(title).match, undefined);
  assert.equal(passagePreview({ text: 'A short note.' }), null);
});

test('pages must advance past the last date and ID, even with ties and missing dates', () => {
  const row = { ...entry('Walk'), id: 'b' };
  const next = { ...row, id: 'a' };
  const undated = { ...row, id: 'z', createdAt: null };
  assert.equal(validJournalPage([next, undated], row), true);
  assert.equal(validJournalPage([], undated), true);
  assert.equal(validJournalPage([row], row), false);
  assert.equal(validJournalPage([row], undated), false);
  assert.equal(validJournalPage([next, row]), false);
  assert.equal(validJournalPage([{ ...row, content: null }]), false);
  assert.equal(validJournalPage([{ ...row, createdAt: 'not a timestamp' }]), false);
});
