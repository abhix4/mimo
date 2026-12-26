import { useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import JournalSticker, { getJournalSticker } from './JournalSticker';
import { useSetRecoilState } from 'recoil';
import { isThoughtUpdated } from '../../app/state';
import { toast } from 'react-hot-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../../components/ui/alert-dialog';
import { removeThought } from './api';
import './journal-cards.css';

export default function ThoughtCard({ title = '', emoji = '📔', createdAt, id, onEdit, actionsDisabled = false }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deletingRef = useRef(false);
  const refresh = useSetRecoilState(isThoughtUpdated);
  const name = title.trim() || 'Untitled entry';

  async function remove() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      await removeThought(id);
      setDeleteOpen(false);
      refresh(value => !value);
      toast.success('Entry removed');
    } catch {
      setDeleteError('Couldn’t delete this entry. Please try again.');
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return <article className="journal-entry journal-title-card" data-entry-id={id} data-cover={getJournalSticker(emoji).cover}>
    <button className="journal-card-open" type="button" onClick={event => onEdit(event.currentTarget)} disabled={actionsDisabled} aria-label={`Open journal: ${name}`}>
      <JournalSticker value={emoji} className="journal-tile-sticker" />
      <span className="journal-tile-title">{name}</span>
      <time className="journal-tile-date" dateTime={createdAt ? new Date(createdAt).toISOString() : undefined}>{createdAt ? new Date(createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date unavailable'}</time>
    </button>
    <div className="journal-entry-actions">
      <button type="button" aria-label={`Edit journal: ${name}`} disabled={actionsDisabled} onClick={event => onEdit(event.currentTarget)}><Pencil size={18} aria-hidden="true" /></button>
      <AlertDialog open={deleteOpen} onOpenChange={open => { if (!deleting) { setDeleteOpen(open); setDeleteError(''); } }}>
        <AlertDialogTrigger asChild><button className="journal-card-delete" type="button" aria-label={`Delete journal: ${name}`} disabled={actionsDisabled}><Trash2 size={18} aria-hidden="true" /></button></AlertDialogTrigger>
        <AlertDialogContent className="journal-delete-dialog" onEscapeKeyDown={event => { if (deleting) event.preventDefault(); }}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
            <AlertDialogDescription>This permanently deletes the journal and everything written in it.</AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <p className="journal-delete-error" role="alert">{deleteError}</p>}
          <AlertDialogFooter className="journal-delete-actions">
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="journal-delete-action" disabled={deleting} onClick={event => { event.preventDefault(); void remove(); }}>{deleting ? 'Deleting…' : 'Delete'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  </article>;
}
