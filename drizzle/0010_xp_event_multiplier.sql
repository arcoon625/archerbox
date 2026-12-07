-- Record the event bonus with each achievement so earned XP stays after the event.
ALTER TABLE chart_scores ADD COLUMN xp_multiplier INTEGER NOT NULL DEFAULT 1 CHECK (xp_multiplier >= 1);
