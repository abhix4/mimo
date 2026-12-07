import { chatSchema, type ConversationMessage, type ReflectionResponse } from '@wishper/contracts';
import api from '../../lib/api';
export const reflect = (query: string, history: ConversationMessage[] = []) =>
  api.post<ReflectionResponse>('/api/chat', chatSchema.parse({ query, history }));
