import { EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { validatePlayer } from '../utils/mctiers.js';
import { getSetting } from '../handlers/settings.js';
import { addRestriction } from '../db/restrictions.js';
import config from '../config.js';

export default {
  async execute(interaction) {
    // Check if user has Administrator permission OR the tester role
    const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);
    const testerRoleId = await getSetting('tester_role_id') || config.roles.tester;
    const isTester = testerRoleId && interaction.member.roles.cache.has(testerRoleId);

    if (!isAdmin && !isTester) {
      return interaction.reply({
        content: '❌ Du hast keine Berechtigung, diesen Command zu nutzen!',
        flags: MessageFlags.Ephemeral
      });
    }

    const targetUser = interaction.options.getUser('user');
    const minecraftName = interaction.options.getString('minecraft_name');
    const reason = interaction.options.getString('reason');
    const duration = interaction.options.getString('duration') || 'permanent';

    await interaction.deferReply();

    // Validate Minecraft player and get UUID
    const validation = await validatePlayer(minecraftName);
    
    if (!validation.valid) {
      return interaction.editReply({
        content: `❌ Konnte den Minecraft-Spieler **${minecraftName}** nicht finden oder verifizieren.`
      });
    }

    const uuid = validation.data.uuid || 'N/A';
    const finalMinecraftName = validation.data.username || minecraftName;

    // Assign restricted role
    const restrictedRoleId = await getSetting('restricted_role_id') || config.roles.restricted;
    if (restrictedRoleId) {
      const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
      if (member) {
        await member.roles.add(restrictedRoleId, `Restricted: ${reason}`).catch(console.error);

        // Handle temporary restriction if not permanent
        if (duration !== 'permanent') {
          let durationMs = 0;
          if (duration === '1h') durationMs = 60 * 60 * 1000;
          else if (duration === '12h') durationMs = 12 * 60 * 60 * 1000;
          else if (duration === '1d') durationMs = 24 * 60 * 60 * 1000;
          else if (duration === '3d') durationMs = 3 * 24 * 60 * 60 * 1000;
          else if (duration === '1w') durationMs = 7 * 24 * 60 * 60 * 1000;
          else if (duration === '30d') durationMs = 30 * 24 * 60 * 60 * 1000;

          if (durationMs > 0) {
            try {
              await addRestriction(targetUser.id, interaction.guildId, finalMinecraftName, reason, durationMs);
              console.log(`Saved restriction for ${targetUser.id} to database`);
            } catch (dbError) {
              console.error('Error saving restriction to database:', dbError);
            }
          }
        }
      }
    }

    const durationText = duration === 'permanent' ? 'Permanently' : `for \`${duration}\``;
    const outputContent = `${targetUser} - ${finalMinecraftName} - Restricted ${durationText} for **${reason}**\n\n${finalMinecraftName} - \`${uuid}\``;

    // Send to specific restricted channel if configured
    const restrictedChannelId = await getSetting('restricted_channel_id') || config.channels.restricted;
    if (restrictedChannelId) {
      const channel = await interaction.guild.channels.fetch(restrictedChannelId).catch(() => null);
      // Check if the current interaction channel is DIFFERENT from the log channel
      // so we don't send the message twice in the same channel
      if (channel && channel.id !== interaction.channelId) {
        await channel.send({ content: outputContent });
      }
    }

    await interaction.editReply({
      content: outputContent
    });
  }
};
