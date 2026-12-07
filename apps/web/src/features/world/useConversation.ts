import { useEffect, useReducer, useState } from 'react';
import { conversationReducer, initialConversation, mockReply } from './conversation';
import { reflect } from '../reflection/api';
export function useConversation(live = false) {
  const [failure, setFailure] = useState<string | null>(null);
  const [state, dispatch] = useReducer(conversationReducer, initialConversation);
  const conversation = state.conversations.find(c => c.id === state.currentId);
  const moment = conversation?.moments.find(m => m.id === state.momentId);
  const pending = state.pending;
  useEffect(() => {
    if (!pending) return;
    let active = true;
    if (live) {
      const history = (conversation?.moments ?? []).slice(-4).flatMap(moment => [
        { role: 'user' as const, content: moment.thought.slice(0, 3000) },
        { role: 'assistant' as const, content: moment.reply.text.slice(0, 3000) },
      ]);
      reflect(pending.text, history).then(({ data }) => {
        const text = data.refinedResponse?.response?.trim();
        if (!text) throw new Error('Empty response');
        if (active) dispatch({ type: 'reply', id: pending.id, reply: { text, suggestions: [] } });
      }).catch(() => {
        if (!active) return;
        setFailure(pending.text);
        dispatch({ type: 'failed', id: pending.id });
      });
      return () => { active = false; };
    }
    const timer = window.setTimeout(() => {
      dispatch({ type: 'reply', id: pending.id, reply: mockReply(pending.text, conversation?.moments.length ?? 0) });
    }, 1100 + Math.min(pending.text.length * 3, 500));
    return () => { active = false; window.clearTimeout(timer); };
  }, [pending, conversation?.moments.length, live]);

  function send(text: string) {
    if (state.pending || !text.trim() || text.trim().length > 2000) return false;
    setFailure(null);
    dispatch({ type: 'send', id: crypto.randomUUID(), conversationId: state.currentId ?? crypto.randomUUID(), text, createdAt: Date.now() });
    return true;
  }
  return { state, moment, conversation, send, dispatch, failure };
}
