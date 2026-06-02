import { EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';
import { getSetting } from '../handlers/settings.js';

export default {
  async execute(interaction) {
    // Check if user has Administrator permission OR one of the configured strike command roles
    const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);
    const strikeRolesSetting = await getSetting('strike_command_role_ids');
    let hasStrikeRole = false;
    
    if (strikeRolesSetting) {
      try {
        const strikeRoleIds = JSON.parse(strikeRolesSetting);
        hasStrikeRole = strikeRoleIds.some(roleId => interaction.member.roles.cache.has(roleId));
      } catch (e) {
        console.error('Error parsing strike_command_role_ids:', e);
      }
    }

    if (!isAdmin && !hasStrikeRole) {
      return interaction.reply({
        content: '❌ You do not have permission to execute this command! Only administrators or authorized roles can issue strikes.',
        flags: MessageFlags.Ephemeral
      });
    }

    const user = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason');
    const count = interaction.options.getInteger('count');

    // Get the strikes channel from config, fallback to results if not set
    const strikesChannelId = config.channels.strikes || config.channels.results;
    if (!strikesChannelId) {
      return interaction.reply({
        content: '❌ The strike channel has not been configured yet!',
        flags: MessageFlags.Ephemeral
      });
    }

    const channel = await interaction.guild.channels.fetch(strikesChannelId).catch(() => null);
    if (!channel) {
      return interaction.reply({
        content: '❌ The configured strike channel could not be found!',
        flags: MessageFlags.Ephemeral
      });
    }

    const embed = new EmbedBuilder()
      .setTitle('⚠️ Tester Strike')
      .setColor(config.colors.error)
      .addFields(
        { name: 'Tester', value: `${user.tag} (${user.id})`, inline: true },
        { name: 'Strike Status', value: `${count}/3`, inline: true },
        { name: 'Reason', value: reason }
      )
      .setFooter({ text: 'MCTiers Tester Management' })
      .setTimestamp();

    await channel.send({
      content: `⚠️ Strike for tester ${user}!`,
      embeds: [embed]
    });

    let roleRemoved = false;
    if (count >= 3) {
      // Get the tester role ID from database settings (set via /testerrole), fallback to config
      const testerRoleId = await getSetting('tester_role_id') || config.roles.tester;
      if (testerRoleId) {
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (member && member.roles.cache.has(testerRoleId)) {
          await member.roles.remove(testerRoleId, 'Automatic removal: 3/3 strikes reached').catch(console.error);
          roleRemoved = true;
          
          const removalEmbed = new EmbedBuilder()
            .setTitle('🚫 Tester Status Revoked')
            .setDescription(`${user} has been stripped of tester rights as the limit of 3 strikes has been reached.`)
            .setColor(config.colors.error)
            .setTimestamp();
            
          // Diese Meldung wird nun im Strike-Channel gepostet, damit alle Administratoren/Tester es sehen können
          await channel.send({ embeds: [removalEmbed] });
        }
      }
    }

    return interaction.reply({
      content: `✅ Strike ${count}/3 has been successfully posted for tester ${user.tag} in the strike channel.${roleRemoved ? ' **The tester role was automatically removed (3/3).**' : ''}`,
      flags: MessageFlags.Ephemeral
    });
  }
};
