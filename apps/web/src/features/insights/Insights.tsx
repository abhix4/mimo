import { useEffect, useMemo, useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronDown, ChevronRight, PenLine, X } from 'lucide-react';
import type { Thought } from '@wishper/contracts';
import AssetIcon from '../../components/AssetIcon';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { Button } from '../../components/ui/mimo';
import MimoLoadingIndicator from '../mascot/MimoLoadingIndicator';
import JournalSticker from '../thoughts/JournalSticker';
import { listThoughts } from '../thoughts/api';
import { entryCount, journalInsights, passagePreview, periodStart, validJournalPage, type Passage } from './journalInsights';
import './insights.css';

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const pageSize = 100;
const pageTimeoutMs = 15_000;
type Summary = ReturnType<typeof journalInsights>;
type Write = (prompt: string) => void;

// The journal API returns newest first. Keep already loaded pages in memory when
// the range changes and stop once we've crossed the first day in the range.
function useJournalPeriod() {
  const [days, setDays] = useState(30);
  const [entries, setEntries] = useState<Thought[]>([]);
  const [complete, setComplete] = useState(false);
  const [failed, setFailed] = useState(false);
  const since = periodStart(days);
  const cursor = entries.at(-1);
  const needsPage = !complete && (!cursor || !days || cursor.createdAt >= since);
  useEffect(() => {
    if (!needsPage || failed) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setFailed(true);
    }, pageTimeoutMs);
    listThoughts(0, pageSize, controller.signal, cursor).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!validJournalPage(data, cursor)) throw new Error('Invalid journal response');
      setEntries(previous => previous.concat(data));
      setComplete(data.length < pageSize);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [cursor, needsPage, failed]);

  const summary = useMemo(() => {
    if (needsPage) return null;
    return journalInsights(days ? entries.filter(entry => entry.createdAt >= since) : entries);
  }, [entries, days, since, needsPage]);
  function changePeriod(nextDays: number) {
    setDays(nextDays);
    setFailed(false);
  }
  return { days, changePeriod, summary, hasOlder: entries.length > 0, error: needsPage && failed, retry: () => setFailed(false) };
}

function PassageText({ text, match }: Pick<Passage, 'text' | 'match'>) {
  if (!match) return text;
  return <>{text.slice(0, match.index)}<mark>{match.word}</mark>{text.slice(match.index + match.word.length)}</>;
}

function EntryDate({ createdAt }: Pick<Thought, 'createdAt'>) {
  if (!Number.isFinite(createdAt)) return <span>Date unknown</span>;
  const date = new Date(createdAt);
  return <time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>;
}

function JournalPassage({ passage }: { passage: Passage }) {
  const [expanded, setExpanded] = useState(false);
  const { entry, text, match } = passage;
  const preview = passagePreview(passage);
  return <article>
    <EntryDate createdAt={entry.createdAt} />
    {entry.title && <h3><PassageText text={entry.title} match={match?.title ? match : undefined} /></h3>}
    {preview && <button className="insights-expand" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Show excerpt' : 'Show full entry'}
    </button>}
    <p>{preview && !expanded ? <PassageText {...preview} /> : <PassageText text={text} match={match?.title ? undefined : match} />}</p>
  </article>;
}

