import { EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getUserCooldown } from '../handlers/settings.js';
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

    const user = interaction.options.getUser('user');

    const cooldownEnd = await getUserCooldown(user.id);
    
    if (!cooldownEnd) {
      const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('✅ No Active Cooldown')
        .setDescription(`<@${user.id}> currently has no active cooldown and can join the queue.`)
        .addFields(
          { name: '👤 User', value: `<@${user.id}>`, inline: true },
          { name: '✅ Status', value: 'Available', inline: true }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const now = Date.now();
    
    if (cooldownEnd <= now) {
      const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('✅ Cooldown Expired')
        .setDescription(`The cooldown for <@${user.id}> has already expired. The user can join the queue.`)
        .addFields(
          { name: '👤 User', value: `<@${user.id}>`, inline: true },
          { name: '✅ Status', value: 'Available', inline: true }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const remainingMs = cooldownEnd - now;
    const remainingMinutes = Math.ceil(remainingMs / 60000);
    const remainingHours = Math.floor(remainingMinutes / 60);
    const remainingMins = remainingMinutes % 60;

    let timeText = '';
    if (remainingHours > 0 && remainingMins > 0) {
      timeText = `${remainingHours} hour(s) and ${remainingMins} minute(s)`;
    } else if (remainingHours > 0) {
      timeText = `${remainingHours} hour(s)`;
    } else {
      timeText = `${remainingMins} minute(s)`;
    }

    const cooldownEndDate = new Date(cooldownEnd);
    const timeString = cooldownEndDate.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle('⏱️ Active Cooldown')
      .setDescription(`<@${user.id}> currently has an active cooldown and cannot join the queue yet.`)
      .addFields(
        { name: '👤 User', value: `<@${user.id}>`, inline: true },
        { name: '⏱️ Remaining Time', value: timeText, inline: true },
        { name: '🕐 Cooldown Ends At', value: timeString, inline: true }
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral
    });
  }
};
