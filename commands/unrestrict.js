import { MessageFlags, PermissionFlagsBits } from 'discord.js';
import { getSetting } from '../handlers/settings.js';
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
    await interaction.deferReply();

    // Remove restricted role
    const restrictedRoleId = await getSetting('restricted_role_id') || config.roles.restricted;
    if (restrictedRoleId) {
      const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
      if (member) {
        if (member.roles.cache.has(restrictedRoleId)) {
          await member.roles.remove(restrictedRoleId, 'Unrestricted by command').catch(console.error);
          
          const outputContent = `✅ ${targetUser} wurde entbannt (Unrestricted).`;
          
          // Log to restricted channel if configured
          const restrictedChannelId = await getSetting('restricted_channel_id') || config.channels.restricted;
          if (restrictedChannelId) {
            const channel = await interaction.guild.channels.fetch(restrictedChannelId).catch(() => null);
            // Check if the current interaction channel is DIFFERENT from the log channel
            // so we don't send the message twice in the same channel
            if (channel && channel.id !== interaction.channelId) {
              await channel.send({ content: outputContent });
            }
          }

          return interaction.editReply({
            content: outputContent
          });
        } else {
          return interaction.editReply({
            content: `❌ ${targetUser} hat die Restricted-Rolle nicht.`
          });
        }
      } else {
        return interaction.editReply({
          content: '❌ Nutzer konnte auf dem Server nicht gefunden werden.'
        });
      }
    } else {
      return interaction.editReply({
        content: '❌ Keine Restricted-Rolle konfiguriert.'
      });
    }
  }
};
