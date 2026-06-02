import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getSetting } from '../handlers/settings.js';
import { isBotChannel } from '../handlers/botChannels.js';
import config from '../config.js';
import { savePlayerRankToWebsite } from '../db/websiteDb.js';
import { getRankPoints } from '../db/playerRanks.js';
import { getWaitlistUser } from '../db/waitlist.js';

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

    const channelId = interaction.channel.id;
    const canUse = await isBotChannel(channelId);
    
    if (!canUse) {
      await interaction.reply({
        content: '❌ This command can only be used in Tier Test channels created by the bot!',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    const targetUser = interaction.options.getMember('user');

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const pulledUsername = targetUser.user.username;
      
      // Get role IDs
      const passRoleId = await getSetting('pass_role_id') || config.roles.pass;
      
      let roleMessage = '';
      
      if (passRoleId) {
        try {
          // Identify and remove old tier roles (HT1-6, LT1-6, Tier 1-6 etc.)
          const tierRolePattern = /^(HT[1-6]|LT[1-6]|Tier\s*[1-6])$/i;
          const rolesToRemove = targetUser.roles.cache.filter(role => tierRolePattern.test(role.name));
          
          if (rolesToRemove.size > 0) {
            await targetUser.roles.remove(rolesToRemove);
            const removedNames = rolesToRemove.map(r => r.name).join(', ');
            roleMessage += `\n🗑️ Removed old tier roles: **${removedNames}**`;
          }

          // Add the new pass role
          await targetUser.roles.add(passRoleId);
          roleMessage += `\n✅ Added role <@&${passRoleId}> to **${pulledUsername}**!`;

          // Database Logging for LT3
          try {
            const waitlistData = await getWaitlistUser(targetUser.id);
            const rankName = 'LT3';
            const rankPoints = getRankPoints(rankName);
            const gamemode = waitlistData?.gamemode || 'Unknown';
            const minecraftName = waitlistData?.ign || pulledUsername;

            await savePlayerRankToWebsite({
              discordId: targetUser.id,
              minecraftName: minecraftName,
              gamemode: gamemode,
              rankName: rankName,
              rankPoints: rankPoints,
              testerId: interaction.user.id
            });
            roleMessage += `\n📊 Logged **${rankName}** to website database (${gamemode})`;
          } catch (dbError) {
            console.error('Error logging to website database:', dbError);
            roleMessage += `\n⚠️ Could not log to website database`;
          }

        } catch (roleError) {
          console.error('Error updating roles:', roleError);
          roleMessage += `\n⚠️ Could not update roles (check bot permissions)`;
        }
      }

      const newChannelName = `ht3-test-${pulledUsername.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
      
      await interaction.channel.setName(newChannelName);
      
      const ht3CategoryId = await getSetting('ht3_category_id');
      let movedMessage = '';
      
      if (ht3CategoryId) {
        try {
          await interaction.channel.setParent(ht3CategoryId, { lockPermissions: false });
          movedMessage = `\n📁 Moved to HT3 category!`;
        } catch (moveError) {
          console.error('Error moving channel to category:', moveError);
          movedMessage = `\n⚠️ Could not move to HT3 category (check bot permissions)`;
        }
      }
      
      await interaction.editReply({
        content: `✅ Channel renamed to **${newChannelName}**!${movedMessage}${roleMessage}`
      });

    } catch (error) {
      console.error('Error in passeval command:', error);
      await interaction.editReply({
        content: '❌ Error processing the command!'
      });
    }
  }
};
