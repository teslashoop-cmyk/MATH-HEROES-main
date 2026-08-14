import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { questionBank, questionsForLevel } from "../../client/data/questions";

export type Language = "en" | "fr" | "ar";
export type GameStatus = "playing" | "victory" | "defeat" | "draw" | "abandoned";

export type Player = {
  id: string;
  displayName: string;
  heroId: number;
  xp: number;
  level: number;
  coins: number;
  stars: number;
  createdAt: string;
  updatedAt: string;
};

export type Level = { id: number; name: string; topic: string; difficulty: string; orderIndex: number; isActive: boolean };
export type Question = { id: string; topic: string; difficulty: string; text: Record<Language, string>; explanation: Record<Language, string>; answers: number[]; correctAnswer: number; levelId: number };
export type Game = { id: string; clientMatchId?: string; playerId: string; levelId: number; status: GameStatus; score: number; ropePower: number; correctAnswers: number; wrongAnswers: number; totalQuestions: number; stars: number; xpEarned: number; coinsEarned: number; startedAt: string; completedAt: string | null };
export type GameAnswer = { id: string; gameId: string; questionId: string; answer: number | null; isCorrect: boolean; responseTimeMs: number; answeredAt: string };
export type Progress = { id: string; playerId: string; levelId: number; bestScore: number; bestStars: number; completed: boolean; attempts: number; updatedAt: string };
export type Achievement = { id: number; code: string; name: Record<Language, string>; description: Record<Language, string>; icon: string };
export type PlayerAchievement = { id: string; playerId: string; achievementId: number; unlockedAt: string };
export type Mission = { id: string; missionDate: string; type: string; target: number; rewardXp: number; rewardCoins: number };
export type PlayerMission = { id: string; playerId: string; missionId: string; progress: number; completed: boolean; completedAt: string | null };
export type Settings = { playerId: string; language: Language; soundEnabled: boolean; musicEnabled: boolean; updatedAt: string };

