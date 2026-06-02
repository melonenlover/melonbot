import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getSetting } from '../handlers/settings.js';

export default {
  async execute(interaction, client) {
    const testerRoleId = await getSetting('tester_role_id');
    
    // Check if user is Admin OR has the Tester Role
    const isTester = testerRoleId && interaction.member.roles.cache.has(testerRoleId);
    const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);

    if (!isTester && !isAdmin) {
      await interaction.reply({
        content: '❌ Nur Tester können diesen Befehl verwenden!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    // Check if channel name follows the ticket pattern (starts with "test-" or ends with "-test-name")
    const isTicketChannel = interaction.channel.name.startsWith('test-') || interaction.channel.name.includes('-test-');
    
    if (!isTicketChannel) {
      await interaction.reply({
        content: '❌ Dieser Befehl kann nur in Tier-Test Tickets verwendet werden!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    await interaction.reply({
      content: '✅ Ticket wird in Kürze geschlossen...',
      flags: MessageFlags.Ephemeral
    });

    // Wait a bit so the user sees the message, then delete
    setTimeout(async () => {
      try {
        await interaction.channel.delete('Tier Test abgeschlossen (Close Command)');
      } catch (error) {
        console.error('Fehler beim Löschen des Channels:', error);
      }
    }, 2000);
  }
};
