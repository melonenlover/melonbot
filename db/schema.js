import { pgTable, text, timestamp, varchar, bigint, integer, boolean, serial } from 'drizzle-orm/pg-core';

export const settings = pgTable('settings', {
  key: varchar('key', { length: 255 }).primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const playerRanks = pgTable('player_ranks', {
  id: serial('id').primaryKey(),
  discordId: varchar('discord_id', { length: 255 }).notNull(),
  minecraftName: varchar('minecraft_name', { length: 16 }).notNull(),
  minecraftUuid: varchar('minecraft_uuid', { length: 36 }),
  gamemode: varchar('gamemode', { length: 50 }).notNull(),
  rankName: varchar('rank_name', { length: 10 }).notNull(),
  rankPoints: integer('rank_points').notNull().default(0),
  region: varchar('region', { length: 10 }),
  testerId: varchar('tester_id', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const cooldownRoles = pgTable('cooldown_roles', {
  roleId: varchar('role_id', { length: 255 }).primaryKey(),
  durationMinutes: integer('duration_minutes').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const userCooldowns = pgTable('user_cooldowns', {
  userId: varchar('user_id', { length: 255 }).primaryKey(),
  cooldownEnd: bigint('cooldown_end', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const waitlistUsers = pgTable('waitlist_users', {
  userId: varchar('user_id', { length: 255 }).primaryKey(),
  ign: varchar('ign', { length: 16 }),
  verified: boolean('verified').default(false).notNull(),
  serverIp: text('server_ip'),
  region: varchar('region', { length: 10 }),
  gamemode: varchar('gamemode', { length: 50 })
});

export const botChannels = pgTable('bot_channels', {
  channelId: varchar('channel_id', { length: 255 }).primaryKey(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const activeQueues = pgTable('active_queues', {
  messageId: varchar('message_id', { length: 255 }).primaryKey(),
  channelId: varchar('channel_id', { length: 255 }).notNull(),
  isOpen: boolean('is_open').default(true).notNull(),
  queueData: text('queue_data').notNull(), // JSON string of the queue array
  activeTesters: text('active_testers').notNull(), // JSON string of the testers array
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});
