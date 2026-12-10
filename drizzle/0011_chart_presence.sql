CREATE TABLE chart_presence (
 user_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
 tab TEXT NOT NULL,
 game TEXT,
 seen INTEGER NOT NULL,
 seq INTEGER NOT NULL,
 PRIMARY KEY(user_id,tab)
);
CREATE INDEX chart_presence_seen_game ON chart_presence(seen,game);
