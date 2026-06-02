import { EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getWaitlistUser } from '../db/waitlist.js';
import { removeFromActiveTesters } from '../handlers/queue.js';
import { getSetting, getAllCooldownRoles, setUserCooldown } from '../handlers/settings.js';
import { savePlayerRank, extractRankFromRoleName, getPlayerRanks } from '../db/playerRanks.js';
import { isBotChannel, removeBotChannel } from '../handlers/botChannels.js';
import { recordTest } from '../db/testerStats.js';
import { updateLeaderboard } from '../handlers/leaderboard.js';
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

    const testUser = interaction.options.getUser('user');
    const userId = testUser?.id;
    const earnedRank = interaction.options.getRole('earned_rank');
    
    // Safety check: Prevent giving administrative roles or unauthorized roles
    const allowedRoles = await getSetting('allowed_result_roles');
    if (allowedRoles) {
      const allowedRolesList = allowedRoles.split(',');
      if (!allowedRolesList.includes(earnedRank.id)) {
        await interaction.reply({
          content: '❌ This role is not allowed to be assigned via this command!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }
    } else {
      // Default: Only allow roles that contain "HT" or "LT" (typical Minecraft tiers)
      const roleName = earnedRank.name.toUpperCase();
      if (!roleName.includes('HT') && !roleName.includes('LT')) {
        await interaction.reply({
          content: '❌ You can only assign Tier roles (HT/LT) using this command!',
          flags: MessageFlags.Ephemeral
        });
        return;
      }
    }
    
    if (!userId) {
      await interaction.reply({
        content: '❌ Please specify a user!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply();
    }

    const testUserMember = await interaction.guild.members.fetch(userId, { force: true });
    const userData = await getWaitlistUser(userId) || {};
    const ign = userData.ign || testUser.username;
    const region = userData.region || 'Unknown';
    const gamemode = userData.gamemode || 'Crystal';

    let previousRank = null;
    const userRanks = await getPlayerRanks(userId);
    const normalizedGamemode = gamemode.charAt(0).toUpperCase() + gamemode.slice(1).toLowerCase();
    const currentRankData = userRanks.find(r => r.gamemode === normalizedGamemode);
    
    if (currentRankData) {
      const guildRoles = await interaction.guild.roles.fetch();
      previousRank = guildRoles.find(r => r.name.toUpperCase().includes(currentRankData.rank_name.toUpperCase()));
    }

    removeFromActiveTesters(userId);

    const rankName = extractRankFromRoleName(earnedRank.name);
    if (rankName) {
      try {
        await savePlayerRank({
          discordId: userId,
          minecraftName: ign,
          minecraftUuid: null,
          gamemode: gamemode,
          rankName: rankName,
          region: region
        });
        console.log(`Saved rank ${rankName} for ${ign} in ${gamemode}`);
      } catch (error) {
        console.error('Error saving player rank to database:', error);
      }
    } else {
      console.log(`Could not extract rank from role name: ${earnedRank.name}`);
    }

    // Assign the earned rank role to the user
    try {
      await testUserMember.roles.add(earnedRank.id);
      console.log(`Added role ${earnedRank.name} to ${testUser.username}`);
      
      // Remove the previous rank role if it exists and is different from earned
      if (previousRank && previousRank.id !== earnedRank.id) {
        await testUserMember.roles.remove(previousRank.id);
        console.log(`Removed previous role ${previousRank.name} from ${testUser.username}`);
      }
    } catch (roleError) {
      console.error('Error assigning/removing rank roles:', roleError);
    }

    // Remove the Pass Eval role if the user earned HT3
    const passRoleId = config.roles.pass;
    if (earnedRank.name.toLowerCase().includes('ht3')) {
      try {
        const testUserMember = await interaction.guild.members.fetch(userId).catch(() => null);
        if (testUserMember && passRoleId && testUserMember.roles.cache.has(passRoleId)) {
          await testUserMember.roles.remove(passRoleId);
          console.log(`Removed Pass Eval role from ${testUser.username} as they earned HT3`);
        }
      } catch (roleErr) {
        console.error('Error removing Pass Eval role in result command:', roleErr);
      }
    }

    const mcSkinUrl = `https://mc-heads.net/avatar/${encodeURIComponent(ign)}/128`;

    const resultEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`Tier Test Results 🏆`)
      .setThumbnail(mcSkinUrl)
      .addFields(
        { name: 'IGN', value: ign, inline: false },
        { name: 'Region', value: region, inline: false },
        { name: 'Gamemode', value: gamemode, inline: false },
        { name: 'Current Rank', value: previousRank ? `<@&${previousRank.id}>` : 'None', inline: false },
        { name: 'Earned Rank', value: `<@&${earnedRank.id}>`, inline: false },
        { name: 'Tester', value: `<@${interaction.user.id}>`, inline: false }
      )
      .setTimestamp()
      .setFooter({ text: new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) });

    const resultsChannelId = await getSetting('results_channel_id') || config.channels.results;
    
    if (resultsChannelId) {
      try {
        const resultsChannel = await client.channels.fetch(resultsChannelId);
        const resultMessage = await resultsChannel.send({ content: `<@${userId}>`, embeds: [resultEmbed] });
        
        // Add reactions to the result message
        const emojis = ['👑', '🥳', '😱', '😭', '😂', '💀'];
        for (const emoji of emojis) {
          try {
            await resultMessage.react(emoji);
          } catch (reactErr) {
            console.error(`Error adding reaction ${emoji}:`, reactErr);
          }
        }
        
        await interaction.editReply({
          content: `✅ Test result has been successfully posted in <#${resultsChannelId}>!`,
          embeds: []
        });
      } catch (error) {
        console.error('Error sending result to results channel:', error);
        await interaction.editReply({
          content: '❌ Error sending result. Please configure the results channel with `/setup type:results`',
          embeds: [resultEmbed]
        });
      }
    } else {
      await interaction.editReply({
        content: '⚠️ No results channel configured! Please use `/setup type:results channel:#channel` to set a channel.',
        embeds: [resultEmbed]
      });
    }

    try {
      const allRegionRoles = [
        config.roles.EU,
        config.roles.NA,
        config.roles['AS/AU']
      ].filter(roleId => roleId);

      for (const roleId of allRegionRoles) {
        if (testUserMember.roles.cache.has(roleId)) {
          await testUserMember.roles.remove(roleId);
        }
      }
    } catch (error) {
      console.error('Error removing waitlist roles:', error);
    }

    const user = await client.users.fetch(userId).catch(() => null);
    if (user) {
      await user.send({
        content: `🏆 **Your Tier Test has been completed!**\n\n📊 **Previous Rank:** ${previousRank ? `<@&${previousRank.id}>` : 'None'}\n🎉 **Earned Rank:** <@&${earnedRank.id}>\n👤 **Tester:** <@${interaction.user.id}>\n\nCongratulations! You can now join the queue again.`
      }).catch(error => {
        console.log(`Could not send DM to ${user.username}:`, error.message);
      });
    }

    // Record the test for the leaderboard
    try {
      if (interaction.user.id !== userId) {
        await recordTest(interaction.user.id, userId);
        await updateLeaderboard(client);
        
        // Apply cooldown to the tested user
        const memberRoles = testUserMember.roles.cache.map(r => r.id);
        const cooldownRoles = await getAllCooldownRoles();
        let minCooldownMinutes = Infinity;

        for (const roleId of memberRoles) {
          const duration = cooldownRoles.get(roleId);
          if (duration && duration > 0 && duration < minCooldownMinutes) {
            minCooldownMinutes = duration;
          }
        }

        if (minCooldownMinutes !== Infinity) {
          const cooldownEnd = Date.now() + (minCooldownMinutes * 60 * 1000);
          await setUserCooldown(userId, cooldownEnd);
          console.log(`Applied ${minCooldownMinutes}m cooldown to ${testUser.username}`);
        }
      } else {
        console.log(`Skipped leaderboard recording for self-test by ${interaction.user.username}`);
      }
    } catch (error) {
      console.error('Error recording test or setting cooldown:', error);
    }

    const channelId = interaction.channel.id;
    const canDelete = await isBotChannel(channelId);
    
    if (canDelete) {
      setTimeout(async () => {
        try {
          await removeBotChannel(channelId);
          await interaction.channel.delete('Tier test completed');
        } catch (error) {
          console.error('Error deleting channel:', error);
        }
      }, 5000);
    }
  }
};
