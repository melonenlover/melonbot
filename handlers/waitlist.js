import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } from 'discord.js';
import config from '../config.js';
import { getUserCooldown, removeUserCooldown, getSetting } from './settings.js';
import { saveWaitlistUser, getWaitlistUser } from '../db/waitlist.js';
import { addBotChannel } from './botChannels.js';

export function setupWaitlistPanel(client) {
  client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
      if (interaction.customId === 'verify_ign') {
        await handleVerifyButton(interaction);
      } else if (interaction.customId === 'enter_waitlist') {
        await handleEnterWaitlistButton(interaction);
      }
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId === 'verify_modal') {
        await handleVerifyModal(interaction, client);
      } else if (interaction.customId === 'waitlist_modal') {
        await handleWaitlistModal(interaction, client);
      }
    }
  });
}

async function handleVerifyButton(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('verify_modal')
    .setTitle('Verify Your IGN');

  const ignInput = new TextInputBuilder()
    .setCustomId('ign_input')
    .setLabel('Your Minecraft Username (IGN)')
    .setPlaceholder('Enter your Minecraft username')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(16)
    .setMinLength(3);

  const row = new ActionRowBuilder().addComponents(ignInput);
  modal.addComponents(row);

  await interaction.showModal(modal);
}

async function handleVerifyModal(interaction, client) {
  const ign = interaction.fields.getTextInputValue('ign_input').trim();
  
  if (!ign || ign.length < 3 || ign.length > 16) {
    await interaction.reply({
      content: '❌ Please enter a valid Minecraft username (3-16 characters).',
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  await saveWaitlistUser(interaction.user.id, {
    ign: ign,
    verified: true
  });

  await interaction.reply({
    content: `✅ Successfully verified as **${ign}**!\n\nYou can now click "Enter Waitlist" to apply for Tier Testing.`,
    flags: MessageFlags.Ephemeral
  });
}

async function handleEnterWaitlistButton(interaction) {
  // Check if user has the restricted role
  const restrictedRoleId = await getSetting('restricted_role_id') || config.roles.restricted;
  if (restrictedRoleId && interaction.member.roles.cache.has(restrictedRoleId)) {
    return interaction.reply({
      content: '❌ Du bist eingeschränkt (Restricted) und kannst der Waitlist nicht beitreten!',
      flags: MessageFlags.Ephemeral
    });
  }

  const userData = await getWaitlistUser(interaction.user.id);
  
  if (!userData || !userData.verified) {
    return interaction.reply({
      content: '❌ You must first verify your IGN with the "Verify" button!',
      flags: MessageFlags.Ephemeral
    });
  }

  const modal = new ModalBuilder()
    .setCustomId('waitlist_modal')
    .setTitle('Enter Waitlist');

  const serverInput = new TextInputBuilder()
    .setCustomId('server_ip')
    .setLabel('Preferred Server IP')
    .setPlaceholder('Enter your preferred testing server')
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const regionInput = new TextInputBuilder()
    .setCustomId('region')
    .setLabel('Region (EU, NA, AS/AU)')
    .setPlaceholder('EU, NA, or AS/AU')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(5);

  const row1 = new ActionRowBuilder().addComponents(serverInput);
  const row2 = new ActionRowBuilder().addComponents(regionInput);
  
  modal.addComponents(row1, row2);

  await interaction.showModal(modal);
}

async function handleWaitlistModal(interaction, client) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const userId = interaction.user.id;

  // 1. Cooldown Check (Priority)
  const cooldownEnd = await getUserCooldown(userId);
  if (cooldownEnd && cooldownEnd > Date.now()) {
    const timeRemaining = cooldownEnd - Date.now();
    const totalMinutesRemaining = Math.ceil(timeRemaining / (1000 * 60));
    const hoursRemaining = Math.floor(totalMinutesRemaining / 60);
    const minutesRemaining = totalMinutesRemaining % 60;
    
    let timeText = '';
    if (hoursRemaining > 0 && minutesRemaining > 0) {
      timeText = `${hoursRemaining} hour(s) and ${minutesRemaining} minute(s)`;
    } else if (hoursRemaining > 0) {
      timeText = `${hoursRemaining} hour(s)`;
    } else {
      timeText = `${minutesRemaining} minute(s)`;
    }
    
    await interaction.editReply({
      content: `⏱️ You are on cooldown! You can join the waitlist again in **${timeText}**.`
    });
    return;
  } else if (cooldownEnd && cooldownEnd <= Date.now()) {
    await removeUserCooldown(userId);
  }

  const serverIp = interaction.fields.getTextInputValue('server_ip');
  let region = interaction.fields.getTextInputValue('region').toUpperCase().trim();
  const gamemode = 'Crystal';
  
  const validRegions = ['EU', 'NA', 'AS/AU', 'ASAU'];
  if (!validRegions.includes(region)) {
    await interaction.editReply({
      content: '❌ Invalid region! Please use: EU, NA, or AS/AU'
    });
    return;
  }

  if (region === 'ASAU') region = 'AS/AU';

  const userData = await getWaitlistUser(interaction.user.id);
  
  if (!userData || !userData.ign) {
    await interaction.editReply({
      content: '❌ Error: You must verify your IGN first!'
    });
    return;
  }
  
  // 2. HT3+ Ticket logic (Check BEFORE adding to database waitlist)
  const member = await interaction.guild.members.fetch(interaction.user.id, { force: true });
  const roles = member.roles.cache;
  
  const tierMapping = {
    'HT3': 'LT2',
    'LT2': 'HT2',
    'LT1': 'HT1'
  };

  let currentTier = null;
  if (roles.some(r => r.name.toUpperCase().includes('HT3'))) currentTier = 'HT3';
  else if (roles.some(r => r.name.toUpperCase().includes('LT2'))) currentTier = 'LT2';
  else if (roles.some(r => r.name.toUpperCase().includes('LT1'))) currentTier = 'LT1';

  if (currentTier) {
    const nextTier = tierMapping[currentTier];
    const channelName = `${nextTier.toLowerCase()}-test-${userData.ign.toLowerCase()}`;
    
    try {
      const parentId = await getSetting('ht3_category_id') || config.channels.tickets;
      const testerRoleId = await getSetting('tester_role_id') || config.roles.tester;
      
      const permissionOverwrites = [
        { id: interaction.guild.id, deny: ['ViewChannel'] },
        { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] }
      ];
      
      if (testerRoleId) {
        permissionOverwrites.push({ id: testerRoleId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] });
      }
      
      const ticketChannel = await interaction.guild.channels.create({
        name: channelName,
        parent: parentId,
        permissionOverwrites: permissionOverwrites
      });

      await addBotChannel(ticketChannel.id);

      const ticketEmbed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎫 Tier Test Ticket')
        .setDescription(`Welcome ${interaction.user}! This is your **${nextTier}** test ticket.`)
        .addFields(
          { name: '🎮 IGN', value: userData.ign, inline: true },
          { name: '🌍 Region', value: region, inline: true },
          { name: '🖥️ Server', value: serverIp, inline: true }
        )
        .setTimestamp();

      await ticketChannel.send({ 
        content: `Hey <@&${testerRoleId}>, a new **${nextTier}** test is ready for ${interaction.user}!`,
        embeds: [ticketEmbed] 
      });

      await interaction.editReply({
        content: `✅ **HT3+ Test Ticket created!**\n\nYou have been moved to your test channel: ${ticketChannel}`
      });
      return;
    } catch (error) {
      console.error('Error creating HT3+ ticket:', error);
    }
  }

  // 3. Normal Waitlist logic
  await saveWaitlistUser(interaction.user.id, {
    ign: userData.ign,
    verified: true,
    serverIp: serverIp,
    region: region,
    gamemode: gamemode
  });

  try {
    const roleId = config.roles[region];
    if (roleId && interaction.guild) {
      const member = await interaction.guild.members.fetch(interaction.user.id, { force: true });
      const role = await interaction.guild.roles.fetch(roleId);
      
      if (role && member) {
        await member.roles.add(role);
      }
    }
  } catch (error) {
    console.error('Fehler beim Zuweisen der Rolle:', error);
  }

  await interaction.editReply({
    content: `✅ **Successfully added to the Waitlist!**\n\n🎮 **IGN:** ${userData.ign}\n🌍 **Region:** ${region}\n🎯 **Gamemode:** ${gamemode}\n🖥️ **Server:** ${serverIp}\n\nYou will be pinged when a tester of your region is available!`
  });

  const waitlistChannel = config.channels.waitlist ? await client.channels.fetch(config.channels.waitlist).catch(() => null) : null;
  if (waitlistChannel) {
    const embed = new EmbedBuilder()
      .setColor(config.colors.success)
      .setTitle('✅ New Waitlist Entry')
      .setDescription(`${interaction.user} has been added to the waitlist!`)
      .addFields(
        { name: '🎮 IGN', value: userData.ign, inline: true },
        { name: '🌍 Region', value: region, inline: true },
        { name: '🎯 Gamemode', value: gamemode, inline: true },
        { name: '🖥️ Server', value: serverIp, inline: false }
      )
      .setTimestamp();

    await waitlistChannel.send({ embeds: [embed] });
  }
}

export function createWaitlistEmbed() {
  return new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('Welcome to Melonen Tiers')
    .setDescription(
      '📋 **Evaluation Testing Waitlist** 📋\n\n' +
      'Upon applying, you will be added to a waitlist channel.\n' +
      'Here you will be pinged when a tester of your region is available.\n' +
      'If you are HT3 or higher, a high tier test will be created.\n\n' +
      '• **Region** should be the region of the server you wish to test on\n\n' +
      '• **Preferred server** should be your preferred testing server\n\n' +
      '• **Username** should be the name of the account you will be testing on\n\n' +
      '• **Gamemode** is set to **Crystal** by default.\n\n' +
      '🔴 **False or troll information will result in a denied test or punishment.**'
    );
}

export function createWaitlistButtons() {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId('verify_ign')
        .setLabel('Verify')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('enter_waitlist')
        .setLabel('Enter Waitlist')
        .setStyle(ButtonStyle.Primary)
    );
}
