CREATE TABLE IF NOT EXISTS thoughts (
 id TEXT PRIMARY KEY, content TEXT, created_by TEXT, created_at INTEGER
);
CREATE INDEX IF NOT EXISTS thoughts_owner_created ON thoughts(created_by, created_at);
