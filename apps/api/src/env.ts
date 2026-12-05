export interface Bindings {
  DB: D1Database;
  INDEXING_QUEUE: Queue<{ thoughtId: string }>;
  AI: Ai;
  VECTORIZE: VectorizeIndex;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY?: string;
  WEB_ORIGIN: string;
}
export type AppEnv = { Bindings: Bindings; Variables: { userId: string } };
