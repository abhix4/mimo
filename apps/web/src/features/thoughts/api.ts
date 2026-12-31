import { createThoughtSchema, type Thought } from '@wishper/contracts';
import api from '../../lib/api';
type CreatedThought = Thought & { isFirstEntry?: boolean };
export const createThought = (content: string, contentFormat: 'plain' | 'markdown' = 'plain', title?: string, emoji?: Thought['emoji'], creationId?: string) => api.post<CreatedThought[]>('/api/thoughts', createThoughtSchema.parse({ content, contentFormat, title, emoji, creationId }));
export function listThoughts(offset = 0, limit = 50, signal?: AbortSignal, before?: Pick<Thought, 'id' | 'createdAt'>) {
  const params = before ? { limit, beforeId: before.id, beforeDate: before.createdAt ?? 'undated' } : { offset, limit };
  return api.get<Thought[]>('/api/thoughts', { params, signal });
}
export const updateThought = (id: string, content: string, contentFormat: 'plain' | 'markdown' = 'plain', title?: string, emoji?: Thought['emoji']) => api.patch<Thought[]>(`/api/thoughts/${encodeURIComponent(id)}`, createThoughtSchema.parse({ content, contentFormat, title, emoji }));
export const removeThought = (id: string) => api.delete(`/api/thoughts/${encodeURIComponent(id)}`);
