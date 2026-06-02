import { createClient } from '@supabase/supabase-js';

let websiteSupabase = null;

function initWebsiteDb() {
  if (websiteSupabase) return websiteSupabase;
  
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    console.warn('SUPABASE_URL or SUPABASE_ANON_KEY not set, player ranks features will be unavailable');
    return null;
  }
  
  websiteSupabase = createClient(supabaseUrl, supabaseKey);
  return websiteSupabase;
}

export const websiteDb = initWebsiteDb();

export async function ensurePlayerRanksTable() {
  if (!websiteDb) {
    console.warn('⚠️ Website database not available, skipping player_ranks table creation');
    return false;
  }

  try {
    console.log('📊 Ensuring player_ranks table exists in website database...');

    const { error } = await websiteDb.from('player_ranks').select('id').limit(1);
    
    if (error && error.code === '42P01') {
      console.log('⚠️ player_ranks Tabelle existiert noch nicht. Bitte erstelle sie im Supabase Dashboard.');
      console.log('SQL zum Erstellen:');
      console.log(`
CREATE TABLE IF NOT EXISTS player_ranks (
  id SERIAL PRIMARY KEY,
  discord_id VARCHAR(255) NOT NULL,
  minecraft_name VARCHAR(16) NOT NULL,
  minecraft_uuid VARCHAR(36),
  gamemode VARCHAR(50) NOT NULL,
  rank_name VARCHAR(10) NOT NULL,
  rank_points INTEGER NOT NULL DEFAULT 0,
  region VARCHAR(10),
  tester_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
      `);
      return false;
    }
    
    if (error) {
      throw error;
    }

    console.log('✅ player_ranks table verified in website database');
    return true;
  } catch (error) {
    console.error('❌ Error checking player_ranks table:', error);
    return false;
  }
}

export async function savePlayerRankToWebsite(data) {
  if (!websiteDb) {
    console.warn('Website database not available, cannot save player rank');
    return null;
  }

  try {
    const { discordId, minecraftName, minecraftUuid, gamemode, rankName, rankPoints, region, testerId } = data;

    const { data: existing } = await websiteDb
      .from('player_ranks')
      .select('id')
      .eq('discord_id', discordId)
      .eq('gamemode', gamemode)
      .limit(1);

    if (existing && existing.length > 0) {
      const { error } = await websiteDb
        .from('player_ranks')
        .update({
          minecraft_name: minecraftName,
          minecraft_uuid: minecraftUuid || null,
          rank_name: rankName,
          rank_points: rankPoints,
          region: region || null,
          tester_id: testerId || null,
          updated_at: new Date().toISOString()
        })
        .eq('discord_id', discordId)
        .eq('gamemode', gamemode);

      if (error) throw error;
      console.log(`Updated rank for ${minecraftName} in ${gamemode}: ${rankName} (${rankPoints} points)`);
    } else {
      const { error } = await websiteDb
        .from('player_ranks')
        .insert({
          discord_id: discordId,
          minecraft_name: minecraftName,
          minecraft_uuid: minecraftUuid || null,
          gamemode,
          rank_name: rankName,
          rank_points: rankPoints,
          region: region || null,
          tester_id: testerId || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      console.log(`Saved new rank for ${minecraftName} in ${gamemode}: ${rankName} (${rankPoints} points)`);
    }

    return { discordId, minecraftName, gamemode, rankName, rankPoints };
  } catch (error) {
    console.error('Error saving player rank to website database:', error);
    return null;
  }
}

export async function getPlayerRanksFromWebsite(discordId) {
  if (!websiteDb) return [];

  try {
    const { data, error } = await websiteDb
      .from('player_ranks')
      .select('*')
      .eq('discord_id', discordId);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching player ranks:', error);
    return [];
  }
}

export async function getAllRankingsFromWebsite() {
  if (!websiteDb) return [];

  try {
    const { data, error } = await websiteDb
      .from('player_ranks')
      .select('*')
      .order('rank_points', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching all rankings:', error);
    return [];
  }
}
