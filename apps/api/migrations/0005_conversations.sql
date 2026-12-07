CREATE TABLE conversations (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 title TEXT NOT NULL DEFAULT 'New conversation',
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 lease_token TEXT,
 lease_until INTEGER
);
CREATE INDEX conversations_user_updated ON conversations(user_id, updated_at DESC, id DESC);
CREATE TABLE messages (
 sequence INTEGER PRIMARY KEY AUTOINCREMENT,
 id TEXT NOT NULL UNIQUE,
 conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 request_id TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
 content TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending', 'complete', 'failed')),
 created_at INTEGER NOT NULL,
 UNIQUE(conversation_id, request_id, role)
);
CREATE INDEX messages_conversation_sequence ON messages(conversation_id, sequence);
