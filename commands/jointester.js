import { EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { addToActiveTesters, isActiveTester, updateQueuePanel } from '../handlers/queue.js';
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
        content: '❌ You can only join active testers in one of the queue channels (EU, NA, or AS/AU)!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const userId = interaction.user.id;
    const channelId = interaction.channel.id;

    if (isActiveTester(channelId, userId)) {
      await interaction.reply({
        content: '⚠️ You are already in the Active Testers list for this queue!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const success = addToActiveTesters(channelId, userId);
    
    if (!success) {
      await interaction.reply({
        content: '❌ There is no open queue in this channel!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    await interaction.reply({
      content: '✅ You have been added to the Active Testers list for this queue!',
      flags: MessageFlags.Ephemeral
    });

    await updateQueuePanel(client, channelId);
  }
};
