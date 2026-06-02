import { EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { removeFromActiveTestersByChannel, isActiveTester, updateQueuePanel } from '../handlers/queue.js';
import { getSetting } from '../handlers/settings.js';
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

    const queueChannelEU = await getSetting('queue_channel_eu') || config.channels.queueEU;
    const queueChannelNA = await getSetting('queue_channel_na') || config.channels.queueNA;
    const queueChannelAS = await getSetting('queue_channel_as') || config.channels.queueAS;
    
    const allowedChannels = [queueChannelEU, queueChannelNA, queueChannelAS].filter(id => id);
    
    if (allowedChannels.length === 0 || !allowedChannels.includes(interaction.channel.id)) {
      await interaction.reply({
        content: '❌ You can only leave active testers in one of the queue channels (EU, NA, or AS/AU)!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const userId = interaction.user.id;
    const channelId = interaction.channel.id;

    if (!isActiveTester(channelId, userId)) {
      await interaction.reply({
        content: '⚠️ You are not in the Active Testers list for this queue!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    removeFromActiveTestersByChannel(channelId, userId);

    await interaction.reply({
      content: '✅ You have been removed from the Active Testers list for this queue!',
      flags: MessageFlags.Ephemeral
    });

    await updateQueuePanel(client, channelId);
  }
};
