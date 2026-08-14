export type ApiOptions = { signal?: AbortSignal };

async function request<T>(path: string, init?: RequestInit & ApiOptions): Promise<T> {
  const response = await fetch(path, { headers: { "Content-Type": "application/json", ...(init?.headers || {}) }, ...init });
  if (!response.ok) throw new Error(`API_${response.status}`);
  return response.json() as Promise<T>;
}

export const apiClient = {
  getPlayer: (id: string) => request(`/api/player/${encodeURIComponent(id)}`),
  createPlayer: (body: Record<string, unknown>) => request("/api/player", { method: "POST", body: JSON.stringify(body) }),
  updatePlayer: (id: string, body: Record<string, unknown>) => request(`/api/player/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
  getLevels: () => request("/api/levels"),
  getQuestions: (levelId: number) => request(`/api/levels/${levelId}/questions`),
  startGame: (body: Record<string, unknown>) => request("/api/games", { method: "POST", body: JSON.stringify(body) }),
  submitAnswer: (gameId: string, body: Record<string, unknown>) => request(`/api/games/${encodeURIComponent(gameId)}/answers`, { method: "POST", body: JSON.stringify(body) }),
  completeGame: (gameId: string, body: Record<string, unknown>) => request(`/api/games/${encodeURIComponent(gameId)}/complete`, { method: "POST", body: JSON.stringify(body) }),
  syncMultiplayerMatch: (body: Record<string, unknown>) => request("/api/multiplayer/matches", { method: "POST", body: JSON.stringify(body) }),
  getProgress: (id: string) => request(`/api/player/${encodeURIComponent(id)}/progress`),
  getAchievements: (id: string) => request(`/api/player/${encodeURIComponent(id)}/achievements`),
  getMissions: (id: string) => request(`/api/player/${encodeURIComponent(id)}/missions`),
  getSettings: (id: string) => request(`/api/player/${encodeURIComponent(id)}/settings`),
  updateSettings: (id: string, body: Record<string, unknown>) => request(`/api/player/${encodeURIComponent(id)}/settings`, { method: "PATCH", body: JSON.stringify(body) }),
};
