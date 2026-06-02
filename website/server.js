import express from 'express';
import { neon } from '@neondatabase/serverless';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

let sql = null;

function initDb() {
  const dbUrl = process.env.WEBSITE_DATABASE_URL;
  if (!dbUrl) {
    console.warn('WEBSITE_DATABASE_URL not set, website database features will be unavailable');
    return null;
  }
  return neon(dbUrl);
}

sql = initDb();

const RANK_POINTS = {
  'HT1': 60, 'LT1': 45, 'HT2': 30, 'LT2': 20, 'HT3': 10,
  'LT3': 6, 'HT4': 4, 'LT4': 3, 'HT5': 2, 'LT5': 1
};

const RANK_ORDER = ['HT1', 'LT1', 'HT2', 'LT2', 'HT3', 'LT3', 'HT4', 'LT4', 'HT5', 'LT5'];

function getTitle(totalPoints) {
  if (totalPoints >= 300) return { name: 'Combat Grandmaster', icon: 'grandmaster' };
  if (totalPoints >= 200) return { name: 'Combat Master', icon: 'master' };
  if (totalPoints >= 150) return { name: 'Combat Ace', icon: 'ace' };
  if (totalPoints >= 100) return { name: 'Combat Expert', icon: 'expert' };
  if (totalPoints >= 50) return { name: 'Combat Veteran', icon: 'veteran' };
  if (totalPoints >= 25) return { name: 'Combat Skilled', icon: 'skilled' };
  return { name: 'Combat Novice', icon: 'novice' };
}

app.get('/api/rankings', async (req, res) => {
  if (!sql) {
    return res.status(500).json({ error: 'Database not available' });
  }

  try {
    const rankings = await sql`
      SELECT 
        discord_id,
        minecraft_name,
        region,
        SUM(rank_points) as total_points,
        COUNT(*) as gamemode_count
      FROM player_ranks
      GROUP BY discord_id, minecraft_name, region
      ORDER BY total_points DESC
      LIMIT 100
    `;

    const enrichedRankings = rankings.map((player, index) => ({
      ...player,
      rank: index + 1,
      title: getTitle(parseInt(player.total_points)),
      skinUrl: `https://mc-heads.net/avatar/${player.minecraft_name}/100`
    }));

    res.json(enrichedRankings);
  } catch (error) {
    console.error('Error fetching rankings:', error);
    res.status(500).json({ error: 'Failed to fetch rankings' });
  }
});

app.get('/api/rankings/:gamemode', async (req, res) => {
  if (!sql) {
    return res.status(500).json({ error: 'Database not available' });
  }

  try {
    const { gamemode } = req.params;
    
    const rankings = await sql`
      SELECT 
        discord_id,
        minecraft_name,
        gamemode,
        rank_name,
        rank_points,
        region,
        updated_at
      FROM player_ranks
      WHERE LOWER(gamemode) = LOWER(${gamemode})
      ORDER BY rank_points DESC
      LIMIT 100
    `;

    const enrichedRankings = rankings.map((player, index) => ({
      ...player,
      rank: index + 1,
      skinUrl: `https://mc-heads.net/avatar/${player.minecraft_name}/100`
    }));

    res.json(enrichedRankings);
  } catch (error) {
    console.error('Error fetching gamemode rankings:', error);
    res.status(500).json({ error: 'Failed to fetch rankings' });
  }
});

app.get('/api/gamemodes', async (req, res) => {
  if (!sql) {
    return res.status(500).json({ error: 'Database not available' });
  }

  try {
    const gamemodes = await sql`
      SELECT DISTINCT gamemode FROM player_ranks ORDER BY gamemode
    `;
    res.json(gamemodes.map(g => g.gamemode));
  } catch (error) {
    console.error('Error fetching gamemodes:', error);
    res.status(500).json({ error: 'Failed to fetch gamemodes' });
  }
});

app.get('/api/players/:id', async (req, res) => {
  if (!sql) {
    return res.status(500).json({ error: 'Database not available' });
  }

  try {
    const { id } = req.params;
    
    const ranks = await sql`
      SELECT 
        discord_id,
        minecraft_name,
        gamemode,
        rank_name,
        rank_points,
        region,
        updated_at
      FROM player_ranks
      WHERE discord_id = ${id}
      ORDER BY rank_points DESC
    `;

    if (ranks.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const totalPoints = ranks.reduce((sum, r) => sum + parseInt(r.rank_points), 0);
    
    const player = {
      minecraft_name: ranks[0].minecraft_name,
      discord_id: ranks[0].discord_id,
      region: ranks[0].region,
      total_points: totalPoints,
      title: getTitle(totalPoints),
      skinUrl: `https://mc-heads.net/avatar/${ranks[0].minecraft_name}/100`,
      bodyUrl: `https://mc-heads.net/body/${ranks[0].minecraft_name}/100`,
      ranks: ranks
    };

    res.json(player);
  } catch (error) {
    console.error('Error fetching player:', error);
    res.status(500).json({ error: 'Failed to fetch player' });
  }
});

app.get('/api/players/search/:query', async (req, res) => {
  if (!sql) {
    return res.status(500).json({ error: 'Database not available' });
  }

  try {
    const { query } = req.params;
    if (!query || query.length < 2) {
      return res.json([]);
    }

    const results = await sql`
      SELECT DISTINCT minecraft_name, region
      FROM player_ranks
      WHERE LOWER(minecraft_name) LIKE LOWER(${`%${query}%`})
      LIMIT 10
    `;

    res.json(results);
  } catch (error) {
    console.error('Error searching:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Website running on http://0.0.0.0:${PORT}`);
});
