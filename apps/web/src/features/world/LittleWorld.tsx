import AssetIcon from '../../components/AssetIcon';
import DictationButton, { textareaTarget } from '../dictation/DictationButton';
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUp, BookOpen, ChevronLeft, ChevronRight, Plus, Heart, Sparkles } from 'lucide-react';
import { Button, Navigation, AutoResizeTextarea, useReducedMotionPreference } from '../../components/ui/mimo';
import { useConversation } from './useConversation';
import { paginateResponse } from './conversation';
import DialogueText from './DialogueText';
import { pickHomeGreeting } from './greetings';
import { mimoCheckIns, type CheckInId } from '@wishper/contracts';
import Memories from './Memories';
import { MimoMascot, type MimoHandle } from '../mascot/MimoMascot';
import { MeadowFriends } from '../friends/MeadowFriends';
import { useWardrobe } from '../shop/Wardrobe';
import { defaultDuration } from '../mascot/engine/mimo/machine';
import './world.css';
import './conversation.css';

interface LittleWorldProps {
  homeCheckIn?: CheckInId;
  onSendThought?: (text: string, checkInId?: CheckInId) => void;
  onWriteJournal?: (text: string) => void;
  liveConversation?: boolean;
  name?: string;
}
const lastGreetingKey = 'wishper.home.lastGreeting';
export default function LittleWorld({ name = 'friend', liveConversation = false, onSendThought, onWriteJournal, homeCheckIn }: LittleWorldProps) {
  const reducedMotion = useReducedMotionPreference();
  const firstName = name.trim().split(/\s+/)[0] || 'friend';
  const [greeting] = useState(() => {
    if (homeCheckIn) return mimoCheckIns[homeCheckIn];
    let previous: string | null = null;
    try { previous = window.sessionStorage.getItem(lastGreetingKey); } catch { /* Storage may be unavailable. */ }
    return pickHomeGreeting(previous);
  });
  useEffect(() => {
    try { window.sessionStorage.setItem(lastGreetingKey, greeting); } catch { /* Greetings also work without storage. */ }
  }, [greeting]);
  const isHome = Boolean(onSendThought);
  const wardrobe = useWardrobe();
  const visiting = isHome && wardrobe?.visiting.length ? wardrobe.visiting : null;
  const preview = !isHome && !liveConversation;
  const [greetingExpired, setGreetingExpired] = useState(false);
  const answering = useRef(false);
  useEffect(() => {
    if (!isHome) return;
    const timer = window.setTimeout(() => setGreetingExpired(true), 5000);
    return () => window.clearTimeout(timer);
  }, [isHome]);
  const [reaction, setReaction] = useState(0);
  const mascot = useRef<MimoHandle>(null);
  useEffect(() => { mascot.current?.fire('greet'); }, []);
  const [thought, setThought] = useState('');
  const [previewText, setPreviewText] = useState<string | null>(null);
  const dictating = previewText !== null;
  const [writing, setWriting] = useState(false);
  const conversation = useConversation(liveConversation);
  const [memoriesOpen, setMemoriesOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [finishedPassage, setFinishedPassage] = useState<string>();
  const [settledReply, setSettledReply] = useState<string>();
  const composer = useRef<HTMLTextAreaElement>(null);
  const moment = conversation.moment;
  const thinking = !!conversation.state.pending;
  const pages = paginateResponse(moment?.reply.text ?? greeting);
  const page = Math.min(pageIndex, pages.length - 1);
  const hasConversation = !!(moment || thinking);
  const suggestions = moment?.reply.suggestions ?? ['My mind feels full', 'A little win today'];
  useEffect(() => { setPageIndex(0); }, [moment?.id]);
  // An unfinished draft can stay in the composer while Mimo rests.
  useEffect(() => {
    if (!thought.trim()) return;
    const timer = window.setTimeout(() => setWriting(false), 6000);
    return () => window.clearTimeout(timer);
  }, [thought]);
  const listening = dictating || (writing && !!thought.trim());
  // Start speaking as soon as the reply arrives, including the bubble fade.
  // Waiting for the text to mount would briefly play the reply emotion twice.
  const passage = `${moment?.id ?? 'greeting'}-${page}`;
  const typing = !!moment && !thinking && !reducedMotion && !conversation.state.revisiting && finishedPassage !== passage;
  const replyExpression = moment && moment.id !== settledReply && !conversation.state.revisiting
    ? moment.reply.expression : undefined;
  useEffect(() => {
    if (!moment || !replyExpression || thinking || typing) return;
    const timer = window.setTimeout(() => setSettledReply(moment.id), defaultDuration(replyExpression));
    return () => window.clearTimeout(timer);
  }, [moment, replyExpression, thinking, typing]);
  function greetMimo() { mascot.current?.tap(); setReaction(value => value + 1); }
  function sendThought(text: string) {
    if (dictating) return;
    if (onSendThought) {
      const responding = text.trim() ? answering.current : !greetingExpired;
      onSendThought(text.trim(), responding ? homeCheckIn : undefined);
      return;
    }
    if (conversation.send(text)) { setThought(''); setPageIndex(0); composer.current?.focus({ preventScroll: true }); }
  }
  function editThought(text: string) {
    if (!thought.trim()) answering.current = !greetingExpired;
    setThought(text);
    setWriting(true);
  }
  function startDraft(text: string) {
    answering.current = false;
    setThought(text);
    setWriting(true);
    composer.current?.focus();
  }
  function shareThought(event: FormEvent) { event.preventDefault(); sendThought(thought); }
  function startNewConversation() {
    conversation.dispatch({ type: 'new' });
    setThought(''); setPageIndex(0);
    composer.current?.focus({ preventScroll: true });
  }
  return <div className={`mimo-ui mimo-world ${hasConversation ? 'is-conversing' : ''}`} data-conversation-state={thinking ? 'thinking' : typing ? 'speaking' : 'ready'}>
    <svg className="world-cloud" viewBox="0 0 200 90" fill="currentColor" aria-hidden="true">
      <path d="M35 78C-5 78-5 28 32 27C40-5 86-5 99 21C120-5 162 6 165 35C207 35 211 78 173 78Z" />
    </svg>
    {preview && <header className="world-header preview-header">
      <Navigation brandHref="/"><Link className="world-back" to="/"><ArrowLeft size={18} />Back to home</Link></Navigation>
    </header>}
    <main className="world-main mimo-page-container" aria-labelledby="world-greeting">
      <h1 id="world-greeting" className="sr-only">{preview ? 'Meet Mimo' : 'Welcome back, ' + firstName}</h1>
      <section className="world-clearing" aria-label="Spend a moment with Mimo">
        <div
          className={`world-dialogue world-conversation-dialogue ${hasConversation ? '' : 'world-dialogue--greeting'}`}
          aria-label="Mimo’s dialogue"
          aria-hidden={greetingExpired && !hasConversation}
        >
          {!isHome && <div className="world-dialogue-top">
            <strong><AssetIcon name="leaf" size={18} />Mimo</strong>
            {conversation.state.revisiting && <span className="world-revisiting-label">A little memory</span>}
          </div>}
          <AnimatePresence mode="wait" initial={false}>
            {thinking ? <motion.div key="thinking" className="world-thinking" role="status" initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><span className="world-thinking-dots" aria-hidden="true"><i /><i /><i /></span><p>Mimo is thinking…</p></motion.div> : <motion.div key={passage} initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.15 }}>
              <DialogueText text={pages[page]} animate={typing} onComplete={() => setFinishedPassage(passage)} />
            </motion.div>}
          </AnimatePresence>
          {!thinking && pages.length > 1 && <div className="world-passage-controls"><Button variant="ghost" size="icon" aria-label="Previous passage" disabled={page === 0} onClick={() => setPageIndex(value => Math.max(0, value - 1))}><ChevronLeft size={17} /></Button><span aria-label={`Passage ${page + 1} of ${pages.length}`}>{page + 1} / {pages.length}</span><Button variant="ghost" size="small" aria-label="Next passage" disabled={page === pages.length - 1} onClick={() => setPageIndex(value => value + 1)}>Next <ChevronRight size={16} /></Button></div>}
          {conversation.moment && !thinking && <p className="world-thought-echo" title={conversation.moment.thought}>You said “{conversation.moment.thought}”</p>}
        </div>
        <div className="world-mascot-place">
          <button type="button" className="world-mascot-button" aria-label="Say hello to Mimo" title="Say hello to Mimo" onClick={greetMimo}>
            <MimoMascot
              ref={mascot}
              expression={replyExpression}
              inputs={{ typing: listening, pending: thinking, speaking: typing }}
              reducedMotion={reducedMotion}
            />
            {!hasConversation && !dictating && <span className="world-mascot-hint"><Heart size={15} aria-hidden="true" />{visiting ? 'Tap anyone to say hello' : 'Tap Mimo to say hello'}</span>}
          </button>
          {visiting && <MeadowFriends visiting={visiting} listening={listening} mimoReaction={reaction} onHello={() => mascot.current?.celebrate()} />}
          {reaction > 0 && <div className="world-heart-burst" aria-hidden="true" key={`hearts-${reaction}`}><Heart size={20} /><Sparkles size={22} /><Heart size={15} /></div>}
        </div>
      </section>
      <div className="world-thought-area">
        {!dictating && <div className="world-quick-replies" role="group" aria-label="Suggested thoughts">
          {!thinking && !typing && !thought.trim() && page === pages.length - 1 && suggestions.map((suggestion, i) => (
            <Button key={suggestion} variant="secondary" size="small" onClick={() => startDraft(suggestion)}>
              <AssetIcon name={i ? 'flower' : 'leaf'} size={23} />{suggestion}
            </Button>
          ))}
        </div>}
        <form className="world-writing" onSubmit={shareThought}>
          <div className="message-composer">
            {!dictating && <AssetIcon name={onWriteJournal ? 'writing' : 'talk'} size={27} />}
            <AutoResizeTextarea
              ref={composer}
              className="world-thought-field"
              label={onWriteJournal ? 'A thought for your journal or Mimo' : 'A thought to share with Mimo'}
              placeholder={dictating ? 'Your words will appear here…' : thinking ? 'You can keep writing while Mimo thinks…' : 'What’s on your mind?'}
              name="world-thought" maxHeight={112} maxLength={2000} autoComplete="off"
              value={previewText ?? thought} readOnly={dictating} aria-describedby="world-composer-help"
              onChange={event => editThought(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                // A home thought might be for the journal. Enter alone adds a line there.
                if (onWriteJournal && !event.metaKey && !event.ctrlKey) return;
                event.preventDefault();
                if (!thinking && thought.trim()) sendThought(thought);
              }}
            />
            {onWriteJournal && <DictationButton disabled={thought.length >= 2000}
              onStart={() => textareaTarget(composer.current!, setPreviewText, editThought)} />}
            {!onWriteJournal && <Button type="submit" size="icon" aria-label="Share a thought with Mimo" disabled={!thought.trim() || thinking}><ArrowUp size={21} /></Button>}
          </div>
          {onWriteJournal && !dictating && <div className="world-destinations">
            <Button onClick={() => onWriteJournal(thought)}>
              <AssetIcon name="journal" size={24} />Write in journal
            </Button>
            <Button variant="secondary" type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" title={thought.trim() ? 'Send to Mimo (Ctrl or ⌘ + Enter)' : undefined}>
              <AssetIcon name="talk" size={24} />{thought.trim() ? 'Send to Mimo' : 'Talk to Mimo'}
            </Button>
          </div>}
        </form>
        <div className={onWriteJournal ? 'sr-only' : 'world-conversation-tools'}>
          <span id="world-composer-help">{onSendThought ? 'Write in journal opens an unsaved entry. Control or Command plus Enter sends to Mimo. Chats are saved in Conversations.' :
            liveConversation ? 'Replies draw on your saved journal entries.' : 'Preview with sample replies. Nothing is saved.'}</span>
          {preview && conversation.state.conversations.some(c => c.moments.length > 0) && <div>
            <Button variant="ghost" size="small" onClick={() => setMemoriesOpen(true)} disabled={thinking}><BookOpen size={16} />Past chats</Button>
            <Button variant="ghost" size="small" onClick={startNewConversation} disabled={thinking || !conversation.state.currentId}><Plus size={16} />New chat</Button>
          </div>}
        </div>
        {conversation.failure && <div role="alert" className="world-conversation-error"><p>Mimo couldn’t get a response. Your thought is ready to retry.</p><Button variant="secondary" size="small" onClick={() => sendThought(conversation.failure!)}>Try again</Button></div>}
      </div>
    </main>

    <Memories open={memoriesOpen} onOpenChange={setMemoriesOpen} conversations={conversation.state.conversations} onVisit={(conversationId, momentId) => { conversation.dispatch({ type: 'visit', conversationId, momentId }); setPageIndex(0); setThought(''); }} />
  </div>;
}
