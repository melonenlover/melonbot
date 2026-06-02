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

    const userToRemove = interaction.options.getUser('user');
    
    if (!userToRemove) {
      await interaction.reply({
        content: '❌ Please specify a user to remove!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    // Check if target user has the tester role
    const targetMember = await interaction.guild.members.fetch(userToRemove.id).catch(() => null);
    if (targetMember && testerRoleId && targetMember.roles.cache.has(testerRoleId)) {
      return interaction.reply({
        content: '❌ Dieser User ist ein Tester und kann nicht aus dem Kanal entfernt werden!',
        flags: MessageFlags.Ephemeral
      });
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
      await interaction.channel.permissionOverwrites.delete(userToRemove.id);

      await interaction.reply({
        content: `✅ <@${userToRemove.id}> has been removed from this channel!`
      });
    } catch (error) {
      console.error('Error removing user from channel:', error);
      await interaction.reply({
        content: '❌ Error removing user from the channel!',
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
