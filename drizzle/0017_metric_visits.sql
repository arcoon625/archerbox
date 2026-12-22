-- Keep the first start after a 30-minute gap for each player and game.
-- Profile removal also clears its activity. Raw scoring sessions stay unchanged.
CREATE TABLE metric_visits (
 user_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
 game TEXT NOT NULL,
 started INTEGER NOT NULL,
 PRIMARY KEY(user_id,game,started)
) WITHOUT ROWID;

INSERT INTO metric_visits(user_id,game,started)
SELECT user_id,game,started FROM (
 SELECT user_id,game,started,
  LAG(started) OVER (PARTITION BY user_id,game ORDER BY started,rowid) AS prior
 FROM chart_sessions
)
WHERE (prior IS NULL OR started-prior>=1800000)
 AND EXISTS (SELECT 1 FROM social_profiles WHERE id=user_id);

CREATE INDEX metric_visits_time ON metric_visits(started,game,user_id);

-- A late start can bridge a gap. Only its immediate successor can lose
-- visit status. The existing player/game/time index bounds both lookups.
CREATE TRIGGER metric_visit_start AFTER INSERT ON chart_sessions
BEGIN
 DELETE FROM metric_visits WHERE user_id=NEW.user_id AND game=NEW.game
  AND started>NEW.started AND started<NEW.started+1800000;
 INSERT OR IGNORE INTO metric_visits(user_id,game,started)
 SELECT NEW.user_id,NEW.game,NEW.started
 WHERE NOT EXISTS (
  SELECT 1 FROM chart_sessions
  WHERE user_id=NEW.user_id AND game=NEW.game
   AND started>NEW.started-1800000 AND started<NEW.started
 ) AND EXISTS (SELECT 1 FROM social_profiles WHERE id=NEW.user_id);
END;
