import AssetIcon from '../../components/AssetIcon';
import { Search, X, Plus } from 'lucide-react';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { getJournalSticker } from './JournalSticker';
import JournalEmojiPicker from './JournalEmojiPicker';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRecoilState } from 'recoil';
import { isThoughtUpdated } from '../../app/state';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/mimo';
import MimoLoadingIndicator from '../mascot/MimoLoadingIndicator';
import { MimoMascot } from '../mascot/MimoMascot';
import ThoughtCard from './ThoughtCard';
import { createThought, listThoughts, updateThought } from './api';
import { toast } from 'react-hot-toast';
import './journal-cards.css';

const pageSize = 50;
const JournalEditor = lazy(() => import('./JournalEditor'));

function FirstEntryCelebration({ onDismiss }) {
  const mascot = useRef(null);
  const celebration = useRef(null);
  useEffect(() => {
    celebration.current?.focus({ preventScroll: true });
    celebration.current?.scrollIntoView({ block: 'nearest' });
    mascot.current?.celebrate();
  }, []);

  return <section className="journal-celebration" ref={celebration} tabIndex={-1}
    aria-labelledby="first-entry-title" aria-describedby="first-entry-message">
    <div className="journal-celebration-mascot" aria-hidden="true">
      <MimoMascot ref={mascot} />
    </div>
    <div className="journal-celebration-bubble">
      <h2 id="first-entry-title">You saved your first entry!</h2>
      <div id="first-entry-message">
        <p>I’m glad you made a little time for yourself.</p>
        <span className="journal-celebration-reward"><AssetIcon name="carrot" size={24} />+5 carrots</span>
      </div>
      <Button variant="ghost" size="icon" aria-label="Dismiss celebration" onClick={onDismiss}><X size={18} /></Button>
    </div>
  </section>;
}

