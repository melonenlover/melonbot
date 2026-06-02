import 'dotenv/config';
import { Client, GatewayIntentBits, Collection, REST, Routes, MessageFlags } from 'discord.js';
import config from './config.js';
import { ensureTablesExist } from './db/index.js';
import { ensurePlayerRanksTable } from './db/websiteDb.js';
import { ensureTesterStatsTable } from './db/testerStats.js';
import { setupWaitlistPanel } from './handlers/waitlist.js';
import { setupQueuePanel, startQueueUpdater, loadQueuesFromDb } from './handlers/queue.js';
import { setupLoaPanel } from './handlers/loa.js';
import { setupLeaderboardPanel } from './handlers/leaderboard.js';
import { logToConsole } from './handlers/console.js';
import { getAllCooldownRoles, getAllUserCooldowns, cleanupExpiredCooldowns } from './handlers/settings.js';
import pullCommand from './commands/pull.js';
import setupCommand from './commands/setup.js';
import queueCommand from './commands/queue.js';
import resultCommand from './commands/result.js';
import testerroleCommand from './commands/testerrole.js';
import jointesterCommand from './commands/jointester.js';
import leavetesterCommand from './commands/leavetester.js';
import cooldownCommand from './commands/cooldown.js';
import resetcooldownCommand from './commands/resetcooldown.js';
import checkcooldownCommand from './commands/checkcooldown.js';
import addCommand from './commands/add.js';
import removeCommand from './commands/remove.js';
import passevalCommand from './commands/passeval.js';
import skipCommand from './commands/skip.js';
import closeCommand from './commands/close.js';
import strikeCommand from './commands/strike.js';
import restrictCommand from './commands/restrict.js';
import unrestrictCommand from './commands/unrestrict.js';
import leaderboardCommand from './commands/leaderboard.js'
import htlCommand from './commands/htl.js';
import ht3manageCommand from './commands/ht3manage.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers
  ]
});

client.commands = new Collection();
client.commands.set('pull', pullCommand);
client.commands.set('setup', setupCommand);
client.commands.set('queue', queueCommand);
client.commands.set('result', resultCommand);
client.commands.set('testerrole', testerroleCommand);
client.commands.set('jointester', jointesterCommand);
client.commands.set('leavetester', leavetesterCommand);
client.commands.set('cooldown', cooldownCommand);
client.commands.set('resetcooldown', resetcooldownCommand);
client.commands.set('checkcooldown', checkcooldownCommand);
client.commands.set('add', addCommand);
client.commands.set('remove', removeCommand);
client.commands.set('passeval', passevalCommand);
client.commands.set('skip', skipCommand);
client.commands.set('close', closeCommand);
client.commands.set('strike', strikeCommand);
client.commands.set('restrict', restrictCommand);
client.commands.set('unrestrict', unrestrictCommand);
client.commands.set('leaderboard', leaderboardCommand);
client.commands.set('htl', htlCommand);
client.commands.set('ht3manage', ht3manageCommand);

