CREATE TABLE journal_rewards (
 journal_id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 carrots INTEGER NOT NULL CHECK(carrots = 5),
 created_at INTEGER NOT NULL
);
CREATE INDEX journal_rewards_user ON journal_rewards(user_id);
