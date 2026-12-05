import { Hono } from 'hono';
import { profileSchema, type UserProfile } from '@wishper/contracts';
import type { AppEnv } from '../../env';
interface ProfileRow { name: string; age: number | null; gender: UserProfile['gender']; gender_description: string; goals: string; visit_reason: UserProfile['visitReason']; expression_style: UserProfile['expressionStyle']; conversation_tone: UserProfile['conversationTone'] }
export const profileRoutes = new Hono<AppEnv>();
profileRoutes.get('/', async c => {
  const row = await c.env.DB.prepare('SELECT name, age, gender, gender_description, goals, visit_reason, expression_style, conversation_tone FROM user_profiles WHERE user_id = ?').bind(c.get('userId')).first<ProfileRow>();
  return c.json({ profile: row ? { name: row.name, age: row.age, gender: row.gender, genderDescription: row.gender_description, goals: JSON.parse(row.goals), visitReason: row.visit_reason, expressionStyle: row.expression_style, conversationTone: row.conversation_tone } : null });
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
