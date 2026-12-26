import { z } from 'zod';
export { mimoCheckIns, isCheckInId, type CheckInId } from './checkIns';
export const accessories = [
  { id: 'daisy', name: 'Meadow daisy', price: 5 },
  { id: 'bow', name: 'Berry bow', price: 10 },
  { id: 'crown', name: 'Sunshine crown', price: 15 },
] as const;
export type Accessory = typeof accessories[number]['id'];
export const meadowFriends = [
  { id: 'pip', name: 'Pip', species: 'duckling', price: 15 },
  { id: 'clover', name: 'Clover', species: 'kitten', price: 25 },
] as const;
export type FriendId = typeof meadowFriends[number]['id'];
export type ShopItemId = Accessory | FriendId;
export interface Rewards { carrots: number; owned: ShopItemId[] }
export const contentSchema = z.string().trim().min(1).max(10000);
export const journalEmojiOptions = [
  '📔', '📓', '🌱', '🌻', '🌙', '☀️', '💭', '💚', '✨', '🥕', '🐰', '🌊',
  '😊', '🥰', '😌', '🥹', '🤔', '😴', '😎', '😂', '🥳', '😔', '😤', '🫠',
  '🌸', '🌷', '🍀', '🍃', '🌿', '🌳', '🍄', '🌵', '🌈', '☁️', '🌧️', '❄️',
  '⭐', '🌅', '🌌', '🔥', '🦋', '🐻', '🐱', '🐶', '🐢', '🐝', '🦊', '🐣',
  '❤️', '💛', '💙', '💜', '🤍', '🫶', '🏡', '☕', '🍵', '🍰', '🍓', '🍋',
  '🎨', '🎵', '📚', '✍️', '📷', '🎮', '🧩', '🧶', '🧘', '🚶', '🚲', '🏃',
  '🎯', '💡', '🧠', '🗺️', '✈️', '🏔️', '🏖️', '🎈', '🎉', '🎁', '🕯️', '🔖',
] as const;
export const createThoughtSchema = z.object({ content: contentSchema, creationId: z.string().uuid().optional(), emoji: z.enum(journalEmojiOptions).optional(), title: z.string().trim().max(120).optional(), contentFormat: z.enum(['plain', 'markdown']).default('plain') });
export const conversationMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(3000),
});
export type ConversationMessage = z.infer<typeof conversationMessageSchema>;
export const chatSchema = z.object({
  query: z.string().trim().min(1).max(2000),
  conversationId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
  history: z.array(conversationMessageSchema).max(12).default([]),
}).refine(input => input.history.reduce((size, message) => size + message.content.length, 0) <= 24000, {
  message: 'Conversation history is too long.', path: ['history'],
});
export const thoughtSchema = z.object({ id: z.string(), title: z.string().default(''), emoji: z.enum(journalEmojiOptions).default('📔'), content: z.string(), createdBy: z.string(), createdAt: z.number(), updatedAt: z.number(), contentVersion: z.number(), contentFormat: z.enum(['plain', 'markdown']).default('plain') });
export type Thought = z.infer<typeof thoughtSchema>;
export type CreateThought = z.infer<typeof createThoughtSchema>;
export interface ReflectionResponse { refinedResponse: { response: string }; result: Thought[]; }
export { ZodError, z } from 'zod';

export const goalOptions = ['Build a journaling habit', 'Understand my feelings', 'Remember the good things', 'Organize my thoughts', 'Make time to reflect'] as const;
export const genderOptions = ['Woman', 'Man', 'Non-binary', 'Self-describe', 'Prefer not to say'] as const;
export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(80),
  age: z.number().int().min(1).max(120).nullable(),
  gender: z.enum(genderOptions).nullable(),
  genderDescription: z.string().trim().max(80).default(''),
  goals: z.array(z.enum(goalOptions)).max(goalOptions.length),
  visitReason: z.enum(['calm', 'feelings', 'memories']).nullable().default(null),
  expressionStyle: z.enum(['writing', 'conversation', 'visuals', 'both']).nullable().default(null),
  conversationTone: z.enum(['playful', 'gentle', 'thoughtful']).nullable().default(null),
}).refine(p => p.gender !== 'Self-describe' || p.genderDescription.length > 0, { message: 'Please describe your gender or choose another option.', path: ['genderDescription'] });
export type UserProfile = z.infer<typeof profileSchema>;
