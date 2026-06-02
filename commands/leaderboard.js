import { EmbedBuilder, MessageFlags } from 'discord.js';
import { getAllTimeLeaderboard, getMonthlyLeaderboard } from '../db/testerStats.js';
import config from '../config.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default {
  async execute(interaction, client) {
    await interaction.deferReply();
    
    try {
      const allTimeData = await getAllTimeLeaderboard(10);
      const monthlyData = await getMonthlyLeaderboard(10);
      
      const currentMonth = MONTH_NAMES[new Date().getMonth()];
      
      let allTimeText = '';
      if (allTimeData.length === 0) {
        allTimeText = 'No tests recorded yet.';
      } else {
        for (let i = 0; i < allTimeData.length; i++) {
          const entry = allTimeData[i];
          const testCount = parseInt(entry.test_count);
          allTimeText += `${i + 1}. <@${entry.tester_id}> — **${testCount}** test${testCount !== 1 ? 's' : ''}\n`;
        }
      }
      
      let monthlyText = '';
      if (monthlyData.length === 0) {
        monthlyText = 'No tests recorded this month.';
      } else {
        for (let i = 0; i < monthlyData.length; i++) {
          const entry = monthlyData[i];
          const testCount = parseInt(entry.test_count);
          monthlyText += `${i + 1}. <@${entry.tester_id}> — **${testCount}** test${testCount !== 1 ? 's' : ''}\n`;
        }
      }
      
      const leaderboardEmbed = new EmbedBuilder()
        .setColor(config.colors?.primary || 0x5865F2)
        .setTitle('🏆 All Time Testing Leaderboard')
        .setDescription(`${allTimeText}\n\n🥇 **${currentMonth} Testing Leaderboard**\n${monthlyText}`)
        .setTimestamp()
        .setFooter({ text: `Updates automatically after each test` });
      
      await interaction.editReply({
        embeds: [leaderboardEmbed]
      });
      
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      await interaction.editReply({
        content: '❌ Error loading leaderboard data.'
      });
    }
  }
};
