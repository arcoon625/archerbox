-- Keep the 120 most recent starts in time order per player. Checking the
-- rolling hour now needs one small record, even for very active players.
CREATE TABLE chart_start_windows (
 user_id TEXT PRIMARY KEY REFERENCES social_profiles(id) ON DELETE CASCADE,
 starts TEXT NOT NULL
) WITHOUT ROWID;

-- Carry the active hour across deployment, including equal timestamps.
INSERT INTO chart_start_windows(user_id,starts)
SELECT user_id,json_group_array(started) FROM (
 SELECT user_id,started FROM (
  SELECT user_id,started,row_number() OVER (PARTITION BY user_id ORDER BY started DESC) AS rn
  FROM chart_sessions WHERE started>=unixepoch()*1000-3600000
 ) WHERE rn<=120 AND EXISTS (SELECT 1 FROM social_profiles WHERE id=user_id)
 ORDER BY user_id,started
) GROUP BY user_id;

-- Check and update inside the insert so simultaneous starts share the limit.
CREATE TRIGGER chart_start_limit BEFORE INSERT ON chart_sessions
BEGIN
 SELECT RAISE(ABORT,'chart_start_limit') FROM chart_start_windows
 WHERE user_id=NEW.user_id AND json_array_length(starts)>=120
 AND json_extract(starts,'$[0]')>=NEW.started-3600000;

 INSERT INTO chart_start_windows(user_id,starts) VALUES(NEW.user_id,json_array(NEW.started))
 ON CONFLICT(user_id) DO UPDATE SET starts=CASE
  WHEN NEW.started>=json_extract(starts,'$[#-1]') THEN
   json_insert(CASE WHEN json_array_length(starts)>=120 THEN json_remove(starts,'$[0]') ELSE starts END,'$[#]',NEW.started)
  -- Two requests can arrive in reverse order. Sort only in that case.
  ELSE (SELECT json_group_array(t) FROM (
   SELECT t FROM (
    SELECT value AS t FROM json_each(chart_start_windows.starts)
    UNION ALL SELECT NEW.started AS t ORDER BY t DESC LIMIT 120
   ) ORDER BY t
  ))
 END;
END;
