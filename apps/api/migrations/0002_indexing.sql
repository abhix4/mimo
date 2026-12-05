ALTER TABLE thoughts ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE thoughts ADD COLUMN content_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE thoughts ADD COLUMN indexed_version INTEGER;
UPDATE thoughts SET updated_at = created_at;
CREATE TABLE indexing_tasks (
 thought_id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 version INTEGER NOT NULL,
 operation TEXT NOT NULL CHECK(operation IN ('upsert', 'delete'))
);
INSERT INTO indexing_tasks (thought_id, user_id, version, operation)
 SELECT id, created_by, content_version, 'upsert' FROM thoughts WHERE created_by IS NOT NULL;
