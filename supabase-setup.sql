-- Supabase Tabelle für Player Ranks
-- Führe dieses Script im Supabase Dashboard unter "SQL Editor" aus

-- Player Ranks Tabelle
CREATE TABLE IF NOT EXISTS player_ranks (
  id SERIAL PRIMARY KEY,
  discord_id VARCHAR(255) NOT NULL,
  minecraft_name VARCHAR(16) NOT NULL,
  minecraft_uuid VARCHAR(36),
  gamemode VARCHAR(50) NOT NULL,
  rank_name VARCHAR(10) NOT NULL,
  rank_points INTEGER NOT NULL DEFAULT 0,
  region VARCHAR(10),
  tester_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
  UNIQUE(discord_id, gamemode)
);

-- Row Level Security aktivieren
ALTER TABLE player_ranks ENABLE ROW LEVEL SECURITY;

-- Policy für Zugriff
CREATE POLICY "Allow all for player_ranks" ON player_ranks FOR ALL USING (true) WITH CHECK (true);

-- Falls die Tabelle schon existiert, bereinige die Daten:

-- Schritt 1: Gamemode-Namen normalisieren (crystal -> Crystal, mace -> Mace, etc.)
UPDATE player_ranks 
SET gamemode = CONCAT(UPPER(LEFT(gamemode, 1)), LOWER(SUBSTRING(gamemode, 2)));

-- Schritt 2: Doppelte Einträge löschen (behalte nur den neuesten)
DELETE FROM player_ranks a
USING player_ranks b
WHERE a.id < b.id
  AND a.discord_id = b.discord_id
  AND a.gamemode = b.gamemode;

-- Schritt 3: Unique-Constraint hinzufügen (falls noch nicht vorhanden)
ALTER TABLE player_ranks ADD CONSTRAINT player_ranks_discord_gamemode_unique UNIQUE (discord_id, gamemode);
