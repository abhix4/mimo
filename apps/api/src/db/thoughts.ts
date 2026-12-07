import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const thoughts = sqliteTable('thoughts', {
  id: text('id').primaryKey(),
  emoji: text('emoji').notNull().default('📔'),
  title: text('title').notNull().default(''),
  content: text('content').notNull(),
  contentFormat: text('content_format').notNull().default('plain'),
  createdBy: text('created_by').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  contentVersion: integer('content_version').notNull().default(1),
  indexedVersion: integer('indexed_version'),
});
