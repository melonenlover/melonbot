import { db } from './index.js';
import { sql } from 'drizzle-orm';

export async function ensureTesterStatsTable() {
  if (!db) return false;
  
  try {
    // Drizzle doesn't have a direct 'execute' on the db instance when using postgres-js sometimes
    // depending on version, but usually it does. However, if it fails, we use raw sql.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS tester_stats (
        id SERIAL PRIMARY KEY,
        tester_id VARCHAR(255) NOT NULL,
        tested_user_id VARCHAR(255) NOT NULL,
        tested_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_tester_stats_tester_id ON tester_stats(tester_id)
    `);
    
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_tester_stats_tested_at ON tester_stats(tested_at)
    `);
    
    console.log('✅ Tester stats table verified/created');
    return true;
  } catch (error) {
    console.error('Error creating tester_stats table:', error);
    return false;
  }
}

export async function recordTest(testerId, testedUserId) {
  if (!db) return false;
  
  try {
    await db.execute(sql`
      INSERT INTO tester_stats (tester_id, tested_user_id, tested_at)
      VALUES (${testerId}, ${testedUserId}, NOW())
    `);
    return true;
  } catch (error) {
    console.error('Error recording test:', error);
    return false;
  }
}

export async function getAllTimeLeaderboard(limit = 10) {
  if (!db) return [];
  
  try {
    const result = await db.execute(sql`
      SELECT tester_id, COUNT(*) as test_count
      FROM tester_stats
      GROUP BY tester_id
      ORDER BY test_count DESC
      LIMIT ${limit}
    `);
    return result || [];
  } catch (error) {
    console.error('Error getting all-time leaderboard:', error);
    return [];
  }
}

export async function getMonthlyLeaderboard(limit = 10) {
  if (!db) return [];
  
  try {
    const result = await db.execute(sql`
      SELECT tester_id, COUNT(*) as test_count
      FROM tester_stats
      WHERE tested_at >= DATE_TRUNC('month', CURRENT_DATE)
        AND tested_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
      GROUP BY tester_id
      ORDER BY test_count DESC
      LIMIT ${limit}
    `);
    return result || [];
  } catch (error) {
    console.error('Error getting monthly leaderboard:', error);
    return [];
  }
}

export async function getTesterStats(testerId) {
  if (!db) return { allTime: 0, monthly: 0 };
  
  try {
    const allTimeResult = await db.execute(sql`
      SELECT COUNT(*) as count FROM tester_stats WHERE tester_id = ${testerId}
    `);
    
    const monthlyResult = await db.execute(sql`
      SELECT COUNT(*) as count FROM tester_stats 
      WHERE tester_id = ${testerId}
        AND tested_at >= DATE_TRUNC('month', CURRENT_DATE)
        AND tested_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
    `);
    
    return {
      allTime: parseInt(allTimeResult?.[0]?.count || 0),
      monthly: parseInt(monthlyResult?.[0]?.count || 0)
    };
  } catch (error) {
    console.error('Error getting tester stats:', error);
    return { allTime: 0, monthly: 0 };
  }
}
