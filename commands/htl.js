import { EmbedBuilder, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { getHtlPlayers } from '../db/htl.js';

export default {
  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: '❌ You do not have permission to use this command!',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply();

    try {
      const allPlayers = await getHtlPlayers();
      
      // Group by Tier
      const grouped = {
        'HT3': [],
        'LT2': [],
        'HT2': [],
        'LT1': [],
        'HT1': []
      };

      allPlayers.forEach(player => {
        const tier = player.tier.toUpperCase();
        if (grouped[tier]) {
          grouped[tier].push(player);
        }
      });

      const embeds = [];
      let currentEmbed = new EmbedBuilder()
        .setTitle('⚙️ Melon Tiers Ht3+ list ⚙️')
        .setDescription('This is the Melon Tiers High Testing List, this List will show everyone for every tier HT3+ for every gamemode and every region.')
        .setColor('#00FF00')
        .setTimestamp();

      embeds.push(currentEmbed);

      for (const tier of ['HT3', 'LT2', 'HT2', 'LT1', 'HT1']) {
        const players = grouped[tier];
        
        if (players.length === 0) {
          if (currentEmbed.data.fields?.length >= 25) {
            currentEmbed = new EmbedBuilder().setColor('#00FF00').setTimestamp();
            embeds.push(currentEmbed);
          }
          currentEmbed.addFields({ name: `${tier} List`, value: 'No one', inline: false });
          continue;
        }

        const lines = players.map(p => {
          const mention = `<@${p.discordId}>`;
          return `${mention}`;
        });

        let currentFieldText = '';
        let isFirstFieldForTier = true;

        for (const line of lines) {
          // If adding this line exceeds the 1024 limit for a field
          if ((currentFieldText + line + '\n').length > 1024) {
            // Add current field to embed
            if (currentFieldText) {
              currentEmbed.addFields({ 
                name: isFirstFieldForTier ? `${tier} List` : `${tier} List (cont.)`, 
                value: currentFieldText.trim(), 
                inline: false 
              });
              isFirstFieldForTier = false;
            }
            
            currentFieldText = line + '\n';

            // If embed reaches field limit (25), start a new embed
            if (currentEmbed.data.fields?.length >= 25) {
              currentEmbed = new EmbedBuilder().setColor('#00FF00').setTimestamp();
              embeds.push(currentEmbed);
            }
          } else {
            currentFieldText += line + '\n';
          }
        }

        // Add the last remaining part for this tier
        if (currentFieldText) {
          if (currentEmbed.data.fields?.length >= 25) {
            currentEmbed = new EmbedBuilder().setColor('#00FF00').setTimestamp();
            embeds.push(currentEmbed);
          }
          currentEmbed.addFields({ 
            name: isFirstFieldForTier ? `${tier} List` : `${tier} List (cont.)`, 
            value: currentFieldText.trim(), 
            inline: false 
            });
        }
      }

      await interaction.editReply({ embeds: embeds });

    } catch (error) {
      console.error('Error in htl command:', error);
      await interaction.editReply({
        content: '❌ Error fetching the High Testing List!'
      });
    }
  }
};
