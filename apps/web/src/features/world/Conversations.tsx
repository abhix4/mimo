import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import api from '../../lib/api';
import AssetIcon from '../../components/AssetIcon';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { Button } from '../../components/ui/mimo';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '../../components/ui/alert-dialog';
import { MimoMascot } from '../mascot/MimoMascot';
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
      <h1 className="sr-only">Your conversations</h1>
      <p className="conversations-note">Your little chats with Mimo, saved here. Revisit one anytime, or delete it and its messages.</p>
      {error && <div className="conversations-error" role="alert"><p>{error}</p>{!selected && <Button variant="secondary" size="small" disabled={loading} onClick={() => void load()}>Try again</Button>}</div>}
      {loading && !items.length ? <div className="journal-loading conversations-loading" role="status"><div className="journal-loading-mascot" aria-hidden="true"><MimoMascot expression="thinking" /></div><p>Finding your conversations<span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span></p></div>
        : !items.length && !error ? <div className="conversations-empty"><EmptyStateSticker kind="conversations" /><p>No conversations yet. Mimo’s ready when you are.</p><Link className="world-page-link" to="/talk">Say hello to Mimo</Link></div>
        : <ul className="conversations-list">{items.map(item => <li key={item.id}>
          <Link className="conversation-open" to={`/talk/${item.id}`}>
            <AssetIcon name="conversation" size={44} />
            <span className="conversation-summary"><strong>{item.title || 'A little conversation'}</strong><time dateTime={new Date(item.updated_at).toISOString()}>{new Date(item.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time></span>
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <Button variant="ghost" size="icon" aria-label={`Delete conversation: ${item.title}`} disabled={loading || deleting} onClick={() => { setError(''); setSelected(item); }}><AssetIcon name="trash" size={26} /></Button>
        </li>)}</ul>}
      {hasMore && <Button variant="secondary" disabled={loading || deleting} onClick={() => void load(items.length)}>{loading ? 'Loading…' : 'Load more'}</Button>}
    </div>
    <AlertDialog open={selected !== null} onOpenChange={open => { if (!open && !deleting) { setSelected(null); setError(''); } }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete this conversation?</AlertDialogTitle><AlertDialogDescription>“{selected?.title || 'A little conversation'}” and all its messages will be permanently deleted.</AlertDialogDescription></AlertDialogHeader>
        {error && <p role="alert">{error}</p>}
        <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel><AlertDialogAction disabled={deleting} onClick={event => { event.preventDefault(); void remove(); }}>{deleting ? 'Deleting…' : 'Delete conversation'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>;
}
