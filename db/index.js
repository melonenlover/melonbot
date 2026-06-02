import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';
import { sql } from 'drizzle-orm';

let dbInstance = null;

function initDb() {
  if (dbInstance) return dbInstance;
  
  const connectionString = process.env.DATABASE_URL;
  
  if (!connectionString) {
    console.warn('DATABASE_URL not set');
    return null;
  }
  
  const client = postgres(connectionString);
  dbInstance = drizzle(client, { schema });
  return dbInstance;
}

export const db = initDb();

export function getDatabase() {
  return db;
}

export async function ensureTablesExist() {
  if (!db) {
    console.warn('⚠️ Settings Database not available, skipping initialization');
    return false;
  }

  try {
    console.log('📊 Settings database client initialized');
    
    // Create tables using raw SQL through drizzle
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(255) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS cooldown_roles (
        role_id VARCHAR(255) PRIMARY KEY,
        duration_minutes INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS user_cooldowns (
        user_id VARCHAR(255) PRIMARY KEY,
        cooldown_end BIGINT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS waitlist_users (
        user_id VARCHAR(255) PRIMARY KEY,
        ign VARCHAR(16),
        verified BOOLEAN DEFAULT FALSE NOT NULL,
        server_ip TEXT,
        region VARCHAR(10),
        gamemode VARCHAR(50)
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS bot_channels (
        channel_id VARCHAR(255) PRIMARY KEY,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS active_queues (
        message_id VARCHAR(255) PRIMARY KEY,
        channel_id VARCHAR(255) NOT NULL,
        is_open BOOLEAN DEFAULT TRUE NOT NULL,
        queue_data TEXT NOT NULL,
        active_testers TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS console_settings (
        guild_id VARCHAR(255) PRIMARY KEY,
        channel_id VARCHAR(255) NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    console.log('✅ All bot tables verified/created');
    return true;
  } catch (error) {
    console.error('❌ Error initializing settings database:', error);
    return false;
  }
}
