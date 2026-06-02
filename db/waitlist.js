import { db } from './index.js';
import { waitlistUsers } from './schema.js';
import { eq } from 'drizzle-orm';

export async function saveWaitlistUser(userId, data) {
  try {
    if (!db) {
      console.error('Database not available');
      return false;
    }
    
    await db.insert(waitlistUsers)
      .values({
        userId,
        ign: data.ign || null,
        verified: data.verified || false,
        serverIp: data.serverIp || null,
        region: data.region || null,
        gamemode: data.gamemode || null
      })
      .onConflictDoUpdate({
        target: waitlistUsers.userId,
        set: {
          ign: data.ign || null,
          verified: data.verified || false,
          serverIp: data.serverIp || null,
          region: data.region || null,
          gamemode: data.gamemode || null
        }
      });
    
    return true;
  } catch (error) {
    console.error(`Error saving waitlist user ${userId}:`, error);
    return false;
  }
}

export async function getWaitlistUser(userId) {
  try {
    if (!db) {
      return null;
    }
    
    const result = await db.select()
      .from(waitlistUsers)
      .where(eq(waitlistUsers.userId, userId))
      .limit(1);
    
    if (result.length === 0) {
      return null;
    }
    
    return {
      userId: result[0].userId,
      ign: result[0].ign,
      verified: result[0].verified,
      serverIp: result[0].serverIp,
      region: result[0].region,
      gamemode: result[0].gamemode
    };
  } catch (error) {
    console.error(`Error getting waitlist user ${userId}:`, error);
    return null;
  }
}

export async function deleteWaitlistUser(userId) {
  try {
    if (!db) {
      return false;
    }
    
    await db.delete(waitlistUsers)
      .where(eq(waitlistUsers.userId, userId));
    
    return true;
  } catch (error) {
    console.error(`Error deleting waitlist user ${userId}:`, error);
    return false;
  }
}

export async function getAllWaitlistUsers() {
  try {
    if (!db) {
      return [];
    }
    
    const results = await db.select().from(waitlistUsers);
    return results.map(row => ({
      userId: row.userId,
      ign: row.ign,
      verified: row.verified,
      serverIp: row.serverIp,
      region: row.region,
      gamemode: row.gamemode
    }));
  } catch (error) {
    console.error('Error getting all waitlist users:', error);
    return [];
  }
}
