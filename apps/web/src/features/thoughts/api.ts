import { createThoughtSchema, type Thought } from '@wishper/contracts';
import api from '../../lib/api';
export const createThought = (content: string) => api.post<Thought[]>('/api/thoughts', createThoughtSchema.parse({ content }));
export const listThoughts = (offset = 0, limit = 50) => api.get<Thought[]>('/api/thoughts', { params: { offset, limit } });
export const updateThought = (id: string, content: string) => api.patch<Thought[]>(`/api/thoughts/${encodeURIComponent(id)}`, createThoughtSchema.parse({ content }));
export const removeThought = (id: string) => api.delete(`/api/thoughts/${encodeURIComponent(id)}`);
