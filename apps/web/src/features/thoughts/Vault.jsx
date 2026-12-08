import WorldNavigation from '../../components/WorldNavigation';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { supabase } from '../auth/auth';
import JournalEmojiPicker from './JournalEmojiPicker';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useRecoilState, useRecoilValue } from 'recoil';
import { isThoughtUpdated, userState } from '../../app/state';
import { Button } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import ThoughtCard from './ThoughtCard';
import { createThought, listThoughts, updateThought } from './api';
import { toast } from 'react-hot-toast';
import './journal-cards.css';

const JournalEditor = lazy(() => import('./JournalEditor'));

export default function Vault() {
  const user = useRecoilValue(userState);
  const [thoughts, setThoughts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isUpdated, refresh] = useRecoilState(isThoughtUpdated);
  const [editor, setEditor] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('📔');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [empty, setEmpty] = useState(true);
  const editorBox = useRef(null);
  const trigger = useRef(null);
  const newButton = useRef(null);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    listThoughts().then(({ data }) => {
      if (active) setThoughts(data);
    }).catch(() => {
      if (active) setLoadError('Couldn’t load your journal. Please try again.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isUpdated]);

  useEffect(() => {
    if (!editor) return;
    const page = editorBox.current?.closest('.mimo-journal-page');
    if (page && editorBox.current) {
      page.scrollTo({
        top: page.scrollTop + editorBox.current.getBoundingClientRect().top - page.getBoundingClientRect().top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  }, [editor]);

  function openEditor(thought, button) {
    if (editor) return;
    trigger.current = button;
    setDraft(thought?.content || '');
    setTitle(thought?.title || '');
    setEmoji(thought?.emoji || '📔');
    setSaveError('');
    setEmpty(true);
    setEditor({ creationId: crypto.randomUUID(), id: thought?.id || null, content: thought?.content || '', format: thought?.contentFormat || 'plain', createdAt: thought?.createdAt || null });
  }
  function closeEditor() {
    setEditor(null);
    setDraft('');
    setSaveError('');
    requestAnimationFrame(() => {
      const button = trigger.current?.isConnected ? trigger.current : newButton.current;
      button?.focus({ preventScroll: true });
    });
  }
  function closeSearch() {
    setSearchOpen(false);
    setSearch('');
  }
  async function save(event) {
    event.preventDefault();
    if (empty || draft.length > 10000 || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      if (editor.id) await updateThought(editor.id, draft, 'markdown', title, emoji);
      else await createThought(draft, 'markdown', title, emoji, editor.creationId);
      toast.success(editor.id ? 'Entry updated' : 'Entry saved · +5 carrots', { id: 'journal-save', duration: 1800 });
      closeEditor();
      refresh(value => !value);
    } catch {
      setSaveError('Couldn’t save your entry. Your words are still here. Please try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return <div className="journal-screen">
    <WorldNavigation
      name={user.name || 'friend'}
      onNewEntry={button => openEditor(null, button)}
      onSearchJournals={() => { if (searchOpen) closeSearch(); else setSearchOpen(true); }}
      searchDisabled={!!editor}
      newEntryDisabled={!!editor}
      newEntryRef={newButton}
      onSignOut={async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }}
    />
    <main className="mimo-journal-page min-h-screen pb-12">
    <div className="mimo-page-container">
      <h1 className="sr-only">Journals</h1>
      {!editor && searchOpen && <div className="journal-search-wrap"><input type="search" aria-label="Search journals" placeholder="Search your journals…" value={search} onChange={event => setSearch(event.target.value)} autoFocus /><button type="button" aria-label="Close journal search" onClick={closeSearch}>×</button></div>}
      {editor && <section ref={editorBox} className="journal-compose-box" aria-label="Journal editor">
        <form onSubmit={save}>
          <header>
            <div className="journal-editor-name">
              <JournalEmojiPicker value={emoji} onChange={setEmoji} disabled={saving} />
              <input id="journal-editor-title" className="journal-document-title" aria-label="Journal name" placeholder="Untitled" value={title} onChange={event => setTitle(event.target.value)} maxLength={120} disabled={saving} />
            </div>
            <div className="journal-editor-meta">{editor.createdAt && <time dateTime={new Date(editor.createdAt).toISOString()}>{new Date(editor.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>}<span>{draft.length.toLocaleString()} / 10,000</span></div>
          </header>
          <Suspense fallback={<div className="journal-document" role="status">Opening editor…</div>}><JournalEditor content={editor.content} format={editor.format} disabled={saving} onChange={(value, isEmpty) => { setDraft(value); setEmpty(isEmpty); }} /></Suspense>
          {draft.length > 10000 && <p className="journal-save-error" role="alert">Your entry is over 10,000 characters. Shorten it to save.</p>}
          {saveError && <p id="journal-save-error" className="journal-save-error" role="alert">{saveError}</p>}
          <footer>
            <Button variant="ghost" type="button" onClick={closeEditor} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={empty || draft.length > 10000 || saving}>{saving ? 'Saving…' : 'Save entry'}</Button>
          </footer>
        </form>
      </section>}
      {!editor && (loading && !thoughts.length ? <div className="journal-loading" role="status">
        <div className="journal-loading-mascot" aria-hidden="true"><MimoMascot expression="thinking" /></div>
        <p>Gathering your thoughts<span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span></p>
        <span className="sr-only">Loading journal entries</span>
      </div> : loadError ? <div className="meadow-empty-state" role="alert"><p>{loadError}</p><Button variant="secondary" onClick={() => refresh(value => !value)}>Try again</Button></div>
        : !thoughts.filter(thought => `${thought.title || ''} ${thought.content || ''}`.toLowerCase().includes(search.trim().toLowerCase())).length && !editor ? <div className="meadow-empty-state"><EmptyStateSticker kind={search ? 'search' : 'journals'} /><h3>{search ? 'No journals found' : 'Nothing here'}</h3><p>{search ? 'Try another search.' : 'Choose New entry to begin.'}</p></div>
        : <div className="journal-grid">
          {thoughts.filter(thought => `${thought.title || ''} ${thought.content || ''}`.toLowerCase().includes(search.trim().toLowerCase())).map(thought => <ThoughtCard key={thought.id} createdAt={thought.createdAt} title={thought.title} emoji={thought.emoji} content={thought.content} contentFormat={thought.contentFormat} id={thought.id} onEdit={button => openEditor(thought, button)} actionsDisabled={!!editor} />)}
        </div>)}
    </div>
  </main>
  </div>;
}