function ReadEntries({ title, passages, children, className, label, prompt, write }: {
  title: string; passages: Passage[]; children: ReactNode; className: string; label?: string;
  prompt?: string; write?: Write;
}) {
  return <Dialog.Root>
    <Dialog.Trigger className={className} aria-label={label} disabled={!passages.length}>{children}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="mimo-dialog-overlay" />
      <Dialog.Content className="mimo-ui mimo-dialog insights-reader">
        <header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{entryCount(passages.length)}{passages[0]?.match && ' with matching words'}</Dialog.Description>
          {prompt && write && <Button size="small" variant="secondary" onClick={() => write(prompt)}>
            <PenLine size={16} aria-hidden="true" />Write about {title}
          </Button>}
          <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close entries"><X size={20} /></Button></Dialog.Close>
        </header>
        <div className="insights-passages" tabIndex={0}>
          {passages.map(passage => <JournalPassage key={passage.entry.id} passage={passage} />)}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function Observation({ themes, days, total, showWords }: Summary) {
  const top = themes[0];
  if (!top) return days > 1 ? <>You wrote on <em>{days} different days</em>.</> : 'A moment to revisit';
  if (total === 1) return <>You mentioned <em>“{top.passages[0].match?.word}”</em>.</>;
  const count = top.passages.length;
  const frequency = count < total ? count + ' of ' + entryCount(total)
    : total === 2 ? 'both entries' : 'all ' + entryCount(total);
  if (showWords) return <><em>“{top.label}”</em> came up in {frequency}.</>;
  return <>Words related to <em>{top.label.toLowerCase()}</em> appeared in {frequency}.</>;
}

function Reflection({ summary, write }: { summary: Summary; write: Write }) {
  const top = summary.themes[0];
  const question = top?.question ?? 'What stands out to you now that you’ve had time to reflect?';
  return <section className="insights-reflection">
    <h2><Observation {...summary} /></h2>
    <p>{question}</p>
    <Button size="small" onClick={() => write(question)}><PenLine size={18} aria-hidden="true" />Write about this</Button>
    <div className="insights-art" aria-hidden="true">
      <EmptyStateSticker kind="journals" size={146} />
      <AssetIcon name="flower" size={36} />
      <AssetIcon name="leaf" size={40} />
    </div>
  </section>;
}

function JournalThemes({ themes, recent, showWords, write }: Summary & { write: Write }) {
  return <section className="insights-themes">
    <h2>{showWords ? 'Words you revisited' : themes.length ? 'Journal themes' : 'Recent entries'}</h2>
    <p>{showWords ? 'Choose a word to see it in context.' : themes.length ? 'Choose a theme to see which words matched.' : 'Look back at what you wrote.'}</p>
    {themes.length ? themes.map(theme =>
      <ReadEntries key={theme.label} className="insights-row" title={theme.label} passages={theme.passages} prompt={theme.question} write={write}>
        <JournalSticker value={theme.sticker} />
        <strong>{theme.label}</strong><span>{entryCount(theme.passages.length)}</span>
        <ChevronRight size={18} aria-hidden="true" />
      </ReadEntries>
    ) : recent.map(passage =>
      <ReadEntries key={passage.entry.id} className="insights-row" title="From your journal" passages={[passage]}>
        <JournalSticker value={passage.entry.emoji} />
        <strong>{passage.entry.title || 'Untitled entry'}</strong>
        <EntryDate createdAt={passage.entry.createdAt} />
        <ChevronRight size={18} aria-hidden="true" />
      </ReadEntries>
    )}
  </section>;
}

function WritingRhythm({ weekdays: groups, total, days, undated }: Summary) {
  const max = Math.max(...groups.map(group => group.length));
  return <section className="insights-rhythm">
    <h2>Writing rhythm</h2>
    {days > 0 && <p>{entryCount(total - undated.length)} {days === 1 ? 'on 1 day' : 'across ' + days + ' days'}</p>}
    {undated.length > 0 && <ReadEntries className="insights-row" title="Date unknown" passages={undated}>
      {entryCount(undated.length)} without a date <ChevronRight size={18} aria-hidden="true" />
    </ReadEntries>}
    {max > 0 && <div className="insights-chart" role="group" aria-label="Entries by day of the week">
      {groups.map((passages, i) => <ReadEntries key={weekdays[i]} className="insights-weekday" title={weekdays[i] + 's'}
        label={weekdays[i] + ', ' + entryCount(passages.length)} passages={passages}>
        <span className="insights-bar-area">
          {passages.length > 0 && <strong>{passages.length}</strong>}
          <span className="insights-bar" data-peak={passages.length === max} style={{ height: (passages.length / max * 76) + '%' }} />
        </span>
        <span>{weekdays[i].slice(0, 3)}</span>
      </ReadEntries>)}
    </div>}
  </section>;
}

export default function Insights({ onWriteJournal }: { onWriteJournal: Write }) {
  const { days, changePeriod, summary, hasOlder, error, retry } = useJournalPeriod();

  return <main className="mimo-ui insights-page">
    <div className="mimo-page-container">
      <header className="page-heading">
        <h1><AssetIcon name="insights" size={40} />Insights</h1>
        <div className="insights-range">
          <select aria-label="Journal date range" value={days} onChange={event => changePeriod(Number(event.target.value))}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="0">All time</option>
          </select>
          <ChevronDown aria-hidden="true" size={18} />
        </div>
      </header>
      {error ? <section className="meadow-empty-state" role="alert">
        <p>We couldn’t load your journal. Please try again.</p>
        <Button variant="secondary" onClick={retry}>Try again</Button>
      </section> : !summary ? <MimoLoadingIndicator message="Looking through your journal" />
        : !summary.total ? <section className="meadow-empty-state" role="status">
          <EmptyStateSticker kind="insights" />
          <h2>{hasOlder ? 'No entries in this period' : 'Your insights start with one entry'}</h2>
          <p>{hasOlder ? 'Try a longer date range to revisit earlier entries.' : 'See what you write about and when you make time to journal.'}</p>
          {hasOlder ? <Button onClick={() => changePeriod(0)}>View all time</Button>
            : <Button onClick={() => onWriteJournal('')}>Write your first entry</Button>}
        </section> : <div className="insights-grid">
          <Reflection summary={summary} write={onWriteJournal} />
          <JournalThemes {...summary} write={onWriteJournal} />
          <WritingRhythm {...summary} />
        </div>}
    </div>
  </main>;
}
