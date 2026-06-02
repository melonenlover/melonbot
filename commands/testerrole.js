import { PermissionFlagsBits, EmbedBuilder, MessageFlags } from 'discord.js';
import { setSetting, getSetting } from '../handlers/settings.js';
import config from '../config.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ Du benötigst Administrator-Rechte um diesen Befehl zu verwenden!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const role = interaction.options.getRole('role');

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const success = await setSetting('tester_role_id', role.id);

    if (success) {
      const confirmEmbed = new EmbedBuilder()
        .setColor(config.colors.success)
        .setTitle('✅ Tester-Rolle konfiguriert')
        .setDescription(`Die Rolle <@&${role.id}> wurde als Tester-Rolle festgelegt.\n\nMitglieder mit dieser Rolle können nun folgende Befehle verwenden:\n• \`/pull\` - Spieler aus Queue ziehen\n• \`/close\` - Tests abschließen\n• \`/result\` - Ergebnisse posten\n• \`/queue open/close\` - Queue öffnen/schließen`)
        .addFields(
          { name: '🎭 Rolle', value: `<@&${role.id}>`, inline: true },
          { name: '🔧 Konfiguriert von', value: `<@${interaction.user.id}>`, inline: true }
        )
        .setTimestamp();

      await interaction.editReply({
        embeds: [confirmEmbed]
      });
    } else {
      await interaction.editReply({
        content: '❌ Fehler beim Speichern der Tester-Rolle. Bitte versuche es erneut.'
      });
    }
  }
};
