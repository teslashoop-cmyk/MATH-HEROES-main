import { describe, expect, it } from "vitest";
import { questionsForLevel } from "../../client/data/questions";
import { createMemoryStore } from "./store";

describe("Math Heroes backend store", () => {
  it("creates players and prevents duplicate game answers", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ displayName: "Hero", heroId: 1 });
    const game = await store.startGame(player.id, 1);
    await store.addAnswer(game.id, { questionId: "addition_easy_001", answer: 5, isCorrect: true, responseTimeMs: 800 });
    await expect(store.addAnswer(game.id, { questionId: "addition_easy_001", answer: 5, isCorrect: true, responseTimeMs: 800 })).rejects.toThrow("DUPLICATE_ANSWER");
  });

  it("derives multiplayer points and syncs a match once", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ heroId: 1 });
    const questions = questionsForLevel(1);
    const match = { matchId: "qa-match", playerId: player.id, levelId: 1, players: [{ id: "p1", name: "Alex", identifier: "P1", heroId: 1 }, { id: "p2", name: "Sara", identifier: "P2", heroId: 2 }], answers: questions.flatMap((question, index) => [{ playerId: "p1", questionId: question.id, answer: question.correctAnswer, isCorrect: true, responseTimeMs: 800, submissionOrder: index * 2 + 1 }, { playerId: "p2", questionId: question.id, answer: question.correctAnswer, isCorrect: true, responseTimeMs: 1200, submissionOrder: index * 2 + 2 }]) };
    const first = await store.syncMultiplayerMatch(match);
    const second = await store.syncMultiplayerMatch(match);
    expect(first.id).toBe(second.id);
    expect(first.score).toBe(360);
  });

  it("recalculates points from canonical answers instead of client correctness", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ heroId: 1 });
    const questions = questionsForLevel(1);
    const match = {
      matchId: "tampered-score-match",
      playerId: player.id,
      levelId: 1,
      players: [
        { id: "p1", name: "Alex", identifier: "P1", heroId: 1 },
        { id: "p2", name: "Sara", identifier: "P2", heroId: 2 },
      ],
      answers: questions.flatMap((question, index) => [
        { playerId: "p1", questionId: question.id, answer: question.answers.find((answer) => answer !== question.correctAnswer)!, isCorrect: true, responseTimeMs: 800, submissionOrder: index * 2 + 1 },
        { playerId: "p2", questionId: question.id, answer: question.correctAnswer, isCorrect: false, responseTimeMs: 1200, submissionOrder: index * 2 + 2 },
      ]),
    };

    expect((await store.syncMultiplayerMatch(match)).score).toBe(200);
  });

  it("rejects incomplete multiplayer rounds", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ heroId: 1 });
    await expect(store.syncMultiplayerMatch({
      matchId: "incomplete-match",
      playerId: player.id,
      levelId: 1,
      players: [{ id: "p1", name: "Alex", identifier: "P1", heroId: 1 }, { id: "p2", name: "Sara", identifier: "P2", heroId: 2 }],
      answers: questionsForLevel(1).map((question, index) => ({ playerId: "p1", questionId: question.id, answer: question.correctAnswer, isCorrect: true, responseTimeMs: 800, submissionOrder: index + 1 })),
    })).rejects.toThrow("INVALID_MATCH_QUESTIONS");
  });

  it("rejects duplicate player-question records", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ heroId: 1 });
    await expect(store.syncMultiplayerMatch({ matchId: "duplicate-match", playerId: player.id, levelId: 1, players: [{ id: "p1", name: "Alex", identifier: "P1", heroId: 1 }, { id: "p2", name: "Sara", identifier: "P2", heroId: 2 }], answers: [{ playerId: "p1", questionId: "addition_easy_001", answer: 5, isCorrect: true, responseTimeMs: 800, submissionOrder: 1 }, { playerId: "p1", questionId: "addition_easy_001", answer: 5, isCorrect: true, responseTimeMs: 900, submissionOrder: 2 }] })).rejects.toThrow("DUPLICATE_MATCH_ANSWER");
  });

  it("makes completion idempotent and never downgrades best stars", async () => {
    const store = createMemoryStore();
    const player = await store.createPlayer({ heroId: 1 });
    const first = await store.startGame(player.id, 1);
    const result = { status: "victory" as const, score: 900, ropePower: 100, correctAnswers: 18, wrongAnswers: 2, stars: 3, xpEarned: 50, coinsEarned: 20 };
    await store.completeGame(first.id, result);
    const repeated = await store.completeGame(first.id, { ...result, stars: 1, xpEarned: 1000, coinsEarned: 1000 });
    expect(repeated?.stars).toBe(3);
    expect((await store.getPlayer(player.id))?.xp).toBe(50);
    const second = await store.startGame(player.id, 1);
    await store.completeGame(second.id, { ...result, stars: 1 });
    expect((await store.getProgress(player.id))[0].bestStars).toBe(3);
  });
});
