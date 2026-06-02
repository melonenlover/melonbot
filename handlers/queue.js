import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import config from '../config.js';
import { getUserCooldown, removeUserCooldown, getSetting } from './settings.js';
import { db } from '../db/index.js';
import { activeQueues } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export const queues = new Map();
export const closedQueues = new Map();

let updateInterval = null;

async function saveQueueToDb(messageId, queueData) {
  if (!db) return;
  try {
    await db.insert(activeQueues).values({
      messageId: messageId,
      channelId: queueData.channelId,
      isOpen: queueData.isOpen,
      queueData: JSON.stringify(queueData.queue),
      activeTesters: JSON.stringify(queueData.activeTesters || []),
      updatedAt: new Date()
    }).onConflictDoUpdate({
      target: activeQueues.messageId,
      set: {
        isOpen: queueData.isOpen,
        queueData: JSON.stringify(queueData.queue),
        activeTesters: JSON.stringify(queueData.activeTesters || []),
        updatedAt: new Date()
      }
    });
  } catch (error) {
    console.error(`Error saving queue ${messageId} to DB:`, error);
  }
}

export async function removeQueueFromDb(messageId) {
  if (!db) return;
  try {
    await db.delete(activeQueues).where(eq(activeQueues.messageId, messageId));
  } catch (error) {
    console.error(`Error removing queue ${messageId} from DB:`, error);
  }
}

export async function loadQueuesFromDb(client) {
  if (!db) return;
  try {
    const savedQueues = await db.select().from(activeQueues);
    console.log(`📊 Loading ${savedQueues.length} queues from database...`);
    
    for (const saved of savedQueues) {
      queues.set(saved.messageId, {
        messageId: saved.messageId,
        channelId: saved.channelId,
        isOpen: saved.isOpen,
        queue: JSON.parse(saved.queueData),
        activeTesters: JSON.parse(saved.activeTesters)
      });
    }
    
    if (queues.size > 0) {
      startQueueUpdater(client);
    }
  } catch (error) {
    console.error('Error loading queues from DB:', error);
  }
}

function isUserInActiveTest(userId) {
  for (const [messageId, queueData] of queues.entries()) {
    if (queueData.activeTesters && queueData.activeTesters.includes(userId)) {
      return true;
    }
  }
  return false;
}

function getQueueByMessageId(messageId) {
  return queues.get(messageId);
}

function getQueueByChannelId(channelId) {
  for (const [messageId, queueData] of queues.entries()) {
    if (queueData.channelId === channelId && queueData.isOpen) {
      return queueData;
    }
  }
  return null;
}

export function setupQueuePanel(client) {
  client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
      if (interaction.customId === 'join_queue') {
        await handleJoinQueue(interaction, client);
      } else if (interaction.customId === 'leave_queue') {
        await handleLeaveQueue(interaction, client);
      }
    }
  });
}

export function startQueueUpdater(client) {
  if (updateInterval) {
    clearInterval(updateInterval);
  }

  updateInterval = setInterval(async () => {
    if (queues.size === 0) {
      clearInterval(updateInterval);
      updateInterval = null;
      console.log('✅ Queue updater stopped - no active queues');
      return;
    }

    for (const [messageId, queueData] of queues.entries()) {
      if (queueData.isOpen) {
        try {
          const channel = await client.channels.fetch(queueData.channelId).catch(() => null);
          if (!channel) {
            console.log(`Channel ${queueData.channelId} not found, removing queue ${messageId}`);
            queues.delete(messageId);
            await removeQueueFromDb(messageId);
            continue;
          }

          const message = await channel.messages.fetch(messageId).catch(() => null);
          if (!message) {
            console.log(`Queue message ${messageId} not found, removing from active queues`);
            queues.delete(messageId);
            await removeQueueFromDb(messageId);
            continue;
          }
          
          const embed = createQueueEmbed(queueData);
          const buttons = createQueueButtons();
          
          await message.edit({ embeds: [embed], components: [buttons] }).catch(err => {
            console.error(`Failed to update queue message ${messageId}:`, err.message);
            if (err.code === 10008 || err.code === 50001) {
              queues.delete(messageId);
              removeQueueFromDb(messageId);
              console.log(`Removed invalid queue ${messageId}`);
            }
          });
        } catch (error) {
          console.error(`Error in queue updater for message ${messageId}:`, error.message);
          if (error.code === 10008 || error.code === 50001 || error.code === 10003) {
            queues.delete(messageId);
            removeQueueFromDb(messageId);
            console.log(`Removed queue ${messageId} due to error: ${error.code}`);
          }
        }
      }
    }
  }, config.queueUpdateInterval);
  
  console.log('✅ Queue updater started');
}

