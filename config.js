export default {
  token: process.env.DISCORD_BOT_TOKEN || process.env.TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  guildId: process.env.DISCORD_GUILD_ID || '',
  
  channels: {
    waitlist: process.env.WAITLIST_CHANNEL_ID || '',
    queue: process.env.QUEUE_CHANNEL_ID || '',
    queueEU: process.env.QUEUE_CHANNEL_EU || '',
    queueNA: process.env.QUEUE_CHANNEL_NA || '',
    queueAS: process.env.QUEUE_CHANNEL_AS || '',
    tickets: process.env.TICKETS_CHANNEL_ID || '',
    results: process.env.RESULTS_CHANNEL_ID || '',
    strikes: process.env.STRIKE_CHANNEL_ID || '',
    restricted: process.env.RESTRICTED_CHANNEL_ID || ''
  },
  
  roles: {
    EU: process.env.ROLE_EU_ID || '',
    NA: process.env.ROLE_NA_ID || '',
    'AS/AU': process.env.ROLE_ASAU_ID || '',
    tester: process.env.ROLE_TESTER_ID || '',
    pass: process.env.PASS_ROLE_ID || '',
    restricted: process.env.RESTRICTED_ROLE_ID || ''
  },
  
  colors: {
    primary: 0x5865F2,
    success: 0x57F287,
    warning: 0xFEE75C,
    error: 0xED4245
  },
  
  queueUpdateInterval: 10000
};
