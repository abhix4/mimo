import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Trash2 } from 'lucide-react';
import api from '../../lib/api';
import AssetIcon from '../../components/AssetIcon';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { Button } from '../../components/ui/mimo';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '../../components/ui/alert-dialog';
import MimoLoadingIndicator from '../mascot/MimoLoadingIndicator';
import type { SavedConversation } from './usePersistentConversation';
import './conversations.css';

export default function Conversations() {
  const [items, setItems] = useState<SavedConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SavedConversation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const mounted = useRef(true);
  const busy = useRef(false);

  async function load(offset = 0) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<{ conversations: SavedConversation[]; hasMore: boolean }>('/api/conversations', { params: { offset } });
      if (mounted.current) {
        setItems(previous => offset ? [...previous, ...data.conversations] : data.conversations);
        setHasMore(data.hasMore);
      }
    } catch { if (mounted.current) setError('Couldn’t load your conversations. Please try again.'); }
    finally { busy.current = false; if (mounted.current) setLoading(false); }
  }
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; };
  }, []);

  async function remove() {
    if (!selected || busy.current) return;
    busy.current = true;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/api/conversations/${selected.id}`);
      if (mounted.current) {
        setItems(previous => previous.filter(item => item.id !== selected.id));
        setSelected(null);
      }
    } catch { if (mounted.current) setError('Couldn’t delete this conversation. Please try again.'); }
    finally { busy.current = false; if (mounted.current) setDeleting(false); }
  }

  return <main className="mimo-ui conversations-page" aria-label="Your conversations">
    <div className="conversations-content mimo-page-container">
      <header className="page-heading">
        <h1><AssetIcon name="conversation" size={40} />Conversations</h1>
        <Link className="world-back" to="/talk"><ArrowLeft size={18} />Back to Talk</Link>
      </header>
      {error && !selected && <div className="conversations-error" role="alert"><p>{error}</p><Button variant="secondary" size="small" disabled={loading} onClick={() => void load(items.length)}>Try again</Button></div>}
      {loading && !items.length ? <MimoLoadingIndicator message="Finding your conversations" />
        : !items.length && !error ? <div className="conversations-empty"><EmptyStateSticker kind="conversations" /><p>No conversations yet. Mimo’s ready when you are.</p><Link className="mimo-button mimo-button--primary" to="/talk">Say hello to Mimo</Link></div>
        : <ul className="conversations-list">{items.map(item => <li key={item.id}>
          <Link className="conversation-open" to={`/talk/${item.id}`}>
            <AssetIcon name="conversation" size={30} />
            <span className="conversation-summary"><strong>{item.title || 'Untitled conversation'}</strong><time dateTime={new Date(item.updated_at).toISOString()}>{new Date(item.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time></span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
          <Button variant="ghost" size="icon" aria-label={`Delete conversation: ${item.title || 'Untitled conversation'}`} disabled={loading || deleting} onClick={() => { setError(''); setSelected(item); }}><Trash2 size={18} aria-hidden="true" /></Button>
        </li>)}</ul>}
      {hasMore && !error && <Button variant="secondary" disabled={loading || deleting} onClick={() => void load(items.length)}>{loading ? 'Loading…' : 'Load more'}</Button>}
    </div>
    <AlertDialog open={selected !== null} onOpenChange={open => { if (!open && !deleting) { setSelected(null); setError(''); } }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete this conversation?</AlertDialogTitle><AlertDialogDescription>“{selected?.title || 'Untitled conversation'}” and all its messages will be permanently deleted.</AlertDialogDescription></AlertDialogHeader>
        {error && <p role="alert">{error}</p>}
        <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel><AlertDialogAction disabled={deleting} onClick={event => { event.preventDefault(); void remove(); }}>{deleting ? 'Deleting…' : 'Delete conversation'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>;
}