async function handleJoinQueue(interaction, client) {
  const userId = interaction.user.id;
  const messageId = interaction.message.id;
  const queueData = getQueueByMessageId(messageId);
  
  if (!queueData) {
    await interaction.reply({
      content: '❌ This queue no longer exists!',
      flags: MessageFlags.Ephemeral
    });
    return;
  }
  
  if (!queueData.isOpen) {
    await interaction.reply({
      content: '🔒 The queue is currently closed! Please wait until a tester opens it.',
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  const cooldownEnd = await getUserCooldown(userId);
  if (cooldownEnd && cooldownEnd > Date.now()) {
    const remainingTime = Math.ceil((cooldownEnd - Date.now()) / 60000);
    await interaction.reply({
      content: `⏱️ You are on cooldown! Please wait **${remainingTime} minute(s)** before joining the queue again.`,
      flags: MessageFlags.Ephemeral
    });
    return;
  } else if (cooldownEnd && cooldownEnd <= Date.now()) {
    await removeUserCooldown(userId);
  }
  
  if (queueData.queue.some(user => user.id === userId)) {
    await interaction.reply({
      content: '⚠️ You are already in this queue!',
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  if (isUserInActiveTest(userId)) {
    await interaction.reply({
      content: '⚠️ You are already in an active test!',
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  queueData.queue.push({
    id: userId,
    username: interaction.user.username,
    displayName: interaction.user.displayName,
    joinedAt: Date.now()
  });

  await saveQueueToDb(messageId, queueData);

  await interaction.reply({
    content: `✅ You have been added to the queue! Position: **${queueData.queue.length}**`,
    flags: MessageFlags.Ephemeral
  });

  // Send Queue Alert
  try {
    const alertChannelId = await getSetting('queue_alert_channel_id');
    if (alertChannelId) {
      const alertChannel = await client.channels.fetch(alertChannelId).catch(() => null);
      if (alertChannel) {
        const region = queueData.channelId === config.channels.queueEU ? 'EU' : 
                       queueData.channelId === config.channels.queueNA ? 'NA' : 
                       queueData.channelId === config.channels.queueAS ? 'AS/AU' : 'Unknown';
        
        const now = new Date();
        const formattedDate = now.toLocaleString('de-DE', { 
          day: '2-digit', 
          month: '2-digit', 
          year: 'numeric', 
          hour: '2-digit', 
          minute: '2-digit' 
        });

        const alertEmbed = new EmbedBuilder()
          .setColor(0x57F287) // Green
          .setTitle('Queue Alert')
          .setDescription(`A user (<@${userId}>) has joined the **${region}** queue!`)
          .setFooter({ text: formattedDate });

        await alertChannel.send({ 
          content: queueData.activeTesters && queueData.activeTesters.length > 0 ? queueData.activeTesters.map(id => `<@${id}>`).join(' ') : ``,
          embeds: [alertEmbed] 
        });
      }
    }
  } catch (alertError) {
    console.error('Fehler beim Senden des Queue-Alerts:', alertError);
  }

  // Ping active testers if queue is large enough
  if (queueData.queue.length >= 4) {
    try {
      const activeTesters = queueData.activeTesters || [];
      if (activeTesters.length > 0) {
        const pingContent = activeTesters.map(id => `<@${id}>`).join(' ') + ' - The queue now has ' + queueData.queue.length + ' players!';
        const channel = await client.channels.fetch(queueData.channelId).catch(() => null);
        if (channel) {
          await channel.send(pingContent);
        }
      }
    } catch (pingError) {
      console.error('Error pinging testers:', pingError);
    }
  }

  await updateQueueMessage(messageId, client);
}

async function handleLeaveQueue(interaction, client) {
  const userId = interaction.user.id;
  const messageId = interaction.message.id;
  const queueData = getQueueByMessageId(messageId);
  
  if (!queueData) {
    await interaction.reply({
      content: '❌ This queue no longer exists!',
      flags: MessageFlags.Ephemeral
    });
    return;
  }
  
  const index = queueData.queue.findIndex(user => user.id === userId);
  
  if (index === -1) {
    await interaction.reply({
      content: '⚠️ You are not in this queue!',
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  queueData.queue.splice(index, 1);

  await saveQueueToDb(messageId, queueData);

  await interaction.reply({
    content: '✅ You have been removed from the queue!',
    flags: MessageFlags.Ephemeral
  });

  await updateQueueMessage(messageId, client);
}

async function updateQueueMessage(messageId, client) {
  const queueData = getQueueByMessageId(messageId);
  if (!queueData) {
    console.log(`Queue data not found for message ${messageId}`);
    return;
  }

  try {
    const channel = await client.channels.fetch(queueData.channelId).catch(() => null);
    if (!channel) {
      console.error(`Channel ${queueData.channelId} not found`);
      queues.delete(messageId);
      await removeQueueFromDb(messageId);
      return;
    }

    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (!message) {
      console.error(`Message ${messageId} not found`);
      queues.delete(messageId);
      await removeQueueFromDb(messageId);
      return;
    }
    
    const embed = createQueueEmbed(queueData);
    const buttons = createQueueButtons();
    
    await message.edit({ embeds: [embed], components: [buttons] });
  } catch (error) {
    console.error(`Error updating queue message ${messageId}:`, error.message);
    if (error.code === 10008 || error.code === 50001 || error.code === 10003) {
      queues.delete(messageId);
      await removeQueueFromDb(messageId);
      console.log(`Removed invalid queue ${messageId}`);
    }
  }
}

export function createQueueEmbed(queueData) {
  const statusEmoji = queueData.isOpen ? '🟢' : '🔴';
  const statusText = queueData.isOpen ? 'Open' : 'Closed';
  
  const embed = new EmbedBuilder()
    .setColor(queueData.isOpen ? config.colors.primary : config.colors.error)
    .setTitle(`${statusEmoji} Tester Available! - Queue ${statusText}`)
    .setDescription(
      '⏱️ Queue updates in real-time every 10 seconds.\n' +
      'Click leave if you want to leave the queue or be removed.' +
      (queueData.isOpen ? '' : '\n\n🔒 **Queue is currently closed.**')
    );

  if (queueData.queue.length === 0) {
    embed.addFields({ name: 'Queue:', value: 'The queue is empty.' });
  } else {
    const queueList = queueData.queue
      .map((user, index) => `${index + 1}. <@${user.id}>`)
      .join('\n');
    embed.addFields({ name: 'Queue:', value: queueList });
  }

  const activeTesters = queueData.activeTesters || [];
  if (activeTesters.length === 0) {
    embed.addFields({ name: 'Active Testers:', value: 'No active testers.' });
  } else {
    const testerList = activeTesters
      .map((userId, index) => `${index + 1}. <@${userId}>`)
      .join('\n');
    embed.addFields({ name: 'Active Testers:', value: testerList });
  }

  return embed;
}

export function createClosedQueueEmbed() {
  const now = new Date();
  const formattedDate = now.toLocaleString('en-GB', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  const embed = new EmbedBuilder()
    .setColor(0x2B2D31)
    .setTitle('Queue Closed')
    .setDescription('This queue is no longer taking entries.')
    .setFooter({ text: formattedDate });

  return embed;
}

export function createQueueButtons() {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId('join_queue')
        .setLabel('Join the queue')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('leave_queue')
        .setLabel('Leave')
        .setStyle(ButtonStyle.Secondary)
    );
}

export function pullFromQueue(channelId) {
  const queueData = getQueueByChannelId(channelId);
  
  if (!queueData || queueData.queue.length === 0) {
    return null;
  }

  // Prevent multiple simultaneous pulls if possible
  if (queueData.isPulling) return null;
  queueData.isPulling = true;

  try {
    const user = queueData.queue.shift();
    saveQueueToDb(queueData.messageId, queueData);
    return user;
  } finally {
    queueData.isPulling = false;
  }
}

export function removeFromActiveTesters(userId) {
  for (const [messageId, queueData] of queues.entries()) {
    if (queueData.activeTesters && queueData.activeTesters.includes(userId)) {
      const index = queueData.activeTesters.indexOf(userId);
      queueData.activeTesters.splice(index, 1);
      saveQueueToDb(messageId, queueData);
    }
  }
}

export function addToActiveTesters(channelId, userId) {
  const queueData = getQueueByChannelId(channelId);
  if (!queueData) {
    return false;
  }
  
  if (!queueData.activeTesters) {
    queueData.activeTesters = [];
  }
  
  if (!queueData.activeTesters.includes(userId)) {
    queueData.activeTesters.push(userId);
    saveQueueToDb(queueData.messageId, queueData);
    return true;
  }
  
  return false;
}

export function removeFromActiveTestersByChannel(channelId, userId) {
  const queueData = getQueueByChannelId(channelId);
  if (!queueData || !queueData.activeTesters) {
    return false;
  }
  
  const index = queueData.activeTesters.indexOf(userId);
  if (index !== -1) {
    queueData.activeTesters.splice(index, 1);
    saveQueueToDb(queueData.messageId, queueData);
    return true;
  }
  
  return false;
}

export function isActiveTester(channelId, userId) {
  const queueData = getQueueByChannelId(channelId);
  if (!queueData || !queueData.activeTesters) {
    return false;
  }
  
  return queueData.activeTesters.includes(userId);
}

export async function updateQueuePanel(client, channelId = null) {
  if (channelId) {
    const queueData = getQueueByChannelId(channelId);
    if (queueData) {
      for (const [messageId, data] of queues.entries()) {
        if (data.channelId === channelId && data.isOpen) {
          try {
            const channel = await client.channels.fetch(data.channelId).catch(() => null);
            if (!channel) {
              queues.delete(messageId);
              continue;
            }

            const message = await channel.messages.fetch(messageId).catch(() => null);
            if (!message) {
              queues.delete(messageId);
              await removeQueueFromDb(messageId);
              continue;
            }
            
            const embed = createQueueEmbed(data);
            const buttons = createQueueButtons();
            await message.edit({ embeds: [embed], components: [buttons] });
          } catch (error) {
            console.error(`Error updating queue panel ${messageId}:`, error.message);
            if (error.code === 10008 || error.code === 50001 || error.code === 10003) {
              queues.delete(messageId);
            }
          }
        }
      }
    }
  } else {
    for (const [messageId, queueData] of queues.entries()) {
      if (queueData.isOpen) {
        try {
          const channel = await client.channels.fetch(queueData.channelId).catch(() => null);
          if (!channel) {
            queues.delete(messageId);
            continue;
          }

          const message = await channel.messages.fetch(messageId).catch(() => null);
          if (!message) {
            queues.delete(messageId);
            await removeQueueFromDb(messageId);
            continue;
          }
          
          const embed = createQueueEmbed(queueData);
          const buttons = createQueueButtons();
          await message.edit({ embeds: [embed], components: [buttons] });
        } catch (error) {
          console.error(`Error updating queue panel ${messageId}:`, error.message);
          if (error.code === 10008 || error.code === 50001 || error.code === 10003) {
            queues.delete(messageId);
          }
        }
      }
    }
  }
}