export default function Vault({ journalStart }) {
  const [thoughts, setThoughts] = useState([]);
  const [firstEntryId, setFirstEntryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isUpdated, refresh] = useRecoilState(isThoughtUpdated);
  const [editor, setEditor] = useState(null);
  const searchInput = useRef(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('📔');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [empty, setEmpty] = useState(true);
  const editorBox = useRef(null);
  const initialMarkdown = useRef(null);
  const journalList = useRef(null);
  const moreRequest = useRef(null);
  const newButton = useRef(null);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setMoreError(false);
    listThoughts(0, pageSize + 1).then(({ data }) => {
      if (!active) return;
      setThoughts(data.slice(0, pageSize));
      setHasMore(data.length > pageSize);
    }).catch(() => {
      if (active) setLoadError('Couldn’t load your journal. Please try again.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; moreRequest.current = null; };
  }, [isUpdated]);

  async function loadMore() {
    if (loading || moreRequest.current) return;
    setMoreError(false);
    setLoading(true);
    const request = listThoughts(thoughts.length, pageSize + 1);
    moreRequest.current = request;
    try {
      const { data } = await request;
      if (moreRequest.current !== request) return;
      setThoughts(previous => [...previous, ...data.slice(0, pageSize)]);
      setHasMore(data.length > pageSize);
    } catch {
      if (moreRequest.current === request) setMoreError(true);
    } finally {
      if (moreRequest.current === request) {
        setLoading(false);
        moreRequest.current = null;
      }
    }
  }

  useLayoutEffect(() => {
    if (journalStart?.current == null) return;
    openEditor(null, journalStart.current);
    journalStart.current = null;
  }, [journalStart]);

  const dirty = editor && (title !== editor.title || emoji !== editor.emoji ||
    (!editor.id && !!draft.trim()) ||
    (initialMarkdown.current !== null && draft !== initialMarkdown.current));
  useEffect(() => {
    if (!dirty) return;
    function warnBeforeLeaving(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [dirty]);

  useEffect(() => {
    if (!editor) return;
    const page = editorBox.current?.closest('.mimo-journal-page');
    editorBox.current?.querySelector('#journal-editor-title')?.focus({ preventScroll: true });
    if (page && editorBox.current) {
      page.scrollTo({
        top: page.scrollTop + editorBox.current.getBoundingClientRect().top - page.getBoundingClientRect().top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  }, [editor]);

  function openEditor(thought, initialText = '') {
    if (editor) return;
    setFirstEntryId(null);
    initialMarkdown.current = null;
    setDraft(thought?.content ?? initialText);
    setTitle(thought?.title || '');
    setEmoji(thought?.emoji || '📔');
    setSaveError('');
    setEmpty(true);
    setEditor({
      title: thought?.title || '', emoji: thought?.emoji || '📔', creationId: crypto.randomUUID(),
      id: thought?.id || null, content: thought?.content ?? initialText, format: thought?.contentFormat || 'plain',
      createdAt: thought?.createdAt || null,
    });
  }
  function closeEditor({ restoreFocus = true } = {}) {
    setEditor(null);
    setDraft('');
    setSaveError('');
    if (!restoreFocus) return;
    requestAnimationFrame(() => {
      const card = editor?.id && journalList.current?.querySelector(`[data-entry-id="${CSS.escape(editor.id)}"] .journal-card-open`);
      (card || newButton.current)?.focus();
    });
  }
  function closeSearch() {
    setSearch('');
    searchInput.current?.focus();
  }
  async function save(event) {
    event.preventDefault();
    if (empty || draft.length > 10000 || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const { data } = editor.id
        ? await updateThought(editor.id, draft, 'markdown', title, emoji)
        : await createThought(draft, 'markdown', title, emoji, editor.creationId);
      const firstEntry = !editor.id && data[0]?.isFirstEntry;
      if (firstEntry) {
        // Show the saved page alongside Mimo while the journal refreshes.
        setThoughts(data);
        setSearch('');
        setFirstEntryId(data[0].id);
      } else {
        toast.success(editor.id ? 'Entry updated' : 'Entry saved · +5 carrots', { id: 'journal-save', duration: 1800 });
      }
      closeEditor({ restoreFocus: !firstEntry });
      refresh(value => !value);
    } catch {
      setSaveError('Couldn’t save your entry. Your words are still here. Please try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const matches = thoughts.filter(thought =>
    `${thought.title || ''} ${thought.content || ''}`.toLowerCase().includes(query)
  );

  return <div className="journal-screen">
    <main className="mimo-journal-page">
    <div className="mimo-page-container">
      {!editor && <header className="page-heading journal-heading-row">
        <h1><AssetIcon name="journal" size={40} />Journals</h1>
        <div className="journal-search-wrap" role="search">
          <Search size={18} aria-hidden="true" />
          <input ref={searchInput} type="search" aria-label="Search journals" placeholder="Search journals" value={search}
            onChange={event => { setFirstEntryId(null); setSearch(event.target.value); }}
            onKeyDown={event => { if (event.key === 'Escape') closeSearch(); }} />
          {search && <button type="button" aria-label="Clear search" onClick={closeSearch}><X size={18} /></button>}
        </div>
        <Button size="small" ref={newButton} onClick={() => openEditor(null)}><Plus size={19} />New entry</Button>
      </header>}
      {editor && <h1 className="sr-only">{editor.id ? 'Edit entry' : 'New entry'}</h1>}
      {editor && <section ref={editorBox} className="journal-compose-box" data-cover={getJournalSticker(emoji).cover} aria-label="Journal editor">
        <form onSubmit={save}>
          <header>
            <div className="journal-editor-name">
              <JournalEmojiPicker value={emoji} onChange={setEmoji} disabled={saving} />
              <input
                id="journal-editor-title" className="journal-document-title" aria-label="Journal name"
                placeholder="Untitled" value={title} onChange={event => setTitle(event.target.value)}
                maxLength={120} disabled={saving} enterKeyHint="next"
                onKeyDown={event => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  editorBox.current?.querySelector('[role="textbox"]')?.focus();
                }}
              />
            </div>
            <div className="journal-editor-meta">{editor.createdAt && <time dateTime={new Date(editor.createdAt).toISOString()}>{new Date(editor.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}<span>{draft.length.toLocaleString()} / 10,000</span></div>
          </header>
          <Suspense fallback={<div className="journal-document" role="status">Opening editor…</div>}><JournalEditor content={editor.content} format={editor.format} disabled={saving} onChange={(value, isEmpty) => { initialMarkdown.current ??= value; setDraft(value); setEmpty(isEmpty); }} /></Suspense>
          {draft.length > 10000 && <p className="journal-save-error" role="alert">Your entry is over 10,000 characters. Shorten it to save.</p>}
          {saveError && <p id="journal-save-error" className="journal-save-error" role="alert">{saveError}</p>}
          <footer>
            <Button variant="ghost" type="button" onClick={() => dirty ? setDiscarding(true) : closeEditor()} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={empty || draft.length > 10000 || saving}>{saving ? 'Saving…' : 'Save entry'}</Button>
          </footer>
        </form>
        <AlertDialog open={discarding} onOpenChange={setDiscarding}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
              <AlertDialogDescription>Your unsaved writing will be lost.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep writing</AlertDialogCancel>
              <AlertDialogAction onClick={() => closeEditor()}>Discard changes</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>}
      {!editor && (loading && !thoughts.length ? <MimoLoadingIndicator message="Gathering your thoughts" label="Loading journal entries" />
        : loadError ? <div className="meadow-empty-state" role="alert"><p>{loadError}</p><Button variant="secondary" onClick={() => refresh(value => !value)}>Try again</Button></div>
        : !matches.length ? <div className="meadow-empty-state" role="status">
            <EmptyStateSticker kind={query ? 'search' : 'journals'} />
            <h2>{!query ? 'Your first page is waiting' : hasMore ? 'No matches in these entries' : 'No matching entries'}</h2>
            <p>{query ? 'Try another word from the title or entry.' : 'Start with one thing you noticed today.'}</p>
            {query ? <Button variant="secondary" onClick={closeSearch}>Clear search</Button>
              : <Button onClick={() => openEditor(null)}>Write your first entry</Button>}
          </div>
        : <div className="journal-grid" ref={journalList}>
          {matches.map(thought => <ThoughtCard key={thought.id} createdAt={thought.createdAt} title={thought.title} emoji={thought.emoji} content={thought.content} contentFormat={thought.contentFormat} id={thought.id} onEdit={() => openEditor(thought)} actionsDisabled={!!editor} />)}
          {firstEntryId === matches[0].id && <FirstEntryCelebration onDismiss={() => {
            setFirstEntryId(null);
            journalList.current.querySelector('.journal-card-open')?.focus();
          }} />}
        </div>)}
      {!editor && hasMore && !loadError && <div className="journal-more">
        {moreError && <p role="alert">Couldn’t load older entries. Please try again.</p>}
        <Button variant="secondary" disabled={loading} onClick={loadMore}>
          {loading ? 'Loading…' : query ? 'Search older entries' : 'Load older entries'}
        </Button>
      </div>}
    </div>
  </main>
  </div>;
}
