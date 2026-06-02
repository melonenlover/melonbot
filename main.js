import 'dotenv/config';
import { spawn } from 'child_process';

console.log('🚀 Starting MCTiers Discord Bot...\n');

// Start Discord Bot
const discordBot = spawn('node', ['McTiersDiscordBot/index.js'], {
  stdio: 'inherit',
  env: process.env
});

discordBot.on('error', (error) => {
  console.error('❌ Discord Bot error:', error);
});

discordBot.on('exit', (code) => {
  console.log(`⚠️ Discord Bot exited with code ${code}`);
  process.exit(code);
});

console.log('✅ Discord Bot started!\n');
