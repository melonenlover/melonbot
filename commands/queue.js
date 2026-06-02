import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { queues, closedQueues, createQueueEmbed, createQueueButtons, createClosedQueueEmbed, startQueueUpdater, removeQueueFromDb } from '../handlers/queue.js';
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

    const action = interaction.options.getSubcommand();

    if (action === 'open') {
      const queueChannelEU = await getSetting('queue_channel_eu') || config.channels.queueEU;
      const queueChannelNA = await getSetting('queue_channel_na') || config.channels.queueNA;
      const queueChannelAS = await getSetting('queue_channel_as') || config.channels.queueAS;
      
      const allowedChannels = [queueChannelEU, queueChannelNA, queueChannelAS].filter(id => id);
      
      if (allowedChannels.length === 0 || !allowedChannels.includes(interaction.channel.id)) {
        await interaction.reply({
          content: '❌ You can only open a queue in one of the designated waitlist channels (EU, NA, or AS/AU)!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      for (const [messageId, queueData] of queues.entries()) {
        if (queueData.channelId === interaction.channel.id && queueData.isOpen) {
          await interaction.reply({
            content: '⚠️ There is already an open queue in this channel!',
            flags: MessageFlags.Ephemeral
          });
          return;
        }
      }

      await interaction.reply({
        content: '✅ Opening queue...',
        flags: MessageFlags.Ephemeral
      });

      const newQueueData = {
        queue: [],
        channelId: interaction.channel.id,
        isOpen: true,
        activeTesters: [interaction.user.id]
      };

      const embed = createQueueEmbed(newQueueData);
      const buttons = createQueueButtons();

      // Clean up old closed messages in this channel
      try {
        const messages = await interaction.channel.messages.fetch({ limit: 50 });
        const oldQueueMessages = messages.filter(m => 
          m.author.id === client.user.id && 
          m.embeds.length > 0 && 
          (m.embeds[0].title === 'Queue Closed' || m.embeds[0].title?.includes('Queue Closed'))
        );
        
        for (const msg of oldQueueMessages.values()) {
          await msg.delete().catch(() => null);
        }
        console.log(`Cleaned up ${oldQueueMessages.size} old closed queue messages`);
      } catch (error) {
        console.log('Error cleaning up old messages:', error.message);
      }

      const queueMessage = await interaction.channel.send({
        content: '@here',
        embeds: [embed],
        components: [buttons]
      });
      
      newQueueData.messageId = queueMessage.id;
      queues.set(queueMessage.id, newQueueData);

      // Restart the updater if it was stopped
      startQueueUpdater(client);

      await interaction.followUp({
        content: `✅ **The queue has been opened in <#${interaction.channel.id}>!**\n\nYou have been automatically added as an Active Tester.\nPlayers can now join the queue.`,
        flags: MessageFlags.Ephemeral
      });

    } else if (action === 'close') {
      let foundQueue = null;
      let foundMessageId = null;

      for (const [messageId, queueData] of queues.entries()) {
        if (queueData.channelId === interaction.channel.id) {
          foundQueue = queueData;
          foundMessageId = messageId;
          break;
        }
      }

      if (!foundQueue) {
        await interaction.reply({
          content: '⚠️ There is no queue open in this channel!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      try {
        const channel = await client.channels.fetch(foundQueue.channelId);
        if (!channel) {
          throw new Error('Channel not found');
        }

        const message = await channel.messages.fetch(foundMessageId);
        if (!message) {
          throw new Error('Queue message not found');
        }

        const closedEmbed = createClosedQueueEmbed();
        
        await message.edit({
          content: null,
          embeds: [closedEmbed],
          components: []
        });
        
        console.log('Queue message edited to closed state');
        
        queues.delete(foundMessageId);
        await removeQueueFromDb(foundMessageId);
        closedQueues.set(foundQueue.channelId, foundMessageId);
        
        console.log('Queue closed successfully');
        
        await interaction.editReply({
          content: '✅ Queue has been closed.'
        });
      } catch (error) {
        console.error('Error closing queue:', error);
        
        queues.delete(foundMessageId);
        await removeQueueFromDb(foundMessageId);
        closedQueues.set(foundQueue.channelId, foundMessageId);
        
        await interaction.editReply({
          content: `⚠️ Queue has been closed, but there was an error updating the message.\nError: ${error.message}`
        });
      }
    }
  }
};
