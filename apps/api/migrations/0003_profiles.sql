CREATE TABLE user_profiles (
 user_id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 age INTEGER,
 gender TEXT,
 gender_description TEXT NOT NULL DEFAULT '',
 goals TEXT NOT NULL,
 setup_completed_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
