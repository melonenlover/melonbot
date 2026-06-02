import { getSupabase } from './supabase.js';

const RANK_POINTS = {
  'HT1': 60,
  'LT1': 45,
  'HT2': 30,
  'LT2': 20,
  'HT3': 10,
  'LT3': 6,
  'HT4': 4,
  'LT4': 3,
  'HT5': 2,
  'LT5': 1
};

export function getRankPoints(rankName) {
  const normalized = rankName.toUpperCase().replace(/\s+/g, '');
  return RANK_POINTS[normalized] || 0;
}

export function extractRankFromRoleName(roleName) {
  const match = roleName.toUpperCase().match(/(HT|LT)\s*(\d)/);
  if (match) {
    return `${match[1]}${match[2]}`;
  }
  return null;
}

export async function savePlayerRank(data) {
  const supabase = getSupabase();
  if (!supabase) {
    console.warn('Supabase not available, cannot save player rank');
    return null;
  }

  try {
    const { discordId, minecraftName, minecraftUuid, gamemode, rankName, region, testerId } = data;
    const rankPoints = getRankPoints(rankName);
    const normalizedGamemode = gamemode.charAt(0).toUpperCase() + gamemode.slice(1).toLowerCase();

    const { data: existing } = await supabase
      .from('player_ranks')
      .select('id')
      .eq('discord_id', discordId)
      .eq('gamemode', normalizedGamemode)
      .maybeSingle();

    let result, error;

    if (existing) {
      const response = await supabase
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
        .eq('id', existing.id)
        .select();
      result = response.data;
      error = response.error;
    } else {
      const response = await supabase
        .from('player_ranks')
        .insert({
          discord_id: discordId,
          minecraft_name: minecraftName,
          minecraft_uuid: minecraftUuid || null,
          gamemode: normalizedGamemode,
          rank_name: rankName,
          rank_points: rankPoints,
          region: region || null,
          tester_id: testerId || null
        })
        .select();
      result = response.data;
      error = response.error;
    }

    if (error) throw error;
    
    console.log(`Saved/Updated rank for ${minecraftName} in ${normalizedGamemode}: ${rankName} (${rankPoints} points)`);
    return { discordId, minecraftName, gamemode: normalizedGamemode, rankName, rankPoints };
  } catch (error) {
    console.error('Error saving player rank:', error);
    return null;
  }
}

export async function getPlayerRanks(discordId) {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('player_ranks')
      .select('*')
      .eq('discord_id', discordId);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting player ranks:', error);
    return [];
  }
}

export async function getPlayerByMinecraftName(minecraftName) {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('player_ranks')
      .select('*')
      .eq('minecraft_name', minecraftName);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting player by minecraft name:', error);
    return [];
  }
}

export async function getAllRankings(gamemode = null) {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    let query = supabase
      .from('player_ranks')
      .select('*')
      .order('rank_points', { ascending: false });

    if (gamemode) {
      query = query.eq('gamemode', gamemode);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting all rankings:', error);
    return [];
  }
}

export async function getOverallRankings() {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('player_ranks')
      .select('discord_id, minecraft_name, region, rank_points, updated_at');

    if (error) throw error;

    const grouped = {};
    for (const row of data || []) {
      const key = row.discord_id;
      if (!grouped[key]) {
        grouped[key] = {
          discord_id: row.discord_id,
          minecraft_name: row.minecraft_name,
          region: row.region,
          total_points: 0,
          gamemode_count: 0,
          last_updated: row.updated_at
        };
      }
      grouped[key].total_points += row.rank_points;
      grouped[key].gamemode_count += 1;
      if (row.updated_at > grouped[key].last_updated) {
        grouped[key].last_updated = row.updated_at;
      }
    }

    return Object.values(grouped).sort((a, b) => b.total_points - a.total_points);
  } catch (error) {
    console.error('Error getting overall rankings:', error);
    return [];
  }
}

export async function getGamemodes() {
  const supabase = getSupabase();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('player_ranks')
      .select('gamemode');

    if (error) throw error;

    const unique = [...new Set((data || []).map(r => r.gamemode))];
    return unique.sort();
  } catch (error) {
    console.error('Error getting gamemodes:', error);
    return [];
  }
}

export async function deletePlayerRank(discordId, gamemode) {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const normalizedGamemode = gamemode.charAt(0).toUpperCase() + gamemode.slice(1).toLowerCase();
    const { data, error } = await supabase
      .from('player_ranks')
      .delete()
      .eq('discord_id', discordId)
      .eq('gamemode', normalizedGamemode)
      .select();

    if (error) throw error;
    console.log(`Deleted rank entry for ${discordId} in ${normalizedGamemode}`);
    return data;
  } catch (error) {
    console.error('Error deleting player rank:', error);
    return null;
  }
}
