import { createThoughtSchema, type Thought } from '@wishper/contracts';
import api from '../../lib/api';
export const createThought = (content: string, contentFormat: 'plain' | 'markdown' = 'plain', title?: string, emoji?: Thought['emoji'], creationId?: string) => api.post<Thought[]>('/api/thoughts', createThoughtSchema.parse({ content, contentFormat, title, emoji, creationId }));
export const listThoughts = (offset = 0, limit = 50, signal?: AbortSignal) => api.get<Thought[]>('/api/thoughts', { params: { offset, limit }, signal });
export const updateThought = (id: string, content: string, contentFormat: 'plain' | 'markdown' = 'plain', title?: string, emoji?: Thought['emoji']) => api.patch<Thought[]>(`/api/thoughts/${encodeURIComponent(id)}`, createThoughtSchema.parse({ content, contentFormat, title, emoji }));
export const removeThought = (id: string) => api.delete(`/api/thoughts/${encodeURIComponent(id)}`);
