import { z } from 'zod';
export const contentSchema = z.string().trim().min(1).max(10000);
export const createThoughtSchema = z.object({ content: contentSchema });
export const chatSchema = z.object({ query: z.string().trim().min(1).max(2000) });
export const thoughtSchema = z.object({ id: z.string(), content: z.string(), createdBy: z.string(), createdAt: z.number(), updatedAt: z.number(), contentVersion: z.number() });
export type Thought = z.infer<typeof thoughtSchema>;
export type CreateThought = z.infer<typeof createThoughtSchema>;
export interface ReflectionResponse { refinedResponse: { response: string }; result: Thought[]; }
export { ZodError } from 'zod';

export const goalOptions = ['Build a journaling habit', 'Understand my feelings', 'Remember the good things', 'Organize my thoughts', 'Make time to reflect'] as const;
export const genderOptions = ['Woman', 'Man', 'Non-binary', 'Self-describe', 'Prefer not to say'] as const;
export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(80),
  age: z.number().int().min(1).max(120).nullable(),
  gender: z.enum(genderOptions).nullable(),
  genderDescription: z.string().trim().max(80).default(''),
  goals: z.array(z.enum(goalOptions)).max(goalOptions.length),
  visitReason: z.enum(['calm', 'feelings', 'memories']).nullable().default(null),
  expressionStyle: z.enum(['writing', 'conversation', 'both']).nullable().default(null),
  conversationTone: z.enum(['playful', 'gentle', 'thoughtful']).nullable().default(null),
}).refine(p => p.gender !== 'Self-describe' || p.genderDescription.length > 0, { message: 'Please describe your gender or choose another option.', path: ['genderDescription'] });
export type UserProfile = z.infer<typeof profileSchema>;
