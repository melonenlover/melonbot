import { EmbedBuilder, ChannelType, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { pullFromQueue, queues } from '../handlers/queue.js';
import { getWaitlistUser } from '../db/waitlist.js';
import { getSetting } from '../handlers/settings.js';
import { addBotChannel } from '../handlers/botChannels.js';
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

    const pulledUser = pullFromQueue(interaction.channel.id);
    
    if (!pulledUser) {
      await interaction.reply({
        content: '⚠️ The queue in this channel is empty or not open! There is no one to pull.',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    // Set a temporary lock to prevent other testers from pulling the same user
    if (!global.pullingUsers) global.pullingUsers = new Set();
    if (global.pullingUsers.has(pulledUser.id)) {
      await interaction.reply({
        content: '⚠️ This user is already being pulled by another tester. Please try again.',
        flags: MessageFlags.Ephemeral
      });
      return;
    }
    global.pullingUsers.add(pulledUser.id);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const userData = await getWaitlistUser(pulledUser.id) || {};
      const channelName = `tier-test-${pulledUser.username.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

      const testChannel = await interaction.guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        topic: `Tier Test für ${pulledUser.username}`,
        reason: `Tier test für ${pulledUser.username}`,
        permissionOverwrites: [
          {
            id: interaction.guild.id,
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: pulledUser.id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
          },
          {
            id: interaction.user.id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels]
          }
        ]
      });

      if (testerRoleId) {
        await testChannel.permissionOverwrites.create(testerRoleId, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true
        });
      }

      await addBotChannel(testChannel.id);

      const ticketEmbed = new EmbedBuilder()
        .setColor(config.colors.success)
        .setTitle('🎮 Tier Test Ticket')
        .setDescription(`Tier test for <@${pulledUser.id}>`)
        .addFields(
          { name: '🎮 IGN', value: userData.ign || pulledUser.username, inline: true },
          { name: '🌍 Region', value: userData.region || 'Unknown', inline: true },
          { name: '🖥️ Server', value: userData.serverIp || 'Not specified', inline: true },
          { name: '👤 Tester', value: `<@${interaction.user.id}>`, inline: true }
        )
        .setTimestamp()
        .setFooter({ text: 'Tier Test' });

      await testChannel.send({
        content: `<@${pulledUser.id}> <@${interaction.user.id}>`,
        embeds: [ticketEmbed]
      });

      // Special notification for Pass Role
      const passRoleId = config.roles.pass;
      if (passRoleId) {
        try {
          // Check if the PULLED USER has the role
          const pulledMember = await interaction.guild.members.fetch(pulledUser.id).catch(() => null);
          if (pulledMember && pulledMember.roles.cache.has(passRoleId)) {
            await testChannel.send({
              content: `📢 **HINWEIS:** This user is pass eval!`
            });
          }
        } catch (error) {
          console.error('Error sending pass role notification:', error);
        }
      }

      await interaction.editReply({
        content: `✅ **${pulledUser.username}** has been pulled from the queue!\n\n🎫 Test channel created: <#${testChannel.id}>\n\nThe player has been removed from the queue.`,
        flags: MessageFlags.Ephemeral
      });

      const user = await client.users.fetch(pulledUser.id);
      await user.send({
        content: `🎮 **You have been selected for a Tier Test!**\n\nYour test channel: <#${testChannel.id}>\n\nTester: <@${interaction.user.id}>\n\nGood luck!`
      }).catch(error => {
        console.log(`Could not send DM to ${pulledUser.username}:`, error.message);
      });

    } catch (error) {
      console.error('Error creating test channel:', error);
      
      for (const [messageId, queueData] of queues.entries()) {
        if (queueData.channelId === interaction.channel.id) {
          queueData.queue.unshift(pulledUser);
          break;
        }
      }

      await interaction.editReply({
        content: '❌ Error creating test channel! The player has been added back to the queue.',
        flags: MessageFlags.Ephemeral
      });
    } finally {
      // Always remove the user from the pullingUsers set
      global.pullingUsers.delete(pulledUser.id);
    }
  }
};
