import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { addHtlPlayer, removeHtlPlayer } from '../db/htl.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: '❌ You do not have permission to use this command!',
        flags: MessageFlags.Ephemeral
      });
    }

    const subcommand = interaction.options.getSubcommand();
    const user = interaction.options.getUser('user');

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      if (subcommand === 'add') {
        const ign = interaction.options.getString('ign');
        const tier = interaction.options.getString('tier');
        
        await addHtlPlayer({
          discordId: user.id,
          minecraftName: ign,
          tier: tier,
          addedBy: interaction.user.id,
          addedAt: new Date().toISOString()
        });

        return interaction.editReply({
          content: `✅ User ${user} (${ign}) wurde erfolgreich als **${tier}** zur lokalen HTL-Liste hinzugefügt.`
        });
      } else if (subcommand === 'remove') {
        const tier = interaction.options.getString('tier');
        
        await removeHtlPlayer(user.id, tier);

        return interaction.editReply({
          content: `✅ User ${user} wurde erfolgreich von der lokalen HTL-Liste für das Tier **${tier}** entfernt.`
        });
      }
    } catch (error) {
      console.error('Error in ht3manage command:', error);
      await interaction.editReply({
        content: '❌ Fehler beim Verwalten der HTL-Liste!'
      });
    }
  }
};
