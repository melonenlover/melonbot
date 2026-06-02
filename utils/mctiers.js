import axios from 'axios';

const MCTIERS_API_BASE = 'https://mctiers.com/api';

export async function validatePlayer(username) {
  // First try MCTiers API
  try {
    const response = await axios.get(`${MCTIERS_API_BASE}/player/${username}`, {
      timeout: 3000
    });
    
    if (response.data && response.data.username) {
      return {
        valid: true,
        data: response.data
      };
    }
  } catch (error) {
    // Silent catch to move to fallback
  }

  // Fallback to Mojang API for UUID lookup
  try {
    const mojangRes = await axios.get(`https://api.mojang.com/users/profiles/minecraft/${username}`, {
      timeout: 3000
    });
    
    if (mojangRes.data && mojangRes.data.id) {
      // Format UUID with dashes
      const id = mojangRes.data.id;
      const uuid = `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
      
      return {
        valid: true,
        data: {
          username: mojangRes.data.name,
          uuid: uuid
        }
      };
    }
  } catch (error) {
    console.error('Mojang API Fehler:', error.message);
  }
  
  return { valid: false };
}

export async function getPlayerTier(username) {
  try {
    const response = await axios.get(`${MCTIERS_API_BASE}/player/${username}`, {
      timeout: 5000
    });
    
    if (response.data) {
      return {
        username: response.data.username || username,
        vanillaTier: response.data.vanilla_tier || 'Unranked',
        overallRank: response.data.overall_rank || 'N/A',
        region: response.data.region || 'Unknown',
        points: response.data.points || 0
      };
    }
    
    return null;
  } catch (error) {
    console.error('Fehler beim Abrufen der Tier-Daten:', error.message);
    return null;
  }
}
