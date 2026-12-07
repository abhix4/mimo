import type { UserProfile } from '@wishper/contracts';
import type { Bindings } from '../../env';

interface ProfileRow {
  name: string; age: number | null; gender: UserProfile['gender']; gender_description: string;
  goals: string; visit_reason: UserProfile['visitReason']; expression_style: UserProfile['expressionStyle'];
  conversation_tone: UserProfile['conversationTone'];
}
export async function getProfile(env: Bindings, userId: string): Promise<UserProfile | null> {
  const row = await env.DB.prepare('SELECT name, age, gender, gender_description, goals, visit_reason, expression_style, conversation_tone FROM user_profiles WHERE user_id = ?').bind(userId).first<ProfileRow>();
  return row ? {
    name: row.name, age: row.age, gender: row.gender, genderDescription: row.gender_description,
    goals: JSON.parse(row.goals), visitReason: row.visit_reason, expressionStyle: row.expression_style,
    conversationTone: row.conversation_tone,
  } : null;
}
