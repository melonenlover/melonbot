import { db } from '../db/index.js';
import { botChannels } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function addBotChannel(channelId) {
  try {
    if (!db) {
      console.error('Database not available');
      return false;
    }
    
    await db.insert(botChannels)
      .values({ channelId })
      .onConflictDoNothing();
    
    return true;
  } catch (error) {
    console.error(`Error adding bot channel ${channelId}:`, error);
    return false;
  }
}

export async function removeBotChannel(channelId) {
  try {
    if (!db) {
      return false;
    }
    
    await db.delete(botChannels)
      .where(eq(botChannels.channelId, channelId));
    
    return true;
  } catch (error) {
    console.error(`Error removing bot channel ${channelId}:`, error);
    return false;
  }
}

export async function isBotChannel(channelId) {
  try {
    if (!db) {
      return false;
    }
    
    const result = await db.select()
      .from(botChannels)
      .where(eq(botChannels.channelId, channelId))
      .limit(1);
    
    return result.length > 0;
  } catch (error) {
    console.error(`Error checking bot channel ${channelId}:`, error);
    return false;
  }
}
