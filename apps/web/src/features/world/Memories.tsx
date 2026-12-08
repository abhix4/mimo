import AssetIcon from '../../components/AssetIcon';
import EmptyStateSticker from '../../components/EmptyStateSticker';
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Dialog } from '../../components/ui/mimo';
import type { Conversation } from './conversation';
interface Props { open: boolean; onOpenChange: (open: boolean) => void; conversations: Conversation[]; onVisit: (conversationId: string, momentId: string) => void }
export default function Memories({ open, onOpenChange, conversations, onVisit }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [momentId, setMomentId] = useState('');
  const conversationsWithMoments = conversations.filter(c => c.moments.length);
  const selected = conversationsWithMoments.find(c => c.id === selectedId);
  const moment = selected?.moments.find(m => m.id === momentId) ?? selected?.moments.at(-1);
  return <Dialog open={open} onOpenChange={next => { onOpenChange(next); if (!next) setSelectedId(null); }} title="Our little moments" description="Little conversations from this visit. They stay here only while this page is open.">
    {!selected ? conversationsWithMoments.length ? <div className="world-memory-list">{[...conversationsWithMoments].reverse().map(c => <button key={c.id} className="world-memory-item" onClick={() => { setSelectedId(c.id); setMomentId(c.moments.at(-1)!.id); }}><AssetIcon name="journal" size={21} /><span><strong>{c.title}</strong><small>{c.moments.length} {c.moments.length === 1 ? 'moment' : 'moments'} together</small></span><ArrowRight size={16} aria-hidden="true" /></button>)}</div> : <div className="world-memory-empty"><EmptyStateSticker kind="memories" size={96} /><p>Our story is just beginning. Share a little thought, and you can find it here later.</p></div> : <div className="world-memory-detail"><Button variant="ghost" size="small" onClick={() => setSelectedId(null)}><ArrowLeft size={15} />All conversations</Button><label htmlFor="memory-moment">Choose a moment</label><select id="memory-moment" value={moment?.id ?? ''} onChange={e => setMomentId(e.target.value)}>{selected.moments.map((m, i) => <option key={m.id} value={m.id}>{i + 1}. {m.thought.slice(0, 55)}{m.thought.length > 55 ? '…' : ''}</option>)}</select><p className="world-memory-thought">“{moment?.thought}”</p><Button onClick={() => { if (moment) { onVisit(selected.id, moment.id); setSelectedId(null); onOpenChange(false); } }}>Revisit this moment <ArrowRight size={17} /></Button></div>}
  </Dialog>;
}
