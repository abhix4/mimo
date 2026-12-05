import WorldNavigation from '../../components/WorldNavigation';
import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import { supabase } from '../auth/auth';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { AutoResizeTextarea, Button } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import { useConversation } from './useConversation';
import '../thoughts/journal-cards.css';
import './talk.css';

export default function Talk() {
  const user = useRecoilValue(userState) as { name?: string };
  const location = useLocation();
  const navigate = useNavigate();
  const chat = useConversation(true);
  const [draft, setDraft] = useState('');
  const initialThought = useRef(location.state?.thought);
  const started = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const input = useRef<HTMLTextAreaElement>(null);
  const pending = chat.state.pending;
  const moments = chat.conversation?.moments ?? [];

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (typeof initialThought.current === 'string' && initialThought.current.trim()) {
      chat.send(initialThought.current);
      navigate('/talk', { replace: true, state: null });
    }
  }, [chat.send, navigate]);

  useLayoutEffect(() => {
    const element = history.current;
    if (element && followLatest.current) element.scrollTop = element.scrollHeight;
  }, [moments.length, pending, chat.failure]);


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
      name={user.name || 'friend'}
      onReset={() => { chat.dispatch({ type: 'new' }); input.current?.focus({ preventScroll: true }); }}
      resetDisabled={!!pending || !moments.length}
      onSignOut={async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }}
    />
    <main className="mimo-ui talk-page" aria-label="Talk with Mimo">
    <div className="talk-panel">

      <div ref={history} className="talk-history" onScroll={event => {
        const element = event.currentTarget;
        followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
      }} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
        {!moments.length && !pending && !chat.failure && <div className="talk-mimo-row"><div className="talk-bubble-mascot" aria-hidden="true"><MimoMascot expression="idle" /></div><div className="talk-welcome"><p>Hi, I’m here. What’s on your mind?</p></div></div>}
        {[...moments, ...(pending ? [{ id: pending.id, thought: pending.text, reply: null }] : [])].map(moment => <div className="talk-turn" key={moment.id}>
          <article className="talk-message talk-message-user"><span className="sr-only">You</span><p>{moment.thought}</p></article>
          <div className="talk-mimo-row">
            <div className="talk-bubble-mascot" aria-hidden="true"><MimoMascot expression={moment.reply ? 'idle' : 'thinking'} /></div>
            <article className="talk-message talk-message-mimo">
              <span className="talk-speaker">Mimo</span>
              {moment.reply ? <p>{moment.reply.text}</p> : <div className="talk-loading-reply" role="status"><span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span><span className="sr-only">Mimo is thinking</span></div>}
            </article>
          </div>
        </div>)}
        {chat.failure && <div className="talk-retry" role="alert"><p>Couldn’t get a reply to “{chat.failure}”.</p><Button variant="secondary" size="small" onClick={() => chat.send(chat.failure!)}>Try again</Button></div>}
      </div>
      <form className="talk-composer" onSubmit={submit}>
        <AutoResizeTextarea ref={input} label="Message Mimo" name="message" placeholder="What’s on your mind?" maxLength={2000} maxHeight={140} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (!pending) submit();
          }
        }} />
        <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || !!pending}><ArrowUp size={21} /></Button>
      </form>
    </div>
  </main></div>;
}