client.once('ready', async () => {
  console.log('✅ Bot is online!');
  console.log(`🤖 Logged in as ${client.user.tag}`);
  
  const commands = [
    {
      name: 'pull',
      description: 'Pull the first person from the queue into a ticket',
      options: []
    },
    {
      name: 'setup',
      description: 'Setup Waitlist, Queue Panel, Results Channel, HT3 Category or Strike Role',
      options: [
        {
          name: 'type',
          description: 'Setup type',
          type: 3,
          required: true,
          choices: [
            { name: 'Waitlist Panel', value: 'waitlist' },
            { name: 'Queue Panel', value: 'queue' },
            { name: 'Results Channel', value: 'results' },
            { name: 'Ticket Category', value: 'ticket_category' },
            { name: 'HT3 Category', value: 'ht3' },
            { name: 'Restricted Channel', value: 'restricted_channel' },
            { name: 'Restricted Role', value: 'restricted_role' },
            { name: 'Pass Eval Role', value: 'pass_role' },
            { name: 'Strike Permission Role', value: 'strike_role' },
            { name: 'LOA Panel', value: 'loa' },
            { name: 'Leaderboard Panel', value: 'leaderboard_panel' },
            { name: 'Queue Alert Channel', value: 'queue_alert_channel' },
            { name: 'Bot Console', value: 'console' }
          ]
        },
        {
          name: 'channel',
          description: 'Channel/Category to use',
          type: 7,
          required: false
        },
        {
          name: 'role',
          description: 'Role for permissions or restricted status',
          type: 8,
          required: false
        }
      ]
    },
    {
      name: 'queue',
      description: 'Open or close the queue',
      options: [
        {
          name: 'open',
          description: 'Open the queue for players',
          type: 1
        },
        {
          name: 'close',
          description: 'Close the queue for players',
          type: 1
        }
      ]
    },
    {
      name: 'result',
      description: 'Post the Tier Test result',
      options: [
        {
          name: 'user',
          description: 'The player whose test was completed',
          type: 6,
          required: true
        },
        {
          name: 'earned_rank',
          description: 'New/Earned tier role',
          type: 8,
          required: true
        }
      ]
    },
    {
      name: 'testerrole',
      description: 'Set the tester role for command permissions',
      options: [
        {
          name: 'role',
          description: 'The role that can use tester commands',
          type: 8,
          required: true
        }
      ]
    },
    {
      name: 'jointester',
      description: 'Join the Active Testers list',
      options: []
    },
    {
      name: 'leavetester',
      description: 'Leave the Active Testers list',
      options: []
    },
    {
      name: 'cooldown',
      description: 'Configure queue cooldown roles',
      options: [
        {
          name: 'add',
          description: 'Add a role to the cooldown list',
          type: 1,
          options: [
            {
              name: 'role',
              description: 'The role to add',
              type: 8,
              required: true
            },
            {
              name: 'hours',
              description: 'Cooldown duration in hours (optional)',
              type: 4,
              required: false,
              min_value: 0,
              max_value: 168
            },
            {
              name: 'minutes',
              description: 'Cooldown duration in minutes (optional)',
              type: 4,
              required: false,
              min_value: 0,
              max_value: 59
            }
          ]
        },
        {
          name: 'remove',
          description: 'Remove a role from the cooldown list',
          type: 1,
          options: [
            {
              name: 'role',
              description: 'The role to remove',
              type: 8,
              required: true
            }
          ]
        },
        {
          name: 'list',
          description: 'List all cooldown roles',
          type: 1
        }
      ]
    },
    {
      name: 'resetcooldown',
      description: 'Reset the cooldown for a specific user (Admin only)',
      options: [
        {
          name: 'user',
          description: 'The user whose cooldown should be reset',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'checkcooldown',
      description: 'Check the cooldown status of a user',
      options: [
        {
          name: 'user',
          description: 'The user whose cooldown should be checked',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'add',
      description: 'Add a user to the current Tier Test channel',
      options: [
        {
          name: 'user',
          description: 'The user to add to this channel',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'remove',
      description: 'Remove a user from the current Tier Test channel',
      options: [
        {
          name: 'user',
          description: 'The user to remove from this channel',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'passeval',
      description: 'Gibt dem User die Pass-Rolle und benennt den Channel um',
      options: [
        {
          name: 'user',
          description: 'Der User, der den Eval bestanden hat',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'skip',
      description: 'Delete this test channel',
      options: []
    },
    {
      name: 'close',
      description: 'Schließt und löscht das aktuelle Tier Test Ticket',
      options: []
    },
    {
      name: 'strike',
      description: 'Verteilt einen Strike an einen User',
      options: [
        {
          name: 'user',
          description: 'Der User, der den Strike erhält',
          type: 6,
          required: true
        },
        {
          name: 'reason',
          description: 'Der Grund für den Strike',
          type: 3,
          required: true
        },
        {
          name: 'count',
          description: 'Wievielter Strike das ist (z.B. 1, 2 oder 3)',
          type: 4,
          required: true,
          choices: [
            { name: '1/3', value: 1 },
            { name: '2/3', value: 2 },
            { name: '3/3', value: 3 }
          ]
        }
      ]
    },
    {
      name: 'restrict',
      description: 'Restrict a player and display their Minecraft info',
      options: [
        {
          name: 'user',
          description: 'The Discord user to restrict',
          type: 6,
          required: true
        },
        {
          name: 'minecraft_name',
          description: 'The Minecraft username of the player',
          type: 3,
          required: true
        },
        {
          name: 'reason',
          description: 'The reason for restriction',
          type: 3,
          required: true
        },
        {
          name: 'duration',
          description: 'Duration of the restriction',
          type: 3,
          required: false,
          choices: [
            { name: '1 Hour', value: '1h' },
            { name: '12 Hours', value: '12h' },
            { name: '1 Day', value: '1d' },
            { name: '3 Days', value: '3d' },
            { name: '1 Week', value: '1w' },
            { name: '30 Days', value: '30d' },
            { name: 'Permanent', value: 'permanent' }
          ]
        }
      ]
    },
    {
      name: 'unrestrict',
      description: 'Lifts the restriction of a user',
      options: [
        {
          name: 'user',
          description: 'The Discord user',
          type: 6,
          required: true
        }
      ]
    },
    {
      name: 'leaderboard',
      description: 'Show the tester leaderboard (All Time + Monthly)',
      options: []
    },
    {
      name: 'htl',
      description: 'Show the High Testing List (HT3+)',
      options: []
    },
    {
      name: 'ht3manage',
      description: 'Manuell Leute zur HT3+ Liste hinzufügen oder entfernen',
      options: [
        {
          name: 'add',
          description: 'Einen User zur HT3+ Liste hinzufügen',
          type: 1,
          options: [
            {
              name: 'user',
              description: 'Der Discord User',
              type: 6,
              required: true
            },
            {
              name: 'ign',
              description: 'Der Minecraft Name',
              type: 3,
              required: true
            },
            {
              name: 'tier',
              description: 'Das Tier (HT3, LT2, etc.)',
              type: 3,
              required: true,
              choices: [
                { name: 'HT3', value: 'HT3' },
                { name: 'LT2', value: 'LT2' },
                { name: 'HT2', value: 'HT2' },
                { name: 'LT1', value: 'LT1' },
                { name: 'HT1', value: 'HT1' }
              ]
            }
          ]
        },
        {
          name: 'remove',
          description: 'Einen User von der HT3+ Liste entfernen',
          type: 1,
          options: [
            {
              name: 'user',
              description: 'Der Discord User',
              type: 6,
              required: true
            },
            {
              name: 'tier',
              description: 'Das Tier, von dem der User entfernt werden soll',
              type: 3,
              required: true,
              choices: [
                { name: 'HT3', value: 'HT3' },
                { name: 'LT2', value: 'LT2' },
                { name: 'HT2', value: 'HT2' },
                { name: 'LT1', value: 'LT1' },
                { name: 'HT1', value: 'HT1' }
              ]
            }
          ]
        }
      ]
    }
  ];

  const rest = new REST({ version: '10' }).setToken(config.token);
  
  try {
    console.log('🔄 Registriere Slash-Befehle...');
    
    // Versuche zuerst Guild-Befehle (schneller für Development)
    // Wenn das fehlschlägt (Missing Access), registrieren wir sie global
    try {
      await rest.put(
        Routes.applicationGuildCommands(client.user.id, config.guildId),
        { body: commands }
      );
      console.log('✅ Guild-Befehle erfolgreich registriert!');
    } catch (guildError) {
      if (guildError.code === 50001) {
        console.log('⚠️ Keine Berechtigung für Guild-Befehle. Registriere stattdessen global...');
        await rest.put(
          Routes.applicationCommands(client.user.id),
          { body: commands }
        );
        console.log('✅ Globale Befehle erfolgreich registriert!');
      } else {
        throw guildError;
      }
    }
  } catch (error) {
    console.error('❌ Fehler beim Registrieren der Befehle:', error);
  }

  // Ensure database tables exist before loading data
  await ensureTablesExist();
  await ensurePlayerRanksTable();
  await ensureTesterStatsTable();

  console.log('📊 Lade Cooldown-Daten aus der Datenbank...');
  try {
    const cooldownRoles = await getAllCooldownRoles();
    const userCooldowns = await getAllUserCooldowns();
    console.log(`✅ ${cooldownRoles.size} Cooldown-Rollen geladen`);
    console.log(`✅ ${userCooldowns.size} User-Cooldowns geladen`);
    
    await cleanupExpiredCooldowns();
    console.log('✅ Abgelaufene Cooldowns bereinigt');
  } catch (error) {
    console.error('⚠️ Fehler beim Laden der Cooldown-Daten:', error);
  }

  setupWaitlistPanel(client);
  setupQueuePanel(client);
  setupLoaPanel(client);
  setupLeaderboardPanel(client);
  
  // Load active queues from database
  await loadQueuesFromDb(client);
  
  startQueueUpdater(client);
  
  // Log online status to all guilds that have a console channel configured
  client.guilds.cache.forEach(guild => {
    logToConsole(client, guild.id, 'online').catch(err => console.error(`Error logging status for guild ${guild.id}:`, err));
  });

  process.on('SIGINT', async () => {
    console.log('Bot is shutting down (SIGINT)...');
    for (const guild of client.guilds.cache.values()) {
      try {
        await logToConsole(client, guild.id, 'offline');
      } catch (err) {
        console.error(`Error logging offline status for guild ${guild.id}:`, err);
      }
    }
    setTimeout(() => {
      client.destroy();
      process.exit(0);
    }, 5000);
  });

  process.on('SIGTERM', async () => {
    console.log('Bot is shutting down (SIGTERM)...');
    for (const guild of client.guilds.cache.values()) {
      try {
        await logToConsole(client, guild.id, 'offline');
      } catch (err) {
        console.error(`Error logging offline status for guild ${guild.id}:`, err);
      }
    }
    setTimeout(() => {
      client.destroy();
      process.exit(0);
    }, 5000);
  });

  setInterval(async () => {
    try {
      await cleanupExpiredCooldowns();
    } catch (error) {
      console.error('Fehler beim Bereinigen der Cooldowns:', error);
    }
  }, 300000);
});


client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, client);
    } catch (error) {
      // Check for known Discord interaction errors
      if (error.code === 40060 || error.code === 10062) {
        console.warn(`Interaction error (Code ${error.code}): ${error.message}`);
        return;
      }
      
      console.error('Fehler beim Ausführen des Befehls:', error);
      const reply = { content: '❌ Es gab einen Fehler beim Ausführen dieses Befehls!', flags: MessageFlags.Ephemeral };
      try {
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply(reply);
        } else {
          await interaction.followUp(reply);
        }
      } catch (replyError) {
        if (replyError.code !== 40060 && replyError.code !== 10062) {
          console.error('Error sending error reply:', replyError);
        }
      }
    }
  }
});

if (!config.token) {
  console.log('Token missing in config, trying environment variables directly...');
}

client.login(process.env.DISCORD_BOT_TOKEN || process.env.TOKEN || config.token);
