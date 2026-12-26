import { useEffect, useRef, useState } from 'react';
import { mimoCheckIns, type CheckInId } from '@wishper/contracts';
import api from '../../lib/api';

export interface SavedConversation { id: string; title: string; created_at: number; updated_at: number }
export interface SavedMessage {
  id: string; sequence: number; request_id: string; role: 'user' | 'assistant';
  content: string; status: 'pending' | 'failed' | 'complete'; created_at: number;
  // Retained only for retrying a send that never reached the API.
  checkInId?: CheckInId;
}
interface Detail { conversation: SavedConversation; messages: SavedMessage[]; hasMore: boolean }

export function usePersistentConversation(conversationId?: string) {
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [activeChat, setActiveChat] = useState<SavedConversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const busy = useRef(false);
  const view = useRef<AbortSignal>();
  const creationId = useRef(crypto.randomUUID());
  const current = useRef<string | null>(null);

  async function list(offset = 0, signal = view.current) {
    const { data } = await api.get<{ conversations: SavedConversation[]; hasMore: boolean }>('/api/conversations', { params: { offset }, signal });
    if (!signal?.aborted) {
      setConversations(previous => offset ? [...previous, ...data.conversations] : data.conversations);
      setHasMoreConversations(data.hasMore);
    }
    return data.conversations;
  }
  async function restore(id: string, signal = view.current) {
    const { data } = await api.get<Detail>(`/api/conversations/${id}`, { signal });
    if (!signal?.aborted) {
      current.current = id;
      setActiveChat(data.conversation);
      setMessages(data.messages);
      setHasMore(data.hasMore);
    }
    return data;
  }
  async function initialize(signal = view.current) {
    setLoading(true);
    setError('');
    try {
      const rows = conversationId && conversations.length ? conversations : await list(0, signal);
      if (signal?.aborted) return;
      if (conversationId || rows[0]) await restore(conversationId || rows[0].id, signal);
      else {
        current.current = null;
        setActiveChat(null);
        setMessages([]);
        setHasMore(false);
      }
    } catch {
      if (signal?.aborted) return;
      current.current = null;
      setActiveChat(null);
      setMessages([]);
      setHasMore(false);
      setError('Couldn’t load your conversations. Please try again.');
    }
    finally { if (!signal?.aborted) setLoading(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    view.current = controller.signal;
    busy.current = false;
    setPending(false);
    setPendingRequestId(null);
    // Back can cancel a slow switch while the previous chat is still loaded.
    if (conversationId === current.current) setLoading(false);
    else void initialize(controller.signal);
    return () => controller.abort();
  }, [conversationId]);

  async function create(resetMessages = true) {
    const signal = view.current;
    const { data } = await api.post<SavedConversation>('/api/conversations', { id: creationId.current });
    creationId.current = crypto.randomUUID();
    if (!signal?.aborted) {
      current.current = data.id;
      setActiveChat(data);
      if (resetMessages) setMessages([]);
      setHasMore(false);
    }
    return data.id;
  }
  async function fresh() {
    if (busy.current) return;
    const signal = view.current;
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const id = await create();
      if (!signal?.aborted) await list(0, signal);
      if (!signal?.aborted) return id;
    } catch { if (!signal?.aborted) setError('Couldn’t start a conversation. Please try again.'); }
    finally { if (!signal?.aborted) { busy.current = false; setLoading(false); } }
  }
  async function visit(id: string) {
    if (busy.current) return;
    const signal = view.current;
    busy.current = true;
    setLoading(true);
    setError('');
    try { await restore(id); }
    catch { if (!signal?.aborted) setError('Couldn’t open this conversation.'); }
    finally { if (!signal?.aborted) { busy.current = false; setLoading(false); } }
  }
  function send(text: string, retryRequestId?: string, checkInId?: CheckInId) {
    const query = text.trim();
    if (busy.current || loading || !query || query.length > 2000) return false;
    const signal = view.current;
    busy.current = true;
    setPending(true);
    setError('');
    const requestId = retryRequestId ?? crypto.randomUUID();
    setPendingRequestId(requestId);
    const outgoing: SavedMessage = {
      id: requestId, sequence: Number.MAX_SAFE_INTEGER, request_id: requestId, role: 'user',
      content: query, status: 'pending', created_at: Date.now(), checkInId,
    };
    const opening: SavedMessage[] = checkInId ? [{
      ...outgoing, id: 'check-in:' + requestId, request_id: 'check-in:' + requestId,
      role: 'assistant', status: 'complete', content: mimoCheckIns[checkInId],
    }] : [];
    setMessages(previous => retryRequestId
      ? previous.map(message => message.request_id === requestId ? { ...message, status: 'pending' } : message)
      : [...previous, ...opening, outgoing]);
    void (async () => {
      let id = current.current;
      try {
        if (!id) id = await create(false);
        if (signal?.aborted) return;
        await api.post(`/api/conversations/${id}/messages`, { query, requestId, checkInId });
        if (!signal?.aborted) { await restore(id, signal); await list(0, signal); }
      } catch {
        if (!signal?.aborted) {
          setMessages(previous => previous.map(message => message.request_id === requestId ? { ...message, status: 'failed' } : message));
          setError('Couldn’t get a reply. Retry your saved message below.');
          // Refresh may recover a successful response whose network response was lost.
          if (id) {
            try {
              const recovered = await restore(id, signal);
              if (signal?.aborted) return;
              if (recovered.messages.some(message => message.request_id === requestId && message.role === 'assistant')) setError('');
              else if (!recovered.messages.some(message => message.request_id === requestId)) {
                setMessages(previous => [...previous, ...opening, { ...outgoing, status: 'failed' }]);
              }
            } catch { /* Keep the retryable local message. */ }
          }
        }
      } finally {
        if (!signal?.aborted) { busy.current = false; setPending(false); setPendingRequestId(null); }
      }
    })();
    return true;
  }
  async function remove(id: string) {
    if (busy.current) return;
    const signal = view.current;
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      await api.delete(`/api/conversations/${id}`);
      const rows = await list(0, signal);
      if (signal?.aborted) return;
      if (current.current === id) {
        current.current = null;
        setActiveChat(null);
        setMessages([]);
        setHasMore(false);
        if (rows[0]) await restore(rows[0].id);
      }
    } catch { if (!signal?.aborted) setError('Couldn’t delete this conversation. Please try again.'); }
    finally { if (!signal?.aborted) { busy.current = false; setLoading(false); } }
  }
  async function older() {
    if (!current.current || !messages.length || busy.current) return;
    const signal = view.current;
    busy.current = true;
    try {
      const { data } = await api.get<Detail>(`/api/conversations/${current.current}`, { params: { before: messages[0].sequence }, signal });
      if (signal?.aborted) return;
      setMessages(previous => [...data.messages, ...previous]);
      setHasMore(data.hasMore);
      return true;
    } catch { if (!signal?.aborted) setError('Couldn’t load older messages.'); }
    finally { if (!signal?.aborted) busy.current = false; }
  }
  const lastUser = [...messages].reverse().find(message => message.role === 'user');
  const failed = !pending && lastUser?.status !== 'complete' ? lastUser : undefined;
  async function moreConversations() {
    const signal = view.current;
    try { await list(conversations.length); }
    catch { if (!signal?.aborted) setError('Couldn’t load more conversations.'); }
  }
  return { conversations, messages, currentId: activeChat?.id ?? null, currentTitle: activeChat?.title,
    loading, pending, pendingRequestId, error, failed, hasMore, hasMoreConversations,
    send, fresh, visit, remove, older, reload: initialize, moreConversations };
}
