export interface MockReply { text: string; suggestions: string[]; expression?: 'happy' | 'curious' | 'concerned' | 'sleepy' }
export interface Moment { id: string; thought: string; reply: MockReply; createdAt: number }
export interface Conversation { id: string; title: string; moments: Moment[] }
export interface PendingThought { id: string; conversationId: string; text: string; createdAt: number }
export interface ConversationState {
  conversations: Conversation[];
  currentId: string | null;
  momentId: string | null;
  pending: PendingThought | null;
  revisiting: boolean;
}
export const initialConversation: ConversationState = { conversations: [], currentId: null, momentId: null, pending: null, revisiting: false };
export type ConversationAction =
  | { type: 'send'; id: string; conversationId: string; text: string; createdAt: number }
  | { type: 'reply'; id: string; reply: MockReply }
  | { type: 'visit'; conversationId: string; momentId: string }
  | { type: 'failed'; id: string }
  | { type: 'new' };
export function conversationReducer(state: ConversationState, action: ConversationAction): ConversationState {
  if (action.type === 'failed') return state.pending?.id === action.id ? { ...state, pending: null } : state;
  if (action.type === 'new') return { ...state, conversations: state.conversations.filter(c => c.moments.length), currentId: null, momentId: null, pending: null, revisiting: false };
  if (action.type === 'send') {
    const text = action.text.trim();
    if (state.pending || !text || text.length > 2000) return state;
    const conversationId = state.currentId ?? action.conversationId;
    const conversations = state.currentId ? state.conversations : [...state.conversations, { id: conversationId, title: text.length > 45 ? text.slice(0, 45).trim() + '…' : text, moments: [] }];
    return { ...state, conversations, currentId: conversationId, pending: { id: action.id, conversationId, text, createdAt: action.createdAt }, revisiting: false };
  }
  if (action.type === 'reply') {
    if (!state.pending || state.pending.id !== action.id) return state;
    const pending = state.pending;
    return { ...state, pending: null, momentId: pending.id, revisiting: false, conversations: state.conversations.map(c => c.id === pending.conversationId ? { ...c, moments: [...c.moments, { id: pending.id, thought: pending.text, reply: action.reply, createdAt: pending.createdAt }] } : c) };
  }
  const conversation = state.conversations.find(c => c.id === action.conversationId);
  if (!conversation?.moments.some(moment => moment.id === action.momentId)) return state;
  return { ...state, currentId: conversation.id, momentId: action.momentId, pending: null, revisiting: true, conversations: state.conversations.filter(c => c.moments.length) };
}
export function paginateResponse(text: string, limit = 190): string[] {
  const pages: string[] = [];
  for (const paragraph of text.trim().split(/\n\s*\n/)) {
    let page = '';
    for (const word of paragraph.split(/\s+/)) {
      if (page && page.length + word.length + 1 > limit) { pages.push(page); page = ''; }
      page = page ? `${page} ${word}` : word;
    }
    if (page) pages.push(page);
  }
  return pages.length ? pages : [''];
}
// Scripted examples only. No model, network request, or inference is involved.
export function mockReply(thought: string, turn = 0): MockReply {
  const text = thought.toLowerCase();
  if (/more|longer|slow breath|breathing/.test(text)) return {
    text: 'Let’s make a little room. You don’t have to tidy up every thought before you’re allowed to rest. Imagine setting down a full basket, just for a moment.\n\nIf you’d like, let your shoulders soften. Notice one thing you can see, one sound around you, and the feeling of your feet on the ground. There’s nothing to get right.\n\nMaybe the next little step is a glass of water, opening a window, or writing down the one thing that feels loudest. Small things are allowed to count.\n\nWe can stay with this feeling, or wander toward something lighter. What would feel kind to you right now?',
    suggestions: ['Just sit with me', 'Something small felt good'],
  };
  if (/tired|stress|overwhelm|busy|full|hard|worried/.test(text)) return {
    expression: 'concerned',
    text: 'That sounds like a lot to carry around in one little day. You don’t need to untangle everything at once.\n\nWould it feel better to name the loudest thought, or take a small pause together?',
    suggestions: ['A little more, please', 'Just sit with me'],
  };
  if (/good|happy|nice|sun|grateful|love|proud/.test(text)) return {
    expression: 'happy',
    text: 'Oh, a little bright spot! Those everyday good things deserve a tiny place of their own.\n\nWhat made that moment feel special to you? It doesn’t have to be a big thing.',
    suggestions: ['It was something simple', 'I want to linger here'],
  };
  if (/sit|quiet|pause|stay/.test(text)) return {
    text: 'Of course. We can just sit in our sunny little spot for a moment.\n\nYou don’t have to fill every quiet space with words. I’m right here, watching the clouds with you.',
    suggestions: ['Let’s take a slow breath', 'I have another thought'],
  };
  return turn % 2 === 0 ? {
    text: 'I’m glad you brought that little thought here. It doesn’t have to be perfectly explained to belong.\n\nWould you like to explore it a little, or just let it rest beside us?',
    suggestions: ['A little more, please', 'Just sit with me'],
  } : {
    text: 'We can take this one little piece at a time. Some thoughts get a little softer when we give them room.\n\nWhat’s the part you’d like to stay with for a moment?',
    suggestions: ['My mind feels full', 'Something small felt good'],
  };
}
