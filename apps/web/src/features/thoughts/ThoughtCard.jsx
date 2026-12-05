import { useEffect, useState } from 'react';
import { Clock, PencilLine, Trash2, Check, X } from 'lucide-react';
import { useSetRecoilState } from 'recoil';
import { isThoughtUpdated } from '../../app/state';
import { toast } from 'react-hot-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../../components/ui/alert-dialog';
import { removeThought, updateThought } from './api';
import './journal-cards.css';

export default function ThoughtCard({ time, content, id }) {
  const [draft, setDraft] = useState(content);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const refresh = useSetRecoilState(isThoughtUpdated);
  useEffect(() => { if (!editing) setDraft(content); }, [content, editing]);
  const date = new Date(time);
  const validDate = Number.isFinite(date.getTime());
  const dateLabel = validDate ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Saved entry';

  async function save() {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      await updateThought(id, draft);
      setEditing(false);
      refresh(value => !value);
      toast.success('Entry updated');
    } catch {
      toast.error('Couldn’t save your entry. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await removeThought(id);
      refresh(value => !value);
      toast.success('Entry removed');
    } catch {
      toast.error('Couldn’t delete your entry. Please try again.');
    }
  }

  return <article className="journal-entry">
    <header className="journal-entry-header">
      <span className="journal-entry-date"><Clock size={15} aria-hidden="true" /><time dateTime={validDate ? date.toISOString() : undefined}>{dateLabel}</time></span>
      <div className="journal-entry-actions">
        <button type="button" aria-label="Edit entry" disabled={editing} onClick={() => setEditing(true)}><PencilLine size={17} /></button>
        <AlertDialog>
          <AlertDialogTrigger asChild><button type="button" aria-label="Delete entry" disabled={saving}><Trash2 size={17} /></button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Delete this entry?</AlertDialogTitle><AlertDialogDescription>This entry will be permanently removed from your journal.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Keep entry</AlertDialogCancel><AlertDialogAction onClick={remove}>Delete entry</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </header>
    {editing ? <div className="journal-entry-editor">
      <textarea aria-label="Edit journal entry" value={draft} maxLength={10000} onChange={event => setDraft(event.target.value)} autoFocus disabled={saving} />
      <div className="journal-entry-edit-actions">
        <button type="button" disabled={saving} onClick={() => setEditing(false)}><X size={16} />Cancel</button>
        <button type="button" disabled={saving || !draft.trim()} onClick={save}><Check size={16} />{saving ? 'Saving…' : 'Save'}</button>
      </div>
    </div> : <p className="journal-entry-content">{content}</p>}
  </article>;
}
