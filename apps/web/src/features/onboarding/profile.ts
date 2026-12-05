import { profileSchema, type UserProfile } from '@wishper/contracts';
import type { Answers } from './state';
const goalsByReason: Record<string, UserProfile['goals'][number]> = {
  calm: 'Make time to reflect', feelings: 'Understand my feelings', memories: 'Remember the good things',
};
export function answersToProfile(answers: Answers, fallbackName = 'Friend'): UserProfile {
  return profileSchema.parse({
    name: answers.name.trim() || fallbackName.trim().slice(0, 80) || 'Friend',
    age: answers.age === '' ? null : Number(answers.age),
    gender: answers.gender || null,
    genderDescription: answers.gender === 'Self-describe' ? answers.genderDescription.trim() : '',
    goals: answers.reason ? [goalsByReason[answers.reason]] : [],
    visitReason: answers.reason || null,
    expressionStyle: answers.expression || null,
    conversationTone: answers.tone || null,
  });
}
