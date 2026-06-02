import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { getUserCooldown } from '../handlers/settings.js';

export default {
  data: new SlashCommandBuilder()
    .setName('cooldowncheck')
    .setDescription('Check the cooldown time for a user')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('The user to check cooldown for')
        .setRequired(true)
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser('user');
    const userId = targetUser.id;

    const cooldownEnd = await getUserCooldown(userId);

    if (!cooldownEnd || cooldownEnd <= Date.now()) {
      await interaction.reply({
        content: `✅ <@${userId}> has no active cooldown and can join the queue!`,
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const remainingMs = cooldownEnd - Date.now();
    const remainingMinutes = Math.ceil(remainingMs / 60000);
    const remainingSeconds = Math.ceil(remainingMs / 1000);

    let timeDisplay;
    if (remainingMinutes > 1) {
      timeDisplay = `**${remainingMinutes} minute(s)**`;
    } else {
      timeDisplay = `**${remainingSeconds} second(s)**`;
    }

    const cooldownEndDate = new Date(cooldownEnd);
    const formattedTime = cooldownEndDate.toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    await interaction.reply({
      content: `⏱️ <@${userId}> is on cooldown!\n\n` +
               `**Remaining time:** ${timeDisplay}\n` +
               `**Cooldown ends:** ${formattedTime}`,
      flags: MessageFlags.Ephemeral
    });
  }
};
