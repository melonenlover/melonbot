let currentGamemode = 'overall';

async function loadRankings() {
  const container = document.getElementById('rankingsContainer');
  container.innerHTML = '<div class="loading">Loading rankings...</div>';
  
  try {
    const endpoint = '/api/rankings/crystal';
    
    const response = await fetch(endpoint);
    const rankings = await response.json();
    
    if (rankings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No rankings yet</h3>
          <p>Be the first to get ranked!</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = rankings.map(player => createPlayerCard(player, false)).join('');
  } catch (error) {
    console.error('Error loading rankings:', error);
    container.innerHTML = '<div class="empty-state"><h3>Error loading rankings</h3></div>';
  }
}

function createPlayerCard(player) {
  const rankClass = player.rank <= 3 ? `rank-${player.rank}` : '';
  
  return `
    <div class="player-card ${rankClass}" onclick="showPlayer('${player.minecraft_name}')">
      <div class="rank-number">#${player.rank}</div>
      <img class="player-skin" src="${player.skinUrl}" alt="${player.minecraft_name}" onerror="this.src='/placeholder-skin.png'">
      <div class="player-info">
        <div class="player-name">${player.minecraft_name}</div>
        <div class="player-title">Crystal</div>
      </div>
      <div class="player-region">${player.region || 'Unknown'}</div>
      <div class="tier-badge ${player.rank_name.toLowerCase()}">${player.rank_name}</div>
      <div class="player-points">${player.rank_points} pts</div>
    </div>
  `;
}

async function showPlayer(name) {
  const modal = document.getElementById('playerModal');
  const profileContainer = document.getElementById('playerProfile');
  
  modal.classList.remove('hidden');
  profileContainer.innerHTML = '<div class="loading">Loading player...</div>';
  
  try {
    const response = await fetch(`/api/player/${encodeURIComponent(name)}`);
    const player = await response.json();
    
    if (player.error) {
      profileContainer.innerHTML = '<div class="empty-state"><h3>Player not found</h3></div>';
      return;
    }
    
    profileContainer.innerHTML = `
      <div class="profile-header">
        <img class="profile-skin" src="${player.skinUrl}" alt="${player.minecraft_name}">
        <div class="profile-info">
          <h2>${player.minecraft_name}</h2>
          <div class="player-region">${player.region || 'Unknown Region'}</div>
        </div>
      </div>
      <h3 style="margin-bottom: 1rem;">Ranks</h3>
      <div class="profile-ranks">
        ${player.ranks.filter(r => r.gamemode.toLowerCase() === 'crystal').map(rank => `
          <div class="profile-rank-item">
            <span class="profile-gamemode">${rank.gamemode}</span>
            <span class="profile-rank-badge tier-badge ${rank.rank_name.toLowerCase()}">${rank.rank_name}</span>
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Error loading player:', error);
    profileContainer.innerHTML = '<div class="empty-state"><h3>Error loading player</h3></div>';
  }
}

function closeModal() {
  document.getElementById('playerModal').classList.add('hidden');
}

document.getElementById('playerModal').addEventListener('click', (e) => {
  if (e.target.id === 'playerModal') {
    closeModal();
  }
});

let searchTimeout;
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');

searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  const query = e.target.value.trim();
  
  if (query.length < 2) {
    searchResults.classList.remove('active');
    return;
  }
  
  searchTimeout = setTimeout(async () => {
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const results = await response.json();
      
      if (results.length === 0) {
        searchResults.classList.remove('active');
        return;
      }
      
      searchResults.innerHTML = results.map(player => `
        <div class="search-result-item" onclick="showPlayer('${player.minecraft_name}'); searchResults.classList.remove('active'); searchInput.value = '';">
          <img src="https://mc-heads.net/avatar/${player.minecraft_name}/24" alt="${player.minecraft_name}">
          <span>${player.minecraft_name}</span>
          <span style="color: var(--text-secondary); font-size: 0.8rem;">${player.region || ''}</span>
        </div>
      `).join('');
      
      searchResults.classList.add('active');
    } catch (error) {
      console.error('Search error:', error);
    }
  }, 300);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-container')) {
    searchResults.classList.remove('active');
  }
});

document.addEventListener('DOMContentLoaded', () => {
  loadRankings();
});