export interface GameCompleteInput { status: Exclude<GameStatus, "playing">; score: number; ropePower: number; correctAnswers: number; wrongAnswers: number; stars: number; xpEarned: number; coinsEarned: number }
export type MultiplayerMatchInput = { matchId: string; playerId: string; levelId: number; players: { id: string; name: string; identifier: string; heroId: number }[]; answers: { playerId: string; questionId: string; answer: number | null; isCorrect: boolean; responseTimeMs: number | null; submissionOrder: number | null }[] };
export interface Store {
  getPlayer(id: string): Promise<Player | null>;
  createPlayer(input: Partial<Pick<Player, "id" | "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>): Promise<Player>;
  updatePlayer(id: string, input: Partial<Pick<Player, "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>): Promise<Player | null>;
  getLevels(): Promise<Level[]>;
  getLevel(id: number): Promise<Level | null>;
  getQuestions(levelId: number): Promise<Question[]>;
  startGame(playerId: string, levelId: number, totalQuestions?: number): Promise<Game>;
  getGame(id: string): Promise<Game | null>;
  addAnswer(gameId: string, answer: Omit<GameAnswer, "id" | "gameId" | "answeredAt">): Promise<GameAnswer>;
  completeGame(id: string, input: GameCompleteInput): Promise<Game | null>;
  getProgress(playerId: string): Promise<Progress[]>;
  getAchievements(playerId: string): Promise<{ achievement: Achievement; unlockedAt: string }[]>;
  getMissions(playerId: string): Promise<{ mission: Mission; progress: PlayerMission }[]>;
  getSettings(playerId: string): Promise<Settings | null>;
  updateSettings(playerId: string, input: Partial<Pick<Settings, "language" | "soundEnabled" | "musicEnabled">>): Promise<Settings>;
  syncMultiplayerMatch(input: MultiplayerMatchInput): Promise<Game>;
}

const levels: Level[] = [
  [1, "Addition Easy", "addition", "easy"], [2, "Addition Easy", "addition", "easy"], [3, "Subtraction Easy", "subtraction", "easy"], [4, "Subtraction Easy", "subtraction", "easy"], [5, "Mixed Practice", "mixed", "medium"], [6, "Multiplication Easy", "multiplication", "easy"], [7, "Multiplication Medium", "multiplication", "medium"], [8, "Division Easy", "division", "easy"], [9, "Mixed Operations", "mixed", "medium"], [10, "Math Challenge", "mixed", "hard"],
].map(([id, name, topic, difficulty], index) => ({ id: id as number, name: name as string, topic: topic as string, difficulty: difficulty as string, orderIndex: index + 1, isActive: true }));

function validateMultiplayerMatch(input: MultiplayerMatchInput) {
  const playerIds = new Set(input.players.map((player) => player.id));
  const identifiers = input.players.map((player) => player.identifier.toUpperCase());
  const levelQuestionIds = new Set(questionsForLevel(input.levelId).map((question) => question.id));
  if (playerIds.size !== input.players.length || new Set(identifiers).size !== identifiers.length) throw new Error("INVALID_MATCH_PLAYERS");
  if (input.answers.some((answer) => !playerIds.has(answer.playerId) || !levelQuestionIds.has(answer.questionId))) throw new Error("INVALID_MATCH_ANSWER");
  const answerKeys = input.answers.map((answer) => `${answer.playerId}:${answer.questionId}`);
  if (new Set(answerKeys).size !== answerKeys.length) throw new Error("DUPLICATE_MATCH_ANSWER");

  const questionIds = new Set(input.answers.map((answer) => answer.questionId));
  if (questionIds.size !== 20 || input.answers.length !== input.players.length * 20) throw new Error("INVALID_MATCH_QUESTIONS");

  for (const questionId of questionIds) {
    const round = input.answers.filter((answer) => answer.questionId === questionId);
    if (round.length !== input.players.length || new Set(round.map((answer) => answer.playerId)).size !== input.players.length) throw new Error("INCOMPLETE_MATCH_ROUND");
    const submitted = round.filter((answer) => answer.answer !== null);
    if (submitted.some((answer) => answer.responseTimeMs === null || answer.submissionOrder === null)) throw new Error("INVALID_MATCH_ANSWER");
    if (round.filter((answer) => answer.answer === null).some((answer) => answer.responseTimeMs !== null || answer.submissionOrder !== null)) throw new Error("INVALID_MATCH_ANSWER");
    const submissionOrders = submitted.map((answer) => answer.submissionOrder);
    if (new Set(submissionOrders).size !== submissionOrders.length) throw new Error("INVALID_MATCH_ORDER");
  }
}

function pointsForAnswer(input: MultiplayerMatchInput, answer: MultiplayerMatchInput["answers"][number]) {
  const question = questionBank.find((candidate) => candidate.id === answer.questionId);
  if (!question || answer.answer !== question.correctAnswer) return 0;
  const ranked = input.answers.filter((candidate) => candidate.questionId === answer.questionId && question.correctAnswer === candidate.answer).sort((a, b) => (a.responseTimeMs ?? Number.MAX_SAFE_INTEGER) - (b.responseTimeMs ?? Number.MAX_SAFE_INTEGER) || (a.submissionOrder ?? Number.MAX_SAFE_INTEGER) - (b.submissionOrder ?? Number.MAX_SAFE_INTEGER));
  return [10, 8, 6, 4][ranked.indexOf(answer)] || 0;
}

function deriveMultiplayerResults(input: MultiplayerMatchInput) {
  validateMultiplayerMatch(input);
  const points = [10, 8, 6, 4];
  const byPlayer = new Map(input.players.map((player) => [player.id, { score: 0, correct: 0, wrong: 0, responseTotal: 0 }]));
  const accepted = input.answers.filter((answer, index, all) => all.findIndex((candidate) => candidate.playerId === answer.playerId && candidate.questionId === answer.questionId) === index);
  for (const group of new Set(accepted.map((answer) => answer.questionId))) {
    const round = accepted.filter((answer) => answer.questionId === group);
    const question = questionBank.find((candidate) => candidate.id === group);
    const correct = round.filter((answer) => question && answer.answer === question.correctAnswer).sort((a, b) => (a.responseTimeMs ?? Number.MAX_SAFE_INTEGER) - (b.responseTimeMs ?? Number.MAX_SAFE_INTEGER) || (a.submissionOrder ?? 0) - (b.submissionOrder ?? 0));
    round.forEach((answer) => { const stats = byPlayer.get(answer.playerId); if (!stats) return; const isCorrect = Boolean(question && answer.answer === question.correctAnswer); const rank = isCorrect ? correct.findIndex((candidate) => candidate.playerId === answer.playerId) : -1; stats.score += rank >= 0 ? points[rank] || 0 : 0; stats.correct += isCorrect ? 1 : 0; stats.wrong += isCorrect ? 0 : 1; stats.responseTotal += answer.responseTimeMs || 0; });
  }
  return input.players.map((player) => ({ player, stats: byPlayer.get(player.id)! })).sort((a, b) => b.stats.score - a.stats.score || a.player.identifier.localeCompare(b.player.identifier));
}

const achievements: Achievement[] = [
  ["FIRST_VICTORY", "First Victory", "First Victory", "Win your first match.", "Win your first match.", "Win your first match.", "🏆"], ["SPEED_MASTER", "Speed Master", "Speed Master", "Answer 5 questions quickly.", "Answer 5 questions quickly.", "Answer 5 questions quickly.", "⚡"], ["MATH_STARTER", "Math Starter", "Math Starter", "Answer 50 questions.", "Answer 50 questions.", "Answer 50 questions.", "🎯"], ["MATH_MASTER", "Math Master", "Math Master", "Answer 100 questions.", "Answer 100 questions.", "Answer 100 questions.", "🧠"], ["PERFECT_GAME", "Perfect Game", "Perfect Game", "Finish a match with 90% accuracy.", "Finish a match with 90% accuracy.", "Finish a match with 90% accuracy.", "💎"], ["COMBO_HERO", "Combo Hero", "Combo Hero", "Reach combo x5.", "Reach combo x5.", "Reach combo x5.", "🔥"], ["POWER_PULL_HERO", "Power Pull Hero", "Power Pull Hero", "Activate Power Pull.", "Activate Power Pull.", "Activate Power Pull.", "💪"], ["WIN_STREAK", "Win Streak", "Win Streak", "Win 3 matches.", "Win 3 matches.", "Win 3 matches.", "🏅"], ["THREE_STAR_HERO", "Three-Star Hero", "Three-Star Hero", "Earn 3 stars on a level.", "Earn 3 stars on a level.", "Earn 3 stars on a level.", "⭐"], ["LEVEL_MASTER", "Level Master", "Level Master", "Complete Math Forest.", "Complete Math Forest.", "Complete Math Forest.", "👑"],
].map(([code, en, fr, ar, den, dfr, dar, icon], index) => ({ id: index + 1, code: code as string, name: { en: en as string, fr: fr as string, ar: ar as string }, description: { en: den as string, fr: dfr as string, ar: dar as string }, icon: icon as string }));

export class MemoryStore implements Store {
  private players = new Map<string, Player>();
  private games = new Map<string, Game>();
  private answers = new Map<string, GameAnswer[]>();
  private progress = new Map<string, Progress>();
  private settings = new Map<string, Settings>();
  private playerAchievements: PlayerAchievement[] = [];
  private missions: Mission[] = [];
  private playerMissions: PlayerMission[] = [];

  async getPlayer(id: string) { return this.players.get(id) || null; }
  async createPlayer(input: Partial<Pick<Player, "id" | "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>) {
    const now = new Date().toISOString();
    const player: Player = { id: input.id || randomUUID(), displayName: input.displayName || "Math Hero", heroId: input.heroId || 1, xp: input.xp || 0, level: input.level || 1, coins: input.coins || 0, stars: input.stars || 0, createdAt: now, updatedAt: now };
    this.players.set(player.id, player);
    this.settings.set(player.id, { playerId: player.id, language: "en", soundEnabled: true, musicEnabled: true, updatedAt: now });
    return player;
  }
  async updatePlayer(id: string, input: Partial<Pick<Player, "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>) {
    const current = this.players.get(id); if (!current) return null;
    const player = { ...current, ...input, updatedAt: new Date().toISOString() }; this.players.set(id, player); return player;
  }
  async getLevels() { return levels; }
  async getLevel(id: number) { return levels.find((level) => level.id === id) || null; }
  async getQuestions(levelId: number) {
    return questionsForLevel(levelId).map((question) => ({
      id: question.id,
      topic: question.topic,
      difficulty: question.difficulty,
      text: question.text,
      explanation: question.explanation,
      answers: question.answers,
      correctAnswer: question.correctAnswer,
      levelId,
    }));
  }
  async startGame(playerId: string, levelId: number, totalQuestions = 20) { const game: Game = { id: randomUUID(), playerId, levelId, status: "playing", score: 0, ropePower: 0, correctAnswers: 0, wrongAnswers: 0, totalQuestions, stars: 0, xpEarned: 0, coinsEarned: 0, startedAt: new Date().toISOString(), completedAt: null }; this.games.set(game.id, game); this.answers.set(game.id, []); return game; }
  async getGame(id: string) { return this.games.get(id) || null; }
  async addAnswer(gameId: string, input: Omit<GameAnswer, "id" | "gameId" | "answeredAt">) { const list = this.answers.get(gameId) || []; if (list.some((item) => item.questionId === input.questionId)) throw new Error("DUPLICATE_ANSWER"); const answer = { ...input, id: randomUUID(), gameId, answeredAt: new Date().toISOString() }; list.push(answer); this.answers.set(gameId, list); return answer; }
  async completeGame(id: string, input: GameCompleteInput) { const game = this.games.get(id); if (!game) return null; if (game.status !== "playing") return game; const completed = { ...game, ...input, completedAt: new Date().toISOString() }; this.games.set(id, completed); const key = `${game.playerId}:${game.levelId}`; const previous = this.progress.get(key); this.progress.set(key, { id: previous?.id || randomUUID(), playerId: game.playerId, levelId: game.levelId, bestScore: Math.max(previous?.bestScore || 0, input.score), bestStars: Math.max(previous?.bestStars || 0, input.stars), completed: previous?.completed || input.status === "victory", attempts: (previous?.attempts || 0) + 1, updatedAt: new Date().toISOString() }); const player = await this.getPlayer(game.playerId); if (player && input.status === "victory") await this.updatePlayer(player.id, { xp: player.xp + input.xpEarned, coins: player.coins + input.coinsEarned, stars: player.stars + input.stars }); return completed; }
  async getProgress(playerId: string) { return Array.from(this.progress.values()).filter((item) => item.playerId === playerId); }
  async getAchievements(playerId: string) { return this.playerAchievements.filter((item) => item.playerId === playerId).map((item) => ({ achievement: achievements.find((achievement) => achievement.id === item.achievementId)!, unlockedAt: item.unlockedAt })); }
  async getMissions(playerId: string) { return this.playerMissions.filter((item) => item.playerId === playerId).map((progress) => ({ mission: this.missions.find((mission) => mission.id === progress.missionId)!, progress })); }
  async getSettings(playerId: string) { return this.settings.get(playerId) || null; }
  async updateSettings(playerId: string, input: Partial<Pick<Settings, "language" | "soundEnabled" | "musicEnabled">>) { const current = this.settings.get(playerId) || { playerId, language: "en" as Language, soundEnabled: true, musicEnabled: true, updatedAt: new Date().toISOString() }; const next = { ...current, ...input, updatedAt: new Date().toISOString() }; this.settings.set(playerId, next); return next; }
  async syncMultiplayerMatch(input: MultiplayerMatchInput) { const existing = Array.from(this.games.values()).find((game) => game.clientMatchId === input.matchId); if (existing) return existing; const results = deriveMultiplayerResults(input); const total = results.reduce((sum, result) => sum + result.stats.score, 0); const winner = results[0]; const game: Game = { id: randomUUID(), clientMatchId: input.matchId, playerId: input.playerId, levelId: input.levelId, status: "victory", score: total, ropePower: 0, correctAnswers: winner?.stats.correct || 0, wrongAnswers: winner?.stats.wrong || 0, totalQuestions: 20, stars: winner?.stats.score >= 150 ? 3 : winner?.stats.score >= 90 ? 2 : 1, xpEarned: 50, coinsEarned: 20, startedAt: new Date().toISOString(), completedAt: new Date().toISOString() }; this.games.set(game.id, game); return game; }
}

class PostgresStore implements Store {
  constructor(private readonly pool: Pool) {}
  private async one<T>(text: string, values: unknown[] = []) { const result = await this.pool.query<T>(text, values); return result.rows[0] || null; }
  async getPlayer(id: string) { const row = await this.one<any>("SELECT id, display_name AS \"displayName\", hero_id AS \"heroId\", xp, level, coins, stars, created_at AS \"createdAt\", updated_at AS \"updatedAt\" FROM players WHERE id=$1", [id]); return row; }
  async createPlayer(input: Partial<Pick<Player, "id" | "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>) { const row = await this.one<any>("INSERT INTO players (id, display_name, hero_id, xp, level, coins, stars) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, display_name AS \"displayName\", hero_id AS \"heroId\", xp, level, coins, stars, created_at AS \"createdAt\", updated_at AS \"updatedAt\"", [input.id || randomUUID(), input.displayName || "Math Hero", input.heroId || 1, input.xp || 0, input.level || 1, input.coins || 0, input.stars || 0]); await this.pool.query("INSERT INTO player_settings (player_id) VALUES ($1) ON CONFLICT DO NOTHING", [row.id]); return row; }
  async updatePlayer(id: string, input: Partial<Pick<Player, "displayName" | "heroId" | "xp" | "level" | "coins" | "stars">>) { const entries = Object.entries(input); if (!entries.length) return this.getPlayer(id); const columns: Record<string, string> = { displayName: "display_name", heroId: "hero_id", xp: "xp", level: "level", coins: "coins", stars: "stars" }; const sets = entries.map(([key], index) => `${columns[key]}=$${index + 2}`).join(", "); return this.one<any>(`UPDATE players SET ${sets}, updated_at=NOW() WHERE id=$1 RETURNING id, display_name AS \"displayName\", hero_id AS \"heroId\", xp, level, coins, stars, created_at AS \"createdAt\", updated_at AS \"updatedAt\"`, [id, ...entries.map(([, value]) => value)]); }
  async getLevels() { const result = await this.pool.query<any>("SELECT id, name, topic, difficulty, order_index AS \"orderIndex\", is_active AS \"isActive\" FROM levels WHERE is_active=true ORDER BY order_index"); return result.rows; }
  async getLevel(id: number) { return this.one<any>("SELECT id, name, topic, difficulty, order_index AS \"orderIndex\", is_active AS \"isActive\" FROM levels WHERE id=$1", [id]); }
  async getQuestions(levelId: number) { const result = await this.pool.query<any>("SELECT id, topic, difficulty, jsonb_build_object('en',question_en,'fr',question_fr,'ar',question_ar) AS text, jsonb_build_object('en',explanation_en,'fr',explanation_fr,'ar',explanation_ar) AS explanation, answers, correct_answer AS \"correctAnswer\", level_id AS \"levelId\" FROM questions WHERE level_id=$1 ORDER BY id", [levelId]); return result.rows.map((row) => ({ ...row, answers: Array.isArray(row.answers) ? row.answers : JSON.parse(row.answers) })); }
  async startGame(playerId: string, levelId: number, totalQuestions = 20) { return this.one<any>("INSERT INTO games (id, player_id, level_id, total_questions) VALUES ($1,$2,$3,$4) RETURNING id, player_id AS \"playerId\", level_id AS \"levelId\", status, score, rope_power AS \"ropePower\", correct_answers AS \"correctAnswers\", wrong_answers AS \"wrongAnswers\", total_questions AS \"totalQuestions\", stars, xp_earned AS \"xpEarned\", coins_earned AS \"coinsEarned\", started_at AS \"startedAt\", completed_at AS \"completedAt\"", [randomUUID(), playerId, levelId, totalQuestions]); }
  async getGame(id: string) { return this.one<any>("SELECT id, player_id AS \"playerId\", level_id AS \"levelId\", status, score, rope_power AS \"ropePower\", correct_answers AS \"correctAnswers\", wrong_answers AS \"wrongAnswers\", total_questions AS \"totalQuestions\", stars, xp_earned AS \"xpEarned\", coins_earned AS \"coinsEarned\", started_at AS \"startedAt\", completed_at AS \"completedAt\" FROM games WHERE id=$1", [id]); }
  async addAnswer(gameId: string, input: Omit<GameAnswer, "id" | "gameId" | "answeredAt">) { const row = await this.one<any>("INSERT INTO game_answers (id, game_id, question_id, answer, is_correct, response_time_ms) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, game_id AS \"gameId\", question_id AS \"questionId\", answer, is_correct AS \"isCorrect\", response_time_ms AS \"responseTimeMs\", answered_at AS \"answeredAt\"", [randomUUID(), gameId, input.questionId, input.answer, input.isCorrect, input.responseTimeMs]); return row; }
  async completeGame(id: string, input: GameCompleteInput) { const client = await this.pool.connect(); try { await client.query("BEGIN"); const game = await client.query<any>("SELECT * FROM games WHERE id=$1 FOR UPDATE", [id]); if (!game.rowCount) { await client.query("ROLLBACK"); return null; } if (game.rows[0].status !== "playing") { await client.query("COMMIT"); return this.getGame(id); } const row = await client.query<any>("UPDATE games SET status=$2, score=$3, rope_power=$4, correct_answers=$5, wrong_answers=$6, stars=$7, xp_earned=$8, coins_earned=$9, completed_at=NOW() WHERE id=$1 RETURNING id, player_id AS \"playerId\", level_id AS \"levelId\", status, score, rope_power AS \"ropePower\", correct_answers AS \"correctAnswers\", wrong_answers AS \"wrongAnswers\", total_questions AS \"totalQuestions\", stars, xp_earned AS \"xpEarned\", coins_earned AS \"coinsEarned\", started_at AS \"startedAt\", completed_at AS \"completedAt\"", [id, input.status, input.score, input.ropePower, input.correctAnswers, input.wrongAnswers, input.stars, input.xpEarned, input.coinsEarned]); await client.query("INSERT INTO player_progress (id, player_id, level_id, best_score, best_stars, completed, attempts) VALUES ($1,$2,$3,$4,$5,$6,1) ON CONFLICT (player_id, level_id) DO UPDATE SET best_score=GREATEST(player_progress.best_score, EXCLUDED.best_score), best_stars=GREATEST(player_progress.best_stars, EXCLUDED.best_stars), completed=player_progress.completed OR EXCLUDED.completed, attempts=player_progress.attempts+1, updated_at=NOW()", [randomUUID(), row.rows[0].playerId, row.rows[0].levelId, input.score, input.stars, input.status === "victory"]); if (input.status === "victory") await client.query("UPDATE players SET xp=xp+$2, coins=coins+$3, stars=stars+$4, updated_at=NOW() WHERE id=$1", [row.rows[0].playerId, input.xpEarned, input.coinsEarned, input.stars]); await client.query("COMMIT"); return row.rows[0]; } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); } }
  async getProgress(playerId: string) { const result = await this.pool.query<any>("SELECT id, player_id AS \"playerId\", level_id AS \"levelId\", best_score AS \"bestScore\", best_stars AS \"bestStars\", completed, attempts, updated_at AS \"updatedAt\" FROM player_progress WHERE player_id=$1 ORDER BY level_id", [playerId]); return result.rows; }
  async getAchievements(playerId: string) { const result = await this.pool.query<any>("SELECT a.id, a.code, a.name_en, a.name_fr, a.name_ar, a.description_en, a.description_fr, a.description_ar, a.icon, pa.unlocked_at AS \"unlockedAt\" FROM player_achievements pa JOIN achievements a ON a.id=pa.achievement_id WHERE pa.player_id=$1 ORDER BY pa.unlocked_at", [playerId]); return result.rows.map((row) => ({ achievement: { id: row.id, code: row.code, name: { en: row.name_en, fr: row.name_fr, ar: row.name_ar }, description: { en: row.description_en, fr: row.description_fr, ar: row.description_ar }, icon: row.icon }, unlockedAt: row.unlockedAt })); }
  async getMissions(playerId: string) { const result = await this.pool.query<any>("SELECT dm.id AS mission_id, dm.mission_date AS \"missionDate\", dm.type, dm.target, dm.reward_xp AS \"rewardXp\", dm.reward_coins AS \"rewardCoins\", pm.id, pm.progress, pm.completed, pm.completed_at AS \"completedAt\" FROM player_missions pm JOIN daily_missions dm ON dm.id=pm.mission_id WHERE pm.player_id=$1", [playerId]); return result.rows.map((row) => ({ mission: { id: row.mission_id, missionDate: row.missionDate, type: row.type, target: row.target, rewardXp: row.rewardXp, rewardCoins: row.rewardCoins }, progress: { id: row.id, playerId, missionId: row.mission_id, progress: row.progress, completed: row.completed, completedAt: row.completedAt } })); }
  async getSettings(playerId: string) { return this.one<any>("SELECT player_id AS \"playerId\", language, sound_enabled AS \"soundEnabled\", music_enabled AS \"musicEnabled\", updated_at AS \"updatedAt\" FROM player_settings WHERE player_id=$1", [playerId]); }
  async updateSettings(playerId: string, input: Partial<Pick<Settings, "language" | "soundEnabled" | "musicEnabled">>) { const current = await this.getSettings(playerId); const next = { language: input.language ?? current?.language ?? "en", soundEnabled: input.soundEnabled ?? current?.soundEnabled ?? true, musicEnabled: input.musicEnabled ?? current?.musicEnabled ?? true }; return this.one<any>("INSERT INTO player_settings (player_id, language, sound_enabled, music_enabled) VALUES ($1,$2,$3,$4) ON CONFLICT (player_id) DO UPDATE SET language=EXCLUDED.language, sound_enabled=EXCLUDED.sound_enabled, music_enabled=EXCLUDED.music_enabled, updated_at=NOW() RETURNING player_id AS \"playerId\", language, sound_enabled AS \"soundEnabled\", music_enabled AS \"musicEnabled\", updated_at AS \"updatedAt\"", [playerId, next.language, next.soundEnabled, next.musicEnabled]); }
  async syncMultiplayerMatch(input: MultiplayerMatchInput) { const client = await this.pool.connect(); try { await client.query("BEGIN"); const existing = await client.query<any>("SELECT id FROM games WHERE player_id=$1 AND client_match_id=$2", [input.playerId, input.matchId]); if (existing.rowCount) { await client.query("COMMIT"); return (await this.getGame(existing.rows[0].id))!; } const gameId = randomUUID(); const results = deriveMultiplayerResults(input); const winner = results[0]; const total = results.reduce((sum, result) => sum + result.stats.score, 0); const game = await client.query<any>("INSERT INTO games (id, player_id, level_id, game_mode, client_match_id, status, score, correct_answers, wrong_answers, total_questions, stars, xp_earned, coins_earned, completed_at) VALUES ($1,$2,$3,'local_multiplayer',$4,$5,$6,$7,$8,20,$9,50,20,NOW()) RETURNING id, player_id AS \"playerId\", level_id AS \"levelId\", game_mode AS \"gameMode\", status, score, rope_power AS \"ropePower\", correct_answers AS \"correctAnswers\", wrong_answers AS \"wrongAnswers\", total_questions AS \"totalQuestions\", stars, xp_earned AS \"xpEarned\", coins_earned AS \"coinsEarned\", started_at AS \"startedAt\", completed_at AS \"completedAt\"", [gameId, input.playerId, input.levelId, input.matchId, results.length > 1 && results[0].stats.score === results[1].stats.score ? "draw" : "victory", total, winner?.stats.correct || 0, winner?.stats.wrong || 0, winner?.stats.score >= 150 ? 3 : winner?.stats.score >= 90 ? 2 : 1]); for (const [index, result] of results.entries()) await client.query("INSERT INTO match_players (id, game_id, player_id, display_name, player_identifier, hero_id, final_score, correct_answers, wrong_answers, average_response_time, placement) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)", [randomUUID(), gameId, null, result.player.name, result.player.identifier, result.player.heroId, result.stats.score, result.stats.correct, result.stats.wrong, result.stats.correct ? Math.round(result.stats.responseTotal / result.stats.correct) : 0, index + 1]); for (const answer of input.answers) { const question = questionBank.find((candidate) => candidate.id === answer.questionId); await client.query("INSERT INTO game_answers (id, game_id, question_id, answer, player_id, is_correct, response_time_ms, submission_order, points_awarded) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [randomUUID(), gameId, answer.questionId, answer.answer, null, Boolean(question && answer.answer === question.correctAnswer), answer.responseTimeMs || 0, answer.submissionOrder, pointsForAnswer(input, answer)]); } await client.query("COMMIT"); return game.rows[0]; } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); } }
}

export function createMemoryStore() { return new MemoryStore(); }
export function createPostgresStore(pool: Pool): Store { return new PostgresStore(pool); }
export { levels, achievements };
