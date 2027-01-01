import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronDown, History, SquarePen, X } from 'lucide-react';
import { isCheckInId, mimoCheckIns } from '@wishper/contracts';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { AutoResizeTextarea, Button } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import DictationButton, { textareaTarget } from '../dictation/DictationButton';
import { usePersistentConversation } from './usePersistentConversation';
import { useTalkCheckIn } from './useTalkCheckIn';
import './talk.css';

const starters = ['Help me reflect on today', 'I have a lot on my mind', 'I want to share a small win'];

function dayLabel(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

function MimoReply({ children }: { children: ReactNode }) {
  return <article className="talk-message talk-message-mimo">
    <span className="sr-only">Mimo</span>{children}
  </article>;
}

function ThinkingIndicator({ label = 'Thinking…' }: { label?: string }) {
  return <div className="talk-loading-reply" role="status">
    <span className="talk-typing-dots" aria-hidden="true"><i /><i /><i /></span>
    {label}
  </div>;
}

export default function Talk() {
  const location = useLocation();
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const chat = usePersistentConversation(conversationId);
  // Keep drafts in memory only, separate from saved messages and other chats.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draftId = chat.currentId ?? 'new';
  const draft = drafts[draftId] ?? '';
  const [previewText, setPreviewText] = useState<string | null>(null);
  const dictating = previewText !== null;
  useLayoutEffect(() => setPreviewText(null), [draftId]);
  function setDraft(value: string) {
    setDrafts(previous => ({ ...previous, [draftId]: value }));
  }
  const initialThought = location.state?.thought;
  const homeQuestion = isCheckInId(location.state?.checkInId) ? location.state.checkInId : undefined;
  const started = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const input = useRef<HTMLTextAreaElement>(null);
  const pickedStarter = useRef(false);
  const busy = chat.pending || chat.loading;
  const showWelcome = !busy && !chat.messages.length && !chat.error;
  const { question, choosing, dismiss } = useTalkCheckIn({
    room: draftId, messages: chat.messages, fromHistory: !!conversationId,
    ready: !busy && !chat.error && !initialThought && !chat.failed,
    fromHome: initialThought ? undefined : homeQuestion, drafting: dictating || !!draft,
  });
  const cannotSend = dictating || !draft.trim() || busy || Boolean(chat.error && !chat.currentId);
  const [awayFromLatest, setAwayFromLatest] = useState(false);
  const title = showWelcome || !chat.currentTitle ? 'Talk with Mimo' : chat.currentTitle;
  const companion = <div className="talk-companion" aria-hidden="true">
    <MimoMascot inputs={{ typing: dictating || !!draft.trim(), pending: busy }} />
  </div>;

  function scrollToLatest() {
    followLatest.current = true;
    setAwayFromLatest(false);
    if (history.current) history.current.scrollTop = showWelcome ? 0 : history.current.scrollHeight;
  }
  async function startChat() {
    const id = await chat.fresh();
    if (!id) return;
    if (conversationId) navigate(`/talk/${id}`, { replace: true });
    input.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (started.current || chat.loading || chat.error) return;
    if (typeof initialThought === 'string' && initialThought.trim()) {
      if (!chat.send(initialThought, undefined, homeQuestion)) return;
    }
    if (initialThought || homeQuestion) {
      navigate('/talk', { replace: true, state: null });
    }
    started.current = true;
  }, [chat.send, chat.loading, chat.error, initialThought, homeQuestion, navigate]);

  useLayoutEffect(scrollToLatest, [chat.currentId]);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      if (followLatest.current) scrollToLatest();
    });
    observer.observe(history.current!);
    return () => observer.disconnect();
  }, [showWelcome]);
  useLayoutEffect(() => {
    if (followLatest.current) scrollToLatest();
  }, [chat.messages.length, chat.pending, chat.loading, draft, question]);

  async function loadOlder() {
    const element = history.current;
    if (!element) return;
    followLatest.current = false;
    const offset = element.scrollHeight - element.scrollTop;
    if (await chat.older()) {
      requestAnimationFrame(() => { element.scrollTop = element.scrollHeight - offset; });
    }
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!cannotSend && chat.send(draft, undefined, question)) {
      dismiss();
      followLatest.current = true;
      setDraft('');
      input.current?.focus({ preventScroll: true });
    }
  }

  return <div className="talk-screen">
    <main className="mimo-ui talk-page mimo-page-container" aria-labelledby="talk-title">
      <div className="talk-panel">
        <header className="talk-toolbar">
          {!showWelcome && companion}
          <h1 id="talk-title" title={title}>{title}</h1>
          <Link to="/conversations" aria-label="Conversations" title="Conversations">
            <History size={20} aria-hidden="true" /><span>History</span>
          </Link>
          {!showWelcome && <button type="button" aria-label="Start a new conversation" title="New chat" onClick={startChat} disabled={busy || dictating}>
            <SquarePen size={19} aria-hidden="true" /><span>New chat</span>
          </button>}
        </header>
        <div className="talk-scroll-region">
          <div ref={history} className="talk-history" onScroll={event => {
            if (showWelcome || chat.loading) return;
            const element = event.currentTarget;
            followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
            setAwayFromLatest(!followLatest.current);
          }} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
            {chat.loading && <div className="talk-restoring"><ThinkingIndicator label="Opening your chat…" /></div>}
            {showWelcome && <div className="talk-intro">
              {companion}
              {choosing ? <ThinkingIndicator /> : <h2 className="talk-welcome">{question ? mimoCheckIns[question] : 'What’s on your mind?'}</h2>}
              {!dictating && <Dropdown.Root>
                <Dropdown.Trigger className="talk-prompt-trigger">
                  Help me start <ChevronDown size={16} aria-hidden="true" />
                </Dropdown.Trigger>
                <Dropdown.Portal>
                  <Dropdown.Content className="mimo-ui world-account-menu talk-prompts" sideOffset={5} collisionPadding={12}
                    onCloseAutoFocus={event => {
                      if (!pickedStarter.current) return;
                      pickedStarter.current = false;
                      event.preventDefault();
                      input.current?.focus({ preventScroll: true });
                    }}>
                    {starters.map(text => <Dropdown.Item key={text} disabled={draft.length + text.length + 1 > 2000}
                      onSelect={() => {
                        pickedStarter.current = true;
                        dismiss();
                        setDraft(draft.trim() && !starters.includes(draft) ? draft + '\n' + text : text);
                      }}>
                      {text}
                    </Dropdown.Item>)}
                  </Dropdown.Content>
                </Dropdown.Portal>
              </Dropdown.Root>}
            </div>}
            {chat.hasMore && !chat.loading && <Button variant="secondary" size="small" className="talk-older" disabled={busy} onClick={loadOlder}>Older messages</Button>}
            {!chat.loading && chat.messages.map((message, i) => {
              const date = new Date(message.created_at);
              const newDay = i === 0
                ? date.toDateString() !== new Date().toDateString()
                : new Date(chat.messages[i - 1].created_at).toDateString() !== date.toDateString();
              return <div className="talk-turn" key={`${message.request_id}-${message.role}`}>
                {newDay && <time className="talk-date" dateTime={date.toISOString()}>{dayLabel(message.created_at)}</time>}
                {message.role === 'user' ? <>
                  <article className="talk-message talk-message-user"><span className="sr-only">You</span><p>{message.content}</p></article>
                  {message.status !== 'complete' && <MimoReply>
                    {chat.pendingRequestId === message.request_id ? <ThinkingIndicator /> : <>
                      <p>{chat.failed?.id === message.id && chat.error ? chat.error : 'No reply was saved for this message.'}</p>
                      {chat.failed?.id === message.id && <Button variant="secondary" size="small" disabled={busy} onClick={() => chat.send(message.content, message.request_id, message.checkInId)}>Retry</Button>}
                    </>}
                  </MimoReply>}
                </> : <MimoReply><p>{message.content}</p></MimoReply>}
              </div>;
            })}
            {!showWelcome && question && <div className="talk-turn">
              {chat.messages.at(-1) && dayLabel(chat.messages.at(-1)!.created_at) !== 'Today' && <span className="talk-date">Today</span>}
              <div className="talk-check-in">
                <MimoReply><p>{mimoCheckIns[question]}</p></MimoReply>
                <Button variant="ghost" size="icon" onClick={dismiss} aria-label="Dismiss check-in" title="Not now"><X size={18} /></Button>
              </div>
            </div>}
            {chat.error && !chat.failed && <div className="talk-retry" role="alert">
              <p>{chat.error}</p><Button variant="secondary" size="small" onClick={() => void chat.reload()}>Reload conversation</Button>
            </div>}
          </div>
          {awayFromLatest && <Button className="talk-latest" size="small" variant="secondary" onClick={scrollToLatest}><ArrowDown size={18} />Latest messages</Button>}
        </div>
        <form className="message-composer" onSubmit={submit}>
          <AutoResizeTextarea ref={input} label="Message Mimo" name="message" placeholder={dictating ? 'Your words will appear here…' : 'Message Mimo…'} maxLength={2000} maxHeight={140} readOnly={chat.loading || dictating}
            value={previewText ?? draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                submit();
              }
            }} />
          <DictationButton key={draftId} disabled={busy || draft.length >= 2000}
            onStart={() => textareaTarget(input.current!, setPreviewText, setDraft)} />
          {!dictating && <Button type="submit" size="icon" aria-label="Send message" disabled={cannotSend}><ArrowUp size={22} /></Button>}
        </form>
      </div>
    </main>
  </div>;
}
