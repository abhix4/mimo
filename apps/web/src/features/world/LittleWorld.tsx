import AssetIcon from '../../components/AssetIcon';
import WorldNavigation from '../../components/WorldNavigation';
import meadow from '../../assets/landscape.webp';
import meadowPortrait from '../../assets/landscape-portrait.webp';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUp, BookHeart, BookOpen, ChevronLeft, ChevronRight, Plus, Carrot, ChevronDown, Flower2, Heart, Leaf, LogOut, Sparkles, Sprout, Sun, UserRound } from 'lucide-react';
import { Button, Dialog, Navigation, AutoResizeTextarea, Tooltip, useReducedMotionPreference } from '../../components/ui/mimo';
import { useConversation } from './useConversation';
import { paginateResponse } from './conversation';
import DialogueText from './DialogueText';
import { pickHomeGreeting } from './greetings';
import Memories from './Memories';
import { MimoMascot, type MimoHandle } from '../mascot/MimoMascot';
import type { Expression } from '../mascot/engine/controller';
import './world.css';
import './conversation.css';

type Panel = 'calendar' | 'insights' | 'daily' | null;
interface LittleWorldProps { onSendThought?: (text: string) => void; liveConversation?: boolean; name?: string; onSignOut?: () => Promise<void>; showDailyActivity?: boolean }
const lastGreetingKey = 'wishper.home.lastGreeting';
const panels = {
  calendar: { icon: <AssetIcon name="calendar" size={36} />, title: 'A home for your days.', description: 'Your calendar is still growing. Soon, this will be a little place to revisit the moments you’ve tucked away.', label: 'Coming soon' },
  insights: { icon: <Sprout size={30} />, title: 'Little patterns, gentle discoveries.', description: 'This corner is still taking root. It will be a quiet place to get to know your thoughts, without scores or expectations.', label: 'Coming soon' },
  daily: { icon: <Sun size={30} />, title: 'Notice one good little thing.', description: 'The warmth of your drink. A patch of sunlight. A song you love. Take a moment to notice something small around you.', label: 'Today’s little pause' },
};
function Cloud({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 200 90" fill="currentColor"><path d="M35 78C-5 78-5 28 32 27C40-5 86-5 99 21C120-5 162 6 165 35C207 35 211 78 173 78Z" /></svg>;
}
export default function LittleWorld({ name = 'friend', onSignOut, showDailyActivity = true, liveConversation = false, onSendThought }: LittleWorldProps) {
  const reducedMotion = useReducedMotionPreference();
  const firstName = name.trim().split(/\s+/)[0] || 'friend';
  const [greeting] = useState(() => {
    let previous: string | null = null;
    try { previous = window.sessionStorage.getItem(lastGreetingKey); } catch { /* Storage may be unavailable. */ }
    return pickHomeGreeting(previous);
  });
  useEffect(() => {
    try { window.sessionStorage.setItem(lastGreetingKey, greeting); } catch { /* Greetings also work without storage. */ }
  }, [greeting]);
  const [panel, setPanel] = useState<Panel>(null);
  const [reaction, setReaction] = useState(0);
  const [greetingVisible, setGreetingVisible] = useState(true);
  const [welcoming, setWelcoming] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setGreetingVisible(false), 5000);
    const waveTimer = window.setTimeout(() => setWelcoming(false), 2400);
    return () => { window.clearTimeout(timer); window.clearTimeout(waveTimer); };
  }, []);
  const [thought, setThought] = useState('');
  const conversation = useConversation(liveConversation);
  const [memoriesOpen, setMemoriesOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [typing, setTyping] = useState(false);
  const composer = useRef<HTMLTextAreaElement>(null);
  const mascot = useRef<MimoHandle>(null);
  const thinking = !!conversation.state.pending;
  const pages = paginateResponse(conversation.moment?.reply.text ?? greeting);
  const page = Math.min(pageIndex, pages.length - 1);
  const mascotExpression: Expression = thinking ? 'thinking' : thought.trim() ? 'listening' : typing ? 'talking' : conversation.moment?.reply.expression ?? (welcoming && !conversation.moment ? 'wave' : 'idle');
  const hasConversation = !!(conversation.moment || thinking);
  const suggestions = conversation.moment?.reply.suggestions ?? ['My mind feels full', 'Something small felt good'];
  useEffect(() => { setPageIndex(0); }, [conversation.moment?.id]);
  function greetMimo() { mascot.current?.tap(); setReaction(value => value + 1); }
  function sendThought(text: string) {
    if (onSendThought && text.trim()) { onSendThought(text.trim()); return; }
    if (conversation.send(text)) { setThought(''); setPageIndex(0); setTyping(false); composer.current?.focus({ preventScroll: true }); }
  }
  function shareThought(event: FormEvent) { event.preventDefault(); sendThought(thought); }
  function startNewConversation() {
    conversation.dispatch({ type: 'new' });
    setThought(''); setPageIndex(0); setTyping(false);
    composer.current?.focus({ preventScroll: true });
  }
  return <div className={`mimo-ui mimo-world ${hasConversation ? 'is-conversing' : ''}`} data-conversation-state={thinking ? 'thinking' : typing ? 'speaking' : 'ready'} style={{ '--world-background': `url(${meadow})`, '--world-background-mobile': `url(${meadowPortrait})` } as React.CSSProperties}>
    <div className="world-environment" aria-hidden="true"><div className="world-meadow" /><div className="world-daylight" /><Cloud className="world-cloud world-cloud--two" /></div>
    <WorldNavigation name={name} onSignOut={onSignOut} />
    <main className="world-main mimo-page-container" aria-labelledby="world-greeting">
      <div className="world-greeting sr-only"><p className="world-eyebrow"><Leaf size={14} aria-hidden="true" />Mimo’s little world</p><h1 id="world-greeting">Good to see you, {firstName}.</h1><p>A little sunshine. A little space. Just for you.</p></div>
      <section className="world-clearing" aria-label="Spend a moment with Mimo">
        <AnimatePresence>
        {(greetingVisible || hasConversation) && <motion.div
          className={`world-dialogue world-conversation-dialogue ${hasConversation ? '' : 'world-dialogue--greeting'}`}
          aria-label="Mimo’s dialogue"
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.4 }}
        >
          <div className="world-dialogue-top"><span className="world-dialogue-name"><span aria-hidden="true" />Mimo</span>{conversation.state.revisiting && <span className="world-revisiting-label">A little memory</span>}</div>
          <AnimatePresence mode="wait" initial={false}>
            {thinking ? <motion.div key="thinking" className="world-thinking" role="status" initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><span className="world-thinking-dots" aria-hidden="true"><i /><i /><i /></span><p>Mimo is finding a little thought…</p></motion.div> : <motion.div key={`${conversation.moment?.id ?? 'greeting'}-${page}`} initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.15 }}>
              <DialogueText text={pages[page]} animate={!!conversation.moment && !reducedMotion && !conversation.state.revisiting} onTypingChange={setTyping} />
            </motion.div>}
          </AnimatePresence>
          {!thinking && pages.length > 1 && <div className="world-passage-controls"><Button variant="ghost" size="icon" aria-label="Previous passage" disabled={page === 0} onClick={() => setPageIndex(value => Math.max(0, value - 1))}><ChevronLeft size={17} /></Button><span aria-label={`Passage ${page + 1} of ${pages.length}`}>{page + 1} / {pages.length}</span><Button variant="ghost" size="small" aria-label="Next passage" disabled={page === pages.length - 1} onClick={() => setPageIndex(value => value + 1)}>Next <ChevronRight size={16} /></Button></div>}
          {conversation.moment && !thinking && <p className="world-thought-echo" title={conversation.moment.thought}>A little thought: {conversation.moment.thought}</p>}
          <span className="world-dialogue-flower" aria-hidden="true"><Flower2 size={18} /></span>
        </motion.div>}
        </AnimatePresence>
        <div className="world-mascot-place"><div className="world-mascot-idle"><button type="button" className="world-mascot-button" aria-label="Say hello to Mimo" onClick={greetMimo}><MimoMascot ref={mascot} expression={mascotExpression} reducedMotion={reducedMotion} /></button></div>{thinking && <span className="world-mascot-thinking" aria-hidden="true"><i /><i /><i /></span>}{reaction > 0 && <div className="world-heart-burst" aria-hidden="true" key={`hearts-${reaction}`}><Heart size={20} /><Sparkles size={22} /><Heart size={15} /></div>}<span className="world-mascot-hint"><Heart size={12} aria-hidden="true" />Tap Mimo to say hello</span></div>
      </section>
      <div className="world-thought-area">
        <div className="world-quick-replies" aria-label="Suggested replies">{!thinking && !typing && !thought.trim() && page === pages.length - 1 && suggestions.map(suggestion => <Button key={suggestion} variant="secondary" size="small" onClick={() => sendThought(suggestion)}>{suggestion}</Button>)}</div>
        <form className="world-composer" onSubmit={shareThought}>
          <AutoResizeTextarea ref={composer} className="world-thought-field" label="A thought to share with Mimo" placeholder={thinking ? 'You can keep writing while Mimo thinks…' : 'What’s on your mind?'} name="world-thought" maxHeight={112} maxLength={2000} autoComplete="off" value={thought} aria-describedby="world-composer-help" onChange={event => setThought(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); if (!thinking) sendThought(thought); } }} />
          <Button className="world-send" type="submit" size="icon" aria-label="Share a thought with Mimo" disabled={!thought.trim() || thinking}><ArrowUp size={21} /></Button>
        </form>
        <div className="world-conversation-tools"><Button variant="ghost" size="small" disabled aria-disabled="true"><AssetIcon name="journal" size={16} />Little moments <span className="world-nav-soon">Soon</span></Button><Button variant="ghost" size="small" onClick={startNewConversation} disabled={thinking || !conversation.state.currentId}><Plus size={16} />Fresh thought</Button><span id="world-composer-help">Enter to share · Shift + Enter for a new line</span></div>
        {conversation.failure && <div role="alert" className="world-conversation-error"><p>Mimo couldn’t get a response. Your thought is ready to retry.</p><Button variant="secondary" size="small" onClick={() => sendThought(conversation.failure!)}>Try again</Button></div>}
        <p className="world-thought-note">{onSendThought ? 'Chats are saved to your account. Manage them in Talk.' : liveConversation ? 'Replies draw on your saved journal entries.' : 'A make-believe conversation, just for this visit. Nothing is sent or saved.'}</p>
      </div>
    </main>

    <Memories open={memoriesOpen} onOpenChange={setMemoriesOpen} conversations={conversation.state.conversations} onVisit={(conversationId, momentId) => { conversation.dispatch({ type: 'visit', conversationId, momentId }); setPageIndex(0); setThought(''); setTyping(false); }} />
    <Dialog open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }} title={panel ? panels[panel].title : ''} description={panel ? panels[panel].description : ''}>{panel && <><div className={`world-panel-icon world-panel-icon--${panel}`} aria-hidden="true">{panels[panel].icon}</div><p className="world-panel-label">{panels[panel].label}</p>{panel === 'daily' && <Button onClick={() => { setPanel(null); mascot.current?.celebrate(); }}>I noticed something <Sparkles size={17} /></Button>}<Button variant={panel === 'daily' ? 'ghost' : 'primary'} onClick={() => setPanel(null)}>Back to Mimo <Heart size={17} /></Button></>}</Dialog>
  </div>;
}
