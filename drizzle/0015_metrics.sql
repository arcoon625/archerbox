CREATE INDEX IF NOT EXISTS chart_sessions_player_game_time ON chart_sessions(user_id,game,started);
CREATE INDEX IF NOT EXISTS chart_sessions_time ON chart_sessions(started);
