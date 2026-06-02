import { PermissionFlagsBits, EmbedBuilder, MessageFlags } from 'discord.js';
import { addCooldownRole, removeCooldownRole, getAllCooldownRoles, getCooldownRole } from '../handlers/settings.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ You need administrator permissions to use this command!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const action = interaction.options.getSubcommand();

    if (action === 'add') {
      const role = interaction.options.getRole('role');
      const hours = interaction.options.getInteger('hours') || 0;
      const minutes = interaction.options.getInteger('minutes') || 0;

      if (hours === 0 && minutes === 0) {
        await interaction.reply({
          content: '❌ You must specify at least hours or minutes!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      const existingCooldown = await getCooldownRole(role.id);
      if (existingCooldown) {
        await interaction.reply({
          content: `⚠️ <@&${role.id}> is already in the cooldown list!`,
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      const totalMinutes = (hours * 60) + minutes;
      await addCooldownRole(role.id, totalMinutes);

      let durationText = '';
      if (hours > 0 && minutes > 0) {
        durationText = `${hours} hour(s) and ${minutes} minute(s)`;
      } else if (hours > 0) {
        durationText = `${hours} hour(s)`;
      } else {
        durationText = `${minutes} minute(s)`;
      }

      const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('✅ Cooldown Role Added')
        .setDescription(`Users with the <@&${role.id}> role will now have a **${durationText}** cooldown after completing a test.`)
        .addFields(
          { name: '🎭 Role', value: `<@&${role.id}>`, inline: true },
          { name: '⏱️ Cooldown Duration', value: durationText, inline: true }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral
      });

    } else if (action === 'remove') {
      const role = interaction.options.getRole('role');
      
      const existingCooldown = await getCooldownRole(role.id);
      if (!existingCooldown) {
        await interaction.reply({
          content: `⚠️ <@&${role.id}> is not in the cooldown list!`,
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await removeCooldownRole(role.id);

      const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('✅ Cooldown Role Removed')
        .setDescription(`Users with the <@&${role.id}> role will no longer have a cooldown.`)
        .addFields(
          { name: '🎭 Role', value: `<@&${role.id}>`, inline: true }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral
      });

    } else if (action === 'list') {
      const cooldownRolesMap = await getAllCooldownRoles();
      
      if (cooldownRolesMap.size === 0) {
        await interaction.reply({
          content: '📋 No roles are currently configured for cooldown.',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      const roleList = Array.from(cooldownRolesMap.entries())
        .map(([roleId, totalMinutes], index) => {
          const hours = Math.floor(totalMinutes / 60);
          const minutes = totalMinutes % 60;
          
          let durationText = '';
          if (hours > 0 && minutes > 0) {
            durationText = `${hours}h ${minutes}m`;
          } else if (hours > 0) {
            durationText = `${hours}h`;
          } else {
            durationText = `${minutes}m`;
          }
          
          return `${index + 1}. <@&${roleId}> - **${durationText}**`;
        })
        .join('\n');

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('📋 Cooldown Roles')
        .setDescription('Users with these roles will have a cooldown after completing a test:')
        .addFields(
          { name: 'Roles', value: roleList }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
