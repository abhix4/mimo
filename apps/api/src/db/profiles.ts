import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const userProfiles = sqliteTable('user_profiles', {
  userId: text('user_id').primaryKey(),
  name: text('name').notNull(),
  age: integer('age'),
  gender: text('gender'),
  genderDescription: text('gender_description').notNull().default(''),
  visitReason: text('visit_reason'),
  expressionStyle: text('expression_style'),
  conversationTone: text('conversation_tone'),
  goals: text('goals', { mode: 'json' }).$type<string[]>().notNull(),
  setupCompletedAt: integer('setup_completed_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
