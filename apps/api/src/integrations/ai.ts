import { generateMimoReply } from '../modules/reflection/generation';
import type { Bindings } from '../env';

// The checked-in Workers types predate this active text-generation variant.
declare global {
  interface AiModels {
    '@cf/meta/llama-3.1-8b-instruct-fast': BaseAiTextGeneration;
  }
}
export async function embed(text: string, env: Bindings): Promise<number[]> {
  const result = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [text] });
  if (!('data' in result) || !result.data?.[0]) throw new Error('Embedding unavailable');
  return result.data[0];
}
export async function answer(query: string, context: string, env: Bindings) {
  return generateMimoReply(query, JSON.parse(context), env);
}
