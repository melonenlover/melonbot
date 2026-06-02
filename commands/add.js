import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getSetting } from '../handlers/settings.js';
import { isBotChannel } from '../handlers/botChannels.js';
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

    const userToAdd = interaction.options.getUser('user');
    
    if (!userToAdd) {
      await interaction.reply({
        content: '❌ Please specify a user to add!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const isBotCreatedChannel = await isBotChannel(interaction.channel.id);
    
    if (!isBotCreatedChannel) {
      await interaction.reply({
        content: '❌ This command can only be used in Tier Test channels created by the bot!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    try {
      await interaction.channel.permissionOverwrites.create(userToAdd.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
      });

      await interaction.reply({
        content: `✅ <@${userToAdd.id}> has been added to this channel!`
      });
    } catch (error) {
      console.error('Error adding user to channel:', error);
      await interaction.reply({
        content: '❌ Error adding user to the channel!',
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
