import { JSONFilePreset } from 'lowdb/node';

const defaultData = { players: [] };
const db = await JSONFilePreset('htl_data.json', defaultData);

export async function addHtlPlayer(player) {
  await db.read();
  const index = db.data.players.findIndex(p => p.discordId === player.discordId && p.tier === player.tier);
  if (index === -1) {
    db.data.players.push(player);
    await db.write();
  }
}

export async function removeHtlPlayer(discordId, tier) {
  await db.read();
  db.data.players = db.data.players.filter(p => !(p.discordId === discordId && p.tier === tier));
  await db.write();
}

export async function getHtlPlayers() {
  await db.read();
  return db.data.players;
}
