import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getSetting } from '../handlers/settings.js';
import { isBotChannel, removeBotChannel } from '../handlers/botChannels.js';
import config from '../config.js';

export default {
  async execute(interaction, client) {
    const testerRoleId = await getSetting('tester_role_id') || config.roles.tester;
    const member = await interaction.guild.members.fetch(interaction.user.id, { force: true });
    
    if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
      if (!testerRoleId) {
        await interaction.reply({
          content: '❌ No tester role configured! Please ask an administrator to set one with `/testerrole`.',
          flags: MessageFlags.Ephemeral
        });
        return;
      }
      
      if (!member.roles.cache.has(testerRoleId)) {
        await interaction.reply({
          content: '❌ You do not have permission to use this command!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }
    }

    const channelId = interaction.channel.id;
    const canUse = await isBotChannel(channelId);
    
    if (!canUse) {
      await interaction.reply({
        content: '❌ This command can only be used in Tier Test channels created by the bot!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    await interaction.reply({
      content: '🗑️ Deleting channel...',
      flags: MessageFlags.Ephemeral
    });

    try {
      await removeBotChannel(channelId);
      await interaction.channel.delete('Test skipped by tester');
    } catch (error) {
      console.error('Error deleting channel:', error);
      await interaction.followUp({
        content: '❌ Error deleting the channel!',
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
