import { chatSchema, type ReflectionResponse } from '@wishper/contracts';
import api from '../../lib/api';
export const reflect = (query: string) => api.post<ReflectionResponse>('/api/chat', chatSchema.parse({ query }));
