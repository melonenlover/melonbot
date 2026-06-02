import { getDatabase } from './index.js';

export async function ensureRestrictionsTable() {
  const db = getDatabase();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS restrictions (
      id SERIAL PRIMARY KEY,
      discord_id TEXT NOT NULL,
      guild_id TEXT NOT NULL,
      minecraft_name TEXT,
      reason TEXT,
      expires_at BIGINT NOT NULL,
      created_at BIGINT DEFAULT ${Date.now()}
    )
  `);
}

export async function addRestriction(discordId, guildId, minecraftName, reason, durationMs) {
  const db = getDatabase();
  const expiresAt = Date.now() + durationMs;
  await db.execute(
    'INSERT INTO restrictions (discord_id, guild_id, minecraft_name, reason, expires_at) VALUES (, , , , )',
    [discordId, guildId, minecraftName, reason, expiresAt]
  );
}

export async function getExpiredRestrictions() {
  const db = getDatabase();
  const now = Date.now();
  const result = await db.execute(
    'SELECT * FROM restrictions WHERE expires_at <= ',
    [now]
  );
  return result.rows || result;
}

export async function removeRestriction(id) {
  const db = getDatabase();
  await db.execute('DELETE FROM restrictions WHERE id = ', [id]);
}
