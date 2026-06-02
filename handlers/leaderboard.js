import { EmbedBuilder } from 'discord.js';
import { getAllTimeLeaderboard, getMonthlyLeaderboard } from '../db/testerStats.js';
import { getSetting, setSetting } from './settings.js';
import config from '../config.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export async function createLeaderboardEmbed() {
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
  
  return new EmbedBuilder()
    .setColor(config.colors?.primary || 0x5865F2)
    .setTitle('🏆 All Time Testing Leaderboard')
    .setDescription(`${allTimeText}\n\n🥇 **${currentMonth} Testing Leaderboard**\n${monthlyText}`)
    .setTimestamp()
    .setFooter({ text: `Updates automatically after each test` });
}

export async function setupLeaderboardPanel(client, channelId, messageId) {
  if (channelId && messageId) {
    await setSetting('leaderboard_channel_id', channelId);
    await setSetting('leaderboard_message_id', messageId);
  }
}

export async function updateLeaderboard(client) {
  try {
    const channelId = await getSetting('leaderboard_channel_id');
    const messageId = await getSetting('leaderboard_message_id');
    
    if (!channelId || !messageId) return;
    
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel) return;
    
    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (!message) return;
    
    const embed = await createLeaderboardEmbed();
    await message.edit({ embeds: [embed] });
  } catch (error) {
    console.error('Error updating leaderboard panel:', error);
  }
}
