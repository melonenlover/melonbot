import { PermissionFlagsBits, EmbedBuilder, MessageFlags } from 'discord.js';
import { removeUserCooldown, getUserCooldown } from '../handlers/settings.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ Du benötigst Administrator-Rechte um diesen Befehl zu verwenden!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const user = interaction.options.getUser('user');

    const cooldownEnd = await getUserCooldown(user.id);
    
    if (!cooldownEnd) {
      await interaction.reply({
        content: `⚠️ <@${user.id}> hat aktuell keinen aktiven Cooldown.`,
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    await removeUserCooldown(user.id);

    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle('✅ Cooldown zurückgesetzt')
      .setDescription(`Der Cooldown für <@${user.id}> wurde erfolgreich zurückgesetzt.`)
      .addFields(
        { name: '👤 User', value: `<@${user.id}>`, inline: true },
        { name: '✅ Status', value: 'Cooldown entfernt', inline: true }
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral
    });
  }
};
