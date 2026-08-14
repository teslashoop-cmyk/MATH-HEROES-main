import { Router } from "express";
import { z } from "zod";
import type { MultiplayerMatchInput, Store } from "../data/store";

const id = z.string().min(1);
const playerPatch = z.object({ displayName: z.string().trim().min(1).max(40).optional(), heroId: z.number().int().min(1).max(20).optional(), xp: z.number().int().min(0).optional(), level: z.number().int().min(1).max(10).optional(), coins: z.number().int().min(0).optional(), stars: z.number().int().min(0).optional() }).strict();
const settingsPatch = z.object({ language: z.enum(["en", "fr", "ar"]).optional(), soundEnabled: z.boolean().optional(), musicEnabled: z.boolean().optional() }).strict();
const answerBody = z.object({ questionId: id, answer: z.number().int().nullable(), isCorrect: z.boolean(), responseTimeMs: z.number().int().min(0).max(60000) }).strict();
const completeBody = z.object({ status: z.enum(["victory", "defeat", "draw", "abandoned"]), score: z.number().int().min(0), ropePower: z.number().int().min(-100).max(100), correctAnswers: z.number().int().min(0), wrongAnswers: z.number().int().min(0), stars: z.number().int().min(0).max(3), xpEarned: z.number().int().min(0), coinsEarned: z.number().int().min(0) }).strict();
const multiplayerBody = z.object({ matchId: id, playerId: id, levelId: z.number().int().min(1).max(10), players: z.array(z.object({ id, name: z.string().trim().min(1).max(20), identifier: z.string().regex(/^[A-Z0-9-]{1,6}$/i), heroId: z.number().int().min(1).max(20) })).min(2).max(4), answers: z.array(z.object({ playerId: id, questionId: id, answer: z.number().int().nullable(), isCorrect: z.boolean(), responseTimeMs: z.number().int().min(0).max(10000).nullable(), submissionOrder: z.number().int().min(1).nullable() })).max(80) }).strict();

function asyncRoute(handler: (req: any, res: any) => Promise<void>) { return (req: any, res: any, next: any) => Promise.resolve(handler(req, res)).catch(next); }
function notFound(res: any) { res.status(404).json({ error: "Not found" }); }

export function createMathHeroesRouter(store: Store) {
  const router = Router();
  router.get("/player/:id", asyncRoute(async (req, res) => { const player = await store.getPlayer(req.params.id); return player ? res.json(player) : notFound(res); }));
  router.post("/player", asyncRoute(async (req, res) => { const body = playerPatch.parse(req.body || {}); res.status(201).json(await store.createPlayer(body)); }));
  router.patch("/player/:id", asyncRoute(async (req, res) => { const body = playerPatch.parse(req.body || {}); const player = await store.updatePlayer(req.params.id, body); return player ? res.json(player) : notFound(res); }));

  router.get("/levels", asyncRoute(async (_req, res) => res.json(await store.getLevels())));
  router.get("/levels/:id", asyncRoute(async (req, res) => { const level = await store.getLevel(Number(req.params.id)); return level ? res.json(level) : notFound(res); }));
  router.get("/levels/:id/questions", asyncRoute(async (req, res) => { const level = await store.getLevel(Number(req.params.id)); if (!level) return notFound(res); res.json(await store.getQuestions(level.id)); }));

  router.post("/games", asyncRoute(async (req, res) => { const body = z.object({ playerId: id, levelId: z.number().int().min(1).max(10), totalQuestions: z.number().int().min(1).max(20).optional() }).parse(req.body || {}); if (!await store.getPlayer(body.playerId) || !await store.getLevel(body.levelId)) return notFound(res); res.status(201).json(await store.startGame(body.playerId, body.levelId, body.totalQuestions)); }));
  router.get("/games/:id", asyncRoute(async (req, res) => { const game = await store.getGame(req.params.id); return game ? res.json(game) : notFound(res); }));
  router.post("/games/:id/answers", asyncRoute(async (req, res) => { const game = await store.getGame(req.params.id); if (!game) return notFound(res); if (game.status !== "playing") return res.status(409).json({ error: "Game is already complete" }); const body = answerBody.parse(req.body || {}); try { res.status(201).json(await store.addAnswer(game.id, { ...body, answer: body.answer ?? null })); } catch (error) { if (error instanceof Error && (error.message === "DUPLICATE_ANSWER" || (error as Error & { code?: string }).code === "23505")) return res.status(409).json({ error: "Question already answered" }); throw error; } }));
  router.post("/games/:id/complete", asyncRoute(async (req, res) => { const game = await store.getGame(req.params.id); if (!game) return notFound(res); const body = completeBody.parse(req.body || {}); const completed = await store.completeGame(game.id, body); res.json(completed); }));
  router.post("/multiplayer/matches", asyncRoute(async (req, res) => { const body = multiplayerBody.parse(req.body || {}) as MultiplayerMatchInput; if (!await store.getPlayer(body.playerId) || !await store.getLevel(body.levelId)) return notFound(res); try { res.status(201).json(await store.syncMultiplayerMatch(body)); } catch (error) { if (error instanceof Error && error.message === "DUPLICATE_MATCH_ANSWER") return res.status(409).json({ error: "Duplicate answer" }); if (error instanceof Error && error.message.startsWith("INVALID_")) return res.status(400).json({ error: "Invalid multiplayer match" }); throw error; } }));

  router.get("/player/:id/progress", asyncRoute(async (req, res) => res.json(await store.getProgress(req.params.id))));
  router.get("/player/:id/achievements", asyncRoute(async (req, res) => res.json(await store.getAchievements(req.params.id))));
  router.get("/player/:id/missions", asyncRoute(async (req, res) => res.json(await store.getMissions(req.params.id))));
  router.get("/player/:id/settings", asyncRoute(async (req, res) => { const settings = await store.getSettings(req.params.id); return settings ? res.json(settings) : notFound(res); }));
  router.patch("/player/:id/settings", asyncRoute(async (req, res) => res.json(await store.updateSettings(req.params.id, settingsPatch.parse(req.body || {})))));
  return router;
}
