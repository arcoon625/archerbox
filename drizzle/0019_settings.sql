ALTER TABLE social_profiles ADD COLUMN preferences TEXT NOT NULL DEFAULT '{}';
CREATE TABLE player_blocks (
 owner TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
 other TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
 PRIMARY KEY(owner,other), CHECK(owner<>other)
) WITHOUT ROWID;
CREATE INDEX player_blocks_reverse ON player_blocks(other,owner);
CREATE TABLE bug_reports (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
 game TEXT NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX reports_user_time ON bug_reports(user_id,created);
ALTER TABLE browser_sessions ADD COLUMN move_hash TEXT;
ALTER TABLE browser_sessions ADD COLUMN move_target TEXT;
ALTER TABLE browser_sessions ADD COLUMN move_until INTEGER;
CREATE UNIQUE INDEX session_move ON browser_sessions(move_hash) WHERE move_hash IS NOT NULL;
