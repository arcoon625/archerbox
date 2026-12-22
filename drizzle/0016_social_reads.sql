-- Keep recurring invitation and room checks scoped to the current player.
CREATE INDEX IF NOT EXISTS invites_sender_created ON social_invites(sender,created);
CREATE INDEX IF NOT EXISTS rooms_host ON social_rooms(host);
CREATE INDEX IF NOT EXISTS rooms_guest ON social_rooms(guest);
CREATE INDEX IF NOT EXISTS friends_second ON social_friends(b,a);
