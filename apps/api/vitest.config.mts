import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config';
import { readFileSync } from 'node:fs';
const migrations = ['0001_thoughts.sql', '0002_indexing.sql', '0003_profiles.sql', '0004_onboarding_preferences.sql', '0005_conversations.sql', '0006_journal_format.sql', '0007_journal_titles.sql', '0008_journal_emoji.sql', '0009_journal_rewards.sql'].map(name => ({ name, queries: readFileSync(new URL(`./migrations/${name}`, import.meta.url), 'utf8').split(';').map(s => s.trim()).filter(Boolean) }));
export default defineWorkersConfig({ test: { poolOptions: { workers: { miniflare: { compatibilityDate: '2025-06-18', d1Databases: ['DB'], bindings: { TEST_MIGRATIONS: migrations, WEB_ORIGIN: 'http://localhost:3000', SUPABASE_URL: 'https://example.supabase.co' } } } } } });
