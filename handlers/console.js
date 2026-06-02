import { db } from '../db/index.js';
import { sql } from 'drizzle-orm';
import { EmbedBuilder } from 'discord.js';

export async function setConsoleChannel(guildId, channelId) {
  if (!db) return false;
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS console_settings (
        guild_id VARCHAR(255) PRIMARY KEY,
        channel_id VARCHAR(255) NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `);

    await db.execute(sql`
      INSERT INTO console_settings (guild_id, channel_id, updated_at)
      VALUES (${guildId}, ${channelId}, NOW())
      ON CONFLICT (guild_id) DO UPDATE SET channel_id = ${channelId}, updated_at = NOW()
    `);
    return true;
  } catch (error) {
    console.error('Error setting console channel:', error);
    return false;
  }
}

export async function getConsoleChannel(guildId) {
  if (!db) return null;
  try {
    const result = await db.execute(sql`
      SELECT channel_id FROM console_settings WHERE guild_id = ${guildId}
    `);
    return result[0]?.channel_id || null;
  } catch (error) {
    console.error('Error getting console channel:', error);
    return null;
  }
}

export async function logToConsole(client, guildId, status) {
  const channelId = await getConsoleChannel(guildId);
  if (!channelId) return;

  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle('🤖 Bot Console')
    .setDescription(`Bot ist jetzt **${status === 'online' ? 'ONLINE ✅' : 'OFFLINE ❌'}**`)
    .setColor(status === 'online' ? 0x00FF00 : 0xFF0000)
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}
