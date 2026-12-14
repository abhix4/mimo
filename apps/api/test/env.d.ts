declare module 'cloudflare:test' {
  interface ProvidedEnv {
    SUPABASE_URL: string;
    WEB_ORIGIN: string;
    API_RATE_LIMITER: RateLimit;
    CHAT_RATE_LIMITER: RateLimit;
    DB: D1Database;
    TEST_MIGRATIONS: import('cloudflare:test').D1Migration[];
  }
}
