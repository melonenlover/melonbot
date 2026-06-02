import { PermissionFlagsBits, EmbedBuilder, MessageFlags } from 'discord.js';
import { createWaitlistEmbed, createWaitlistButtons } from '../handlers/waitlist.js';
import { createQueueEmbed, createQueueButtons, queues } from '../handlers/queue.js';
import { createLoaEmbed, createLoaButtons } from '../handlers/loa.js';
import { createLeaderboardEmbed, setupLeaderboardPanel } from '../handlers/leaderboard.js';
import { setSetting, getSetting } from '../handlers/settings.js';
import config from '../config.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ You need administrator permissions to use this command!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const type = interaction.options.getString('type');

    if (type === 'waitlist') {
      const embed = createWaitlistEmbed();
      const buttons = createWaitlistButtons();

      await interaction.reply({
        content: '✅ Creating Waitlist Panel...',
        flags: MessageFlags.Ephemeral
      });

      await interaction.channel.send({
        embeds: [embed],
        components: [buttons]
      });

      await interaction.followUp({
        content: '✅ Waitlist Panel has been successfully created!',
        flags: MessageFlags.Ephemeral
      });

    } else if (type === 'queue') {
      const newQueueData = {
        queue: [],
        channelId: interaction.channel.id,
        isOpen: true
      };

      const embed = createQueueEmbed(newQueueData);
      const buttons = createQueueButtons();

      await interaction.reply({
        content: '✅ Creating Queue Panel...',
        flags: MessageFlags.Ephemeral
      });

      const message = await interaction.channel.send({
        embeds: [embed],
        components: [buttons]
      });

      newQueueData.messageId = message.id;
      queues.set(message.id, newQueueData);

      await interaction.followUp({
        content: '✅ Queue Panel has been successfully created!\n\nThe panel will update automatically every second.',
        flags: MessageFlags.Ephemeral
      });
      
    } else if (type === 'results') {
      const channel = interaction.options.getChannel('channel');
      
      if (!channel || !channel.isTextBased()) {
        await interaction.reply({
          content: '❌ Please select a valid text channel!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('results_channel_id', channel.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Results Channel Configured')
          .setDescription(`All Tier Test results will now be posted in <#${channel.id}>.`)
          .addFields(
            { name: '📍 Channel', value: `<#${channel.id}>`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'ht3') {
      const channel = interaction.options.getChannel('channel');
      
      // Category channel type is 4
      if (!channel || channel.type !== 4) {
        await interaction.reply({
          content: '❌ Please select a valid category! (Categories are folders for channels)',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('ht3_category_id', channel.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ HT3 Category Configured')
          .setDescription(`Channels will be moved to **${channel.name}** when using /passeval.`)
          .addFields(
            { name: '📁 Category', value: channel.name, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'restricted_channel') {
      const channel = interaction.options.getChannel('channel');
      
      if (!channel || !channel.isTextBased()) {
        await interaction.reply({
          content: '❌ Please select a valid text channel!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('restricted_channel_id', channel.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Restricted Channel Configured')
          .setDescription(`Restriction logs will now be posted in <#${channel.id}>.`)
          .addFields(
            { name: '📍 Channel', value: `<#${channel.id}>`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'restricted_role') {
      const role = interaction.options.getRole('role');
      
      if (!role) {
        await interaction.reply({
          content: '❌ Please select a valid role!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('restricted_role_id', role.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Restricted Role Configured')
          .setDescription(`Users restricted via /restrict will receive the role ${role}.`)
          .addFields(
            { name: '🛡️ Role', value: `${role.name} (${role.id})`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'pass_role') {
      const role = interaction.options.getRole('role');
      
      if (!role) {
        await interaction.reply({
          content: '❌ Please select a valid role!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('pass_role_id', role.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Pass Role Configured')
          .setDescription(`Users who pass their evaluation via /passeval will receive the role ${role}.`)
          .addFields(
            { name: '🛡️ Role', value: `${role.name} (${role.id})`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'loa') {
      const embed = createLoaEmbed();
      const buttons = createLoaButtons();

      await interaction.reply({
        content: '✅ Creating LOA Panel...',
        flags: MessageFlags.Ephemeral
      });

      await interaction.channel.send({
        embeds: [embed],
        components: [buttons]
      });

      await interaction.followUp({
        content: '✅ LOA Panel has been successfully created!',
        flags: MessageFlags.Ephemeral
      });

    } else if (type === 'strike_role') {
      const role = interaction.options.getRole('role');
      
      if (!role) {
        await interaction.reply({
          content: '❌ Please select a valid role!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const currentRoles = await getSetting('strike_command_role_ids');
      let rolesList = currentRoles ? JSON.parse(currentRoles) : [];
      
      if (!rolesList.includes(role.id)) {
        rolesList.push(role.id);
        const success = await setSetting('strike_command_role_ids', JSON.stringify(rolesList));
        
        if (success) {
          const confirmEmbed = new EmbedBuilder()
            .setColor(config.colors.success)
            .setTitle('✅ Strike Command Role Added')
            .setDescription(`Users with the role ${role} can now also use the /strike command.`)
            .addFields(
              { name: '🛡️ Role Added', value: `${role.name} (${role.id})`, inline: true },
              { name: '📊 Total Roles', value: `${rolesList.length}`, inline: true },
              { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
            )
            .setTimestamp();

          await interaction.editReply({
            embeds: [confirmEmbed]
          });
        } else {
          await interaction.editReply({
            content: '❌ Error saving setting. Please try again.'
          });
        }
      } else {
        await interaction.editReply({
          content: `ℹ️ Die Rolle ${role.name} hat bereits Berechtigungen für den Strike-Command.`
        });
      }
    } else if (type === 'leaderboard_panel') {
      const embed = await createLeaderboardEmbed();

      await interaction.reply({
        content: '✅ Creating Leaderboard Panel...',
        flags: MessageFlags.Ephemeral
      });

      const message = await interaction.channel.send({
        embeds: [embed]
      });

      await setupLeaderboardPanel(client, message.channel.id, message.id);

      await interaction.followUp({
        content: '✅ Leaderboard Panel has been successfully created!\n\nIt will update automatically after each test.',
        flags: MessageFlags.Ephemeral
      });
    } else if (type === 'queue_alert_channel') {
      const channel = interaction.options.getChannel('channel');
      
      if (!channel || !channel.isTextBased()) {
        await interaction.reply({
          content: '❌ Please select a valid text channel!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const success = await setSetting('queue_alert_channel_id', channel.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Queue Alert Channel Configured')
          .setDescription(`Queue alerts will now be posted in <#${channel.id}>.`)
          .addFields(
            { name: '📍 Channel', value: `<#${channel.id}>`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    } else if (type === 'console') {
      const channel = interaction.options.getChannel('channel');
      
      if (!channel || !channel.isTextBased()) {
        await interaction.reply({
          content: '❌ Please select a valid text channel!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const { setConsoleChannel } = await import('../handlers/console.js');
      const success = await setConsoleChannel(interaction.guildId, channel.id);
      
      if (success) {
        const confirmEmbed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('✅ Bot Console Configured')
          .setDescription(`Status updates will now be posted in <#${channel.id}>.`)
          .addFields(
            { name: '📍 Channel', value: `<#${channel.id}>`, inline: true },
            { name: '🔧 Configured by', value: `<@${interaction.user.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({
          embeds: [confirmEmbed]
        });
      } else {
        await interaction.editReply({
          content: '❌ Error saving setting. Please try again.'
        });
      }
    }
  }
};
