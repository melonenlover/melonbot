import { getExpiredRestrictions, removeRestriction } from '../db/restrictions.js';
import { getSetting } from './settings.js';
import config from '../config.js';

export async function processExpiredRestrictions(client) {
  try {
    const expired = await getExpiredRestrictions();
    if (!expired || expired.length === 0) return;

    console.log(`🔔 Processing ${expired.length} expired restrictions...`);

    for (const restriction of expired) {
      try {
        const guild = await client.guilds.fetch(restriction.guild_id).catch(() => null);
        if (!guild) {
          await removeRestriction(restriction.id);
          continue;
        }

        const member = await guild.members.fetch(restriction.discord_id).catch(() => null);
        const restrictedRoleId = await getSetting('restricted_role_id') || config.roles.restricted;

        if (member && restrictedRoleId && member.roles.cache.has(restrictedRoleId)) {
          await member.roles.remove(restrictedRoleId, 'Restriction expired');
          
          const restrictedChannelId = await getSetting('restricted_channel_id') || config.channels.restricted;
          if (restrictedChannelId) {
            const channel = await guild.channels.fetch(restrictedChannelId).catch(() => null);
            if (channel) {
              await channel.send({ content: `✅ Restriction for <@${restriction.discord_id}> has expired.` });
            }
          }
        }

        await removeRestriction(restriction.id);
        console.log(`✅ Lifted restriction for user ${restriction.discord_id} in guild ${restriction.guild_id}`);
      } catch (err) {
        console.error(`❌ Error lifting restriction ${restriction.id}:`, err);
      }
    }
  } catch (error) {
    console.error('❌ Error processing expired restrictions:', error);
  }
}

export function startRestrictionWorker(client) {
  // Check every minute
  setInterval(() => processExpiredRestrictions(client), 60000);
  // Also check immediately on startup
  processExpiredRestrictions(client);
}
