import { useEffect, useRef, useState } from 'react';
import api from '../../lib/api';

export interface SavedConversation { id: string; title: string; created_at: number; updated_at: number }
export interface SavedMessage {
  id: string; sequence: number; request_id: string; role: 'user' | 'assistant';
  content: string; status: 'pending' | 'failed' | 'complete'; created_at: number;
}
interface Detail { conversation: SavedConversation; messages: SavedMessage[]; hasMore: boolean }

export function usePersistentConversation(conversationId?: string) {
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const creationId = useRef(crypto.randomUUID());
  const current = useRef<string | null>(null);

  async function list(offset = 0) {
    const { data } = await api.get<{ conversations: SavedConversation[]; hasMore: boolean }>('/api/conversations', { params: { offset } });
    if (mounted.current) {
      setConversations(previous => offset ? [...previous, ...data.conversations] : data.conversations);
      setHasMoreConversations(data.hasMore);
    }
    return data.conversations;
  }
  async function restore(id: string) {
    const { data } = await api.get<Detail>(`/api/conversations/${id}`);
    if (mounted.current) {
      current.current = id;
      setCurrentId(id);
      setMessages(data.messages);
      setHasMore(data.hasMore);
    }
    return data;
  }
  async function initialize() {
    setLoading(true);
    setError('');
    try {
      const rows = await list();
      if (conversationId || rows[0]) await restore(conversationId || rows[0].id);
      else {
        current.current = null;
        setCurrentId(null);
        setMessages([]);
        setHasMore(false);
      }
    } catch { if (mounted.current) setError('Couldn’t load your conversations. Please try again.'); }
    finally { if (mounted.current) setLoading(false); }
  }
  useEffect(() => {
    mounted.current = true;
    void initialize();
    return () => { mounted.current = false; };
  }, [conversationId]);

  async function create(resetMessages = true) {
    const { data } = await api.post<SavedConversation>('/api/conversations', { id: creationId.current });
    creationId.current = crypto.randomUUID();
    current.current = data.id;
    if (mounted.current) {
      setCurrentId(data.id);
      if (resetMessages) setMessages([]);
      setHasMore(false);
    }
    return data.id;
  }
  async function fresh() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    try { await create(); await list(); }
    catch { setError('Couldn’t start a conversation. Please try again.'); }
    finally { busy.current = false; if (mounted.current) setLoading(false); }
  }
  async function visit(id: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    try { await restore(id); }
    catch { setError('Couldn’t open this conversation.'); }
    finally { busy.current = false; if (mounted.current) setLoading(false); }
  }
  function send(text: string, retryRequestId?: string) {
    const query = text.trim();
    if (busy.current || loading || !query || query.length > 2000) return false;
    busy.current = true;
    setPending(true);
    setError('');
    const requestId = retryRequestId ?? crypto.randomUUID();
    setPendingRequestId(requestId);
    setMessages(previous => retryRequestId
      ? previous.map(message => message.request_id === requestId ? { ...message, status: 'pending' } : message)
      : [...previous, { id: requestId, sequence: Number.MAX_SAFE_INTEGER, request_id: requestId, role: 'user', content: query, status: 'pending', created_at: Date.now() }]);
    void (async () => {
      let id = current.current;
      try {
        if (!id) id = await create(false);
        if (!mounted.current) return;
        await api.post(`/api/conversations/${id}/messages`, { query, requestId });
        if (mounted.current) { await restore(id); await list(); }
      } catch {
        if (mounted.current) {
          setMessages(previous => previous.map(message => message.request_id === requestId ? { ...message, status: 'failed' } : message));
          setError('Couldn’t get a reply. Retry your saved message below.');
          // Refresh may recover a successful response whose network response was lost.
          if (id) {
            try {
              const recovered = await restore(id);
              if (recovered.messages.some(message => message.request_id === requestId && message.role === 'assistant')) setError('');
              else if (!recovered.messages.some(message => message.request_id === requestId)) {
                setMessages(previous => [...previous, { id: requestId, sequence: Number.MAX_SAFE_INTEGER, request_id: requestId, role: 'user', content: query, status: 'failed', created_at: Date.now() }]);
              }
            } catch { /* Keep the retryable local message. */ }
          }
        }
      } finally {
        busy.current = false;
        if (mounted.current) { setPending(false); setPendingRequestId(null); }
      }
    })();
    return true;
  }
  async function remove(id: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      await api.delete(`/api/conversations/${id}`);
      const rows = await list();
      if (current.current === id) {
        current.current = null;
        setCurrentId(null);
        setMessages([]);
        setHasMore(false);
        if (rows[0]) await restore(rows[0].id);
      }
    } catch { setError('Couldn’t delete this conversation. Please try again.'); }
    finally { busy.current = false; if (mounted.current) setLoading(false); }
  }
  async function older() {
    if (!current.current || !messages.length || busy.current) return;
    busy.current = true;
    try {
      const { data } = await api.get<Detail>(`/api/conversations/${current.current}`, { params: { before: messages[0].sequence } });
      setMessages(previous => [...data.messages, ...previous]);
      setHasMore(data.hasMore);
    } catch { setError('Couldn’t load older messages.'); }
    finally { busy.current = false; }
  }
  const lastUser = [...messages].reverse().find(message => message.role === 'user');
  const failed = !pending && lastUser?.status !== 'complete' ? lastUser : undefined;
  async function moreConversations() {
    try { await list(conversations.length); }
    catch { setError('Couldn’t load more conversations.'); }
  }
  return { conversations, messages, currentId, loading, pending, pendingRequestId, error, failed, hasMore, hasMoreConversations,
    send, fresh, visit, remove, older, reload: initialize, moreConversations };
}
