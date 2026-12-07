import { Hono } from 'hono';
import { profileSchema } from '@wishper/contracts';
import type { AppEnv } from '../../env';
import { getProfile } from './service';
export const profileRoutes = new Hono<AppEnv>();
profileRoutes.get('/', async c => c.json({ profile: await getProfile(c.env, c.get('userId')) }));
profileRoutes.get('/counts', async c => {
  const userId = c.get('userId');
  const counts = await c.env.DB.prepare(`
    SELECT
      (SELECT COUNT(*) FROM conversations WHERE user_id = ?1) AS conversations,
      (SELECT COUNT(*) FROM thoughts WHERE created_by = ?1) AS journals
  `).bind(userId).first<{ conversations: number; journals: number }>();
  return c.json(counts ?? { conversations: 0, journals: 0 });
});
profileRoutes.put('/', async c => {
  const parsed = profileSchema.parse(await c.req.json());
  const profile = { ...parsed, genderDescription: parsed.gender === 'Self-describe' ? parsed.genderDescription : '', goals: [...new Set(parsed.goals)] };
  const now = Date.now();
  await c.env.DB.prepare(`INSERT INTO user_profiles (user_id, name, age, gender, gender_description, goals, visit_reason, expression_style, conversation_tone, setup_completed_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, age = excluded.age, gender = excluded.gender, gender_description = excluded.gender_description, goals = excluded.goals, visit_reason = excluded.visit_reason, expression_style = excluded.expression_style, conversation_tone = excluded.conversation_tone, updated_at = excluded.updated_at`)
    .bind(c.get('userId'), profile.name, profile.age, profile.gender, profile.genderDescription, JSON.stringify(profile.goals), profile.visitReason, profile.expressionStyle, profile.conversationTone, now, now).run();
  return c.json({ profile });
});
