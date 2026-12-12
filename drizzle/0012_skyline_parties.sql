ALTER TABLE social_invites ADD COLUMN party_id TEXT;
CREATE INDEX skyline_invites_by_party ON social_invites (party_id, sender) WHERE party_id IS NOT NULL;

CREATE TABLE social_room_players (
 room_id TEXT NOT NULL REFERENCES social_rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL,
 PRIMARY KEY (room_id, user_id)
);
CREATE INDEX room_players_by_user ON social_room_players (user_id, room_id);
