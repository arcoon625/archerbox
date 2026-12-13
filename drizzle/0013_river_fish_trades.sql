CREATE TABLE river_fish_trades (
 id TEXT PRIMARY KEY,
 room TEXT NOT NULL,
 sender TEXT,
 recipient TEXT,
 status TEXT NOT NULL CHECK (status IN ('draft','offered','review','complete','closed')),
 offered_species INTEGER,
 offered_trophy INTEGER,
 returned_species INTEGER,
 returned_trophy INTEGER,
 expires INTEGER NOT NULL
);
CREATE INDEX river_trades_by_sender ON river_fish_trades (sender, status, expires);
CREATE INDEX river_trades_by_recipient ON river_fish_trades (recipient, status, expires);
