import WorldNavigation from '../../components/WorldNavigation';
import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import { supabase } from '../auth/auth';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { AutoResizeTextarea, Button } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import { usePersistentConversation } from './usePersistentConversation';
import '../thoughts/journal-cards.css';
import './talk.css';

function ThinkingIndicator({ label = 'Thinking…' }: { label?: string }) {
  return <div className="talk-loading-reply" role="status">
    <span className="talk-typing-dots" aria-hidden="true"><i /><i /><i /></span>
    <span>{label}</span>
  </div>;
}

export default function Talk() {
  const user = useRecoilValue(userState) as { name?: string };
  const location = useLocation();
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const chat = usePersistentConversation(conversationId);
  const [draft, setDraft] = useState('');
  const initialThought = useRef(location.state?.thought);
  const started = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const input = useRef<HTMLTextAreaElement>(null);
  const pending = chat.pending;

  useEffect(() => {
    if (started.current || chat.loading || chat.error) return;
    if (typeof initialThought.current === 'string' && initialThought.current.trim()) {
      if (!chat.send(initialThought.current)) return;
      navigate('/talk', { replace: true, state: null });
    }
    started.current = true;
  }, [chat.send, chat.loading, chat.error, navigate]);

  useLayoutEffect(() => {
    const element = history.current;
    if (element && followLatest.current) element.scrollTop = element.scrollHeight;
  }, [chat.messages.length, pending, chat.loading]);


  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (chat.send(draft)) {
      followLatest.current = true;
      setDraft('');
      input.current?.focus({ preventScroll: true });
    }
  }

  return <div className="talk-screen">
    <WorldNavigation
      showConversations
      conversationsDisabled={pending || chat.loading}
      name={user.name || 'friend'}
      onReset={() => { void chat.fresh().then(() => navigate('/talk', { replace: true })); input.current?.focus({ preventScroll: true }); }}
      resetDisabled={pending || chat.loading}
      onSignOut={async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }}
    />
    <main className="mimo-ui talk-page mimo-page-container" aria-label="Talk with Mimo">
    <div className="talk-panel">

      <div ref={history} className="talk-history" onScroll={event => {
        const element = event.currentTarget;
        followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
      }} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
        {chat.loading && <div className="talk-restoring journal-loading" role="status">
          <div className="journal-loading-mascot" aria-hidden="true"><MimoMascot expression="thinking" /></div>
          <p>Opening your conversation<span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span></p>
        </div>}
        {!chat.loading && !pending && !chat.messages.length && !chat.error && <div className="talk-mimo-row"><div className="talk-bubble-mascot" aria-hidden="true"><MimoMascot expression="idle" /></div><div className="talk-welcome"><p>Hi, I’m here. What’s on your mind?</p></div></div>}
        {chat.hasMore && <Button variant="secondary" size="small" onClick={() => { followLatest.current = false;
          const element = history.current;
          const height = element?.scrollHeight ?? 0;
          const top = element?.scrollTop ?? 0;
          void chat.older().then(() => requestAnimationFrame(() => {
            if (element) element.scrollTop = top + element.scrollHeight - height;
          })); }}>Older messages</Button>}
        {!chat.loading && chat.messages.map(message => message.role === 'user'
          ? <div className="talk-turn" key={`${message.request_id}-${message.role}`}><article className="talk-message talk-message-user"><span className="sr-only">You</span><p>{message.content}</p></article>
              {message.status !== 'complete' && <div className="talk-mimo-row">
                <div className="talk-bubble-mascot" aria-hidden="true"><MimoMascot expression={chat.pendingRequestId === message.request_id ? 'thinking' : 'concerned'} /></div>
                <article className="talk-message talk-message-mimo">
                  <span className="talk-speaker">Mimo</span>
                  {chat.pendingRequestId === message.request_id ? <ThinkingIndicator />
                    : <><p>No reply was saved for this message.</p>{chat.failed?.id === message.id && <Button variant="secondary" size="small" disabled={chat.loading} onClick={() => chat.send(message.content, message.request_id)}>Retry</Button>}</>}
                </article>
              </div>}
            </div>
          : <div className="talk-turn" key={`${message.request_id}-${message.role}`}><div className="talk-mimo-row">
              <div className="talk-bubble-mascot" aria-hidden="true"><MimoMascot expression="idle" /></div>
              <article className="talk-message talk-message-mimo"><span className="talk-speaker">Mimo</span><p>{message.content}</p></article>
            </div></div>)}
        {chat.error && <div className="talk-retry" role="alert"><p>{chat.error}</p>{!chat.failed && <Button variant="secondary" size="small" onClick={() => void chat.reload()}>Reload conversation</Button>}</div>}
      </div>
      <p className="talk-storage-controls">Chats are saved to your account. Manage them in Conversations.</p>
      <form className="talk-composer" onSubmit={submit}>
        <AutoResizeTextarea ref={input} label="Message Mimo" name="message" placeholder="What’s on your mind?" maxLength={2000} maxHeight={140} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (!pending) submit();
          }
        }} />
        <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || pending || chat.loading || !!chat.error && !chat.currentId}><ArrowUp size={21} /></Button>
      </form>
    </div>
  </main></div>;
}
