import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import config from '../config.js';

const LOA_PREFIX = 'LOA| ';

export function setupLoaPanel(client) {
  client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
      if (interaction.customId === 'set_loa_status') {
        await handleSetLoaStatus(interaction);
      } else if (interaction.customId === 'remove_loa_status') {
        await handleRemoveLoaStatus(interaction);
      }
    }
  });
}

async function handleSetLoaStatus(interaction) {
  try {
    const member = interaction.member;
    const currentNickname = member.nickname || member.user.displayName;
    
    if (currentNickname.startsWith(LOA_PREFIX)) {
      await interaction.reply({
        content: '⚠️ Du hast bereits den LOA Status! Dein Nickname beginnt bereits mit "LOA| ".',
        flags: MessageFlags.Ephemeral
      });
      return;
    }
    
    const newNickname = `${LOA_PREFIX}${currentNickname}`;
    
    if (newNickname.length > 32) {
      const truncatedOriginal = currentNickname.substring(0, 32 - LOA_PREFIX.length);
      const truncatedNickname = `${LOA_PREFIX}${truncatedOriginal}`;
      
      try {
        await member.setNickname(truncatedNickname);
        await interaction.reply({
          content: `✅ LOA Status wurde gesetzt!\n\nDein Nickname wurde zu **${truncatedNickname}** geändert.\n*(Name wurde gekürzt da er zu lang war)*`,
          flags: MessageFlags.Ephemeral
        });
      } catch (error) {
        await handleNicknameError(interaction, error);
      }
      return;
    }
    
    try {
      await member.setNickname(newNickname);
      await interaction.reply({
        content: `✅ LOA Status wurde gesetzt!\n\nDein Nickname wurde zu **${newNickname}** geändert.\nDas Team weiß jetzt, dass du vorübergehend nicht verfügbar bist.`,
        flags: MessageFlags.Ephemeral
      });
    } catch (error) {
      await handleNicknameError(interaction, error);
    }
  } catch (error) {
    console.error('Error setting LOA status:', error);
    await interaction.reply({
      content: '❌ Es gab einen Fehler beim Setzen des LOA Status.',
      flags: MessageFlags.Ephemeral
    });
  }
}

async function handleRemoveLoaStatus(interaction) {
  try {
    const member = interaction.member;
    const currentNickname = member.nickname || member.user.displayName;
    
    if (!currentNickname.startsWith(LOA_PREFIX)) {
      await interaction.reply({
        content: '⚠️ Du hast keinen LOA Status! Dein Nickname beginnt nicht mit "LOA| ".',
        flags: MessageFlags.Ephemeral
      });
      return;
    }
    
    const originalNickname = currentNickname.substring(LOA_PREFIX.length);
    
    try {
      if (originalNickname === member.user.displayName) {
        await member.setNickname(null);
      } else {
        await member.setNickname(originalNickname);
      }
      
      await interaction.reply({
        content: `✅ LOA Status wurde entfernt!\n\nDein Nickname wurde zu **${originalNickname}** zurückgesetzt.\nWillkommen zurück!`,
        flags: MessageFlags.Ephemeral
      });
    } catch (error) {
      await handleNicknameError(interaction, error);
    }
  } catch (error) {
    console.error('Error removing LOA status:', error);
    await interaction.reply({
      content: '❌ Es gab einen Fehler beim Entfernen des LOA Status.',
      flags: MessageFlags.Ephemeral
    });
  }
}

async function handleNicknameError(interaction, error) {
  console.error('Nickname change error:', error);
  
  if (error.code === 50013) {
    await interaction.reply({
      content: '❌ Ich habe nicht die Berechtigung, deinen Nickname zu ändern.\nDies kann passieren wenn du der Server-Owner bist oder eine höhere Rolle als ich hast.',
      flags: MessageFlags.Ephemeral
    });
  } else {
    await interaction.reply({
      content: '❌ Es gab einen Fehler beim Ändern deines Nicknames.',
      flags: MessageFlags.Ephemeral
    });
  }
}

export function createLoaEmbed() {
  return new EmbedBuilder()
    .setColor(config.colors?.primary || '#5865F2')
    .setTitle('🏖️ Tester LOA Panel')
    .setDescription(
      'If you are a tester and will be inactive for a while (e.g. vacation, exams, or personal reasons), you can set yourself on LOA (Leave of Absence) here.\n\n' +
      'Press the button below to:\n' +
      '• Add LOA- to your nickname\n' +
      '• Let the team know you\'re temporarily unavailable\n\n' +
      'Please only use this if you will be inactive for several days or more. When you return, remove your LOA status.'
    )
    .setTimestamp();
}

export function createLoaButtons() {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId('set_loa_status')
        .setLabel('Set LOA Status')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('remove_loa_status')
        .setLabel('Remove LOA')
        .setStyle(ButtonStyle.Danger)
    );
}
