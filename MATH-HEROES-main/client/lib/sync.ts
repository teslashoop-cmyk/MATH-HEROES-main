import { apiClient } from "./api";

const playerKey = "math-heroes-player-id";
const queueKey = "math-heroes-sync-queue";
type PendingAction = { id: string; type: "player" | "multiplayer"; payload: Record<string, unknown> };

function readQueue(): PendingAction[] {
  try { return JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch { return []; }
}
function writeQueue(queue: PendingAction[]) { localStorage.setItem(queueKey, JSON.stringify(queue)); }
export function getPlayerId() { return localStorage.getItem(playerKey); }
function setPlayerId(id: string) { localStorage.setItem(playerKey, id); }

export type LocalProgressSnapshot = {
  xp: number; coins: number; stars: number; unlocked: number; hero: number;
};

export async function syncLocalProgress(snapshot: LocalProgressSnapshot) {
  const payload = { displayName: "Math Hero", heroId: snapshot.hero + 1, xp: snapshot.xp, level: snapshot.unlocked, coins: snapshot.coins, stars: snapshot.stars };
  const existing = getPlayerId();
  try {
    if (existing) await apiClient.updatePlayer(existing, payload);
    else {
      const player = await apiClient.createPlayer(payload) as { id: string };
      setPlayerId(player.id);
    }
    await flushSyncQueue();
  } catch {
    const queue = readQueue();
    if (!queue.some((action) => action.type === "player")) queue.push({ id: `${Date.now()}`, type: "player", payload });
    else queue[queue.length - 1] = { ...queue[queue.length - 1], payload };
    writeQueue(queue);
  }
}

export async function queueMultiplayerMatch(match: Record<string, unknown>) {
  const payload: Record<string, unknown> = { ...match, playerId: getPlayerId() || match.playerId };
  try {
    if (!getPlayerId()) throw new Error("PLAYER_NOT_READY");
    await apiClient.syncMultiplayerMatch(payload);
  } catch {
    const queue = readQueue();
    const matchId = typeof payload.matchId === "string" ? payload.matchId : "";
    const existing = queue.findIndex((action) => action.type === "multiplayer" && action.payload.matchId === matchId);
    if (existing >= 0) queue[existing] = { ...queue[existing], payload };
    else queue.push({ id: `${Date.now()}-multiplayer`, type: "multiplayer", payload });
    writeQueue(queue);
  }
}

export async function flushSyncQueue() {
  const playerId = getPlayerId();
  if (!playerId) return;
  const remaining = readQueue();
  while (remaining.length) {
    const action = remaining[0];
    try {
      if (action.type === "player") await apiClient.updatePlayer(playerId, action.payload);
      if (action.type === "multiplayer") await apiClient.syncMultiplayerMatch({ ...action.payload, playerId });
    } catch {
      writeQueue(remaining);
      return;
    }
    remaining.shift();
    writeQueue(remaining);
  }
}
