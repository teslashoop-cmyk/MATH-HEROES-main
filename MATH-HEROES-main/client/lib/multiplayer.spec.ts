import { describe, expect, it } from "vitest";
import { heroes } from "@/data/heroes";
import { questionsForLevel } from "@/data/questions";
import { canSubmitMultiplayerAnswer, getMultiplayerWinner, hasFinalTie, scoreMultiplayerRound } from "./multiplayer";

const answer = (playerId: string, time: number | null, order: number | null, isCorrect: boolean) => ({ playerId, responseTimeMs: time, submissionOrder: order, isCorrect });

describe("local multiplayer scoring", () => {
  it("provides 20 unique questions for every selected level", () => {
    for (let level = 1; level <= 10; level += 1) {
      const questions = questionsForLevel(level);
      expect(questions.length).toBeGreaterThanOrEqual(20);
      expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
    }
  });

  it("keeps a scalable catalog with locked and unlocked heroes", () => {
    expect(heroes.length).toBeGreaterThanOrEqual(16);
    expect(heroes.some((hero) => hero.unlockLevel === 1)).toBe(true);
    expect(heroes.some((hero) => hero.unlockLevel > 1)).toBe(true);
  });

  it("awards 10, 8, 6, and 4 by response time", () => {
    const result = scoreMultiplayerRound([
      answer("p4", 3000, 4, true),
      answer("p2", 1200, 2, true),
      answer("p1", 800, 1, true),
      answer("p3", 2100, 3, true),
    ]);
    expect(result.map((item) => item.pointsAwarded)).toEqual([4, 8, 10, 6]);
  });

  it("excludes wrong answers from speed ranking", () => {
    const result = scoreMultiplayerRound([
      answer("p1", 100, 1, false),
      answer("p2", 1200, 2, true),
      answer("p3", 2100, 3, true),
      answer("p4", 3000, 4, true),
    ]);
    expect(result.map((item) => item.pointsAwarded)).toEqual([0, 10, 8, 6]);
  });

  it("gives timeout answers zero points", () => {
    const result = scoreMultiplayerRound([
      answer("p1", 800, 1, true),
      answer("p2", null, null, false),
      answer("p3", 2100, 2, true),
      answer("p4", null, null, false),
    ]);
    expect(result.map((item) => item.pointsAwarded)).toEqual([10, 0, 8, 0]);
  });

  it("uses submission order when response times are equal", () => {
    const result = scoreMultiplayerRound([
      answer("p2", 1000, 2, true),
      answer("p1", 1000, 1, true),
    ]);
    expect(result.map((item) => item.pointsAwarded)).toEqual([8, 10]);
  });

  it("detects final score ties without selecting a winner", () => {
    expect(hasFinalTie([100, 100, 80])).toBe(true);
    expect(hasFinalTie([100, 99, 80])).toBe(false);
  });

  it("rejects duplicate submissions and answers after timeout", () => {
    expect(canSubmitMultiplayerAnswer({ active: true, time: 10, roundResolved: false, alreadySubmitted: false })).toBe(true);
    expect(canSubmitMultiplayerAnswer({ active: true, time: 10, roundResolved: false, alreadySubmitted: true })).toBe(false);
    expect(canSubmitMultiplayerAnswer({ active: true, time: 0, roundResolved: false, alreadySubmitted: false })).toBe(false);
    expect(canSubmitMultiplayerAnswer({ active: true, time: 10, roundResolved: true, alreadySubmitted: false })).toBe(false);
  });

  it("selects only the player with the highest total as winner", () => {
    expect(getMultiplayerWinner([{ playerId: "p1", score: 22 }, { playerId: "p2", score: 20 }])?.playerId).toBe("p1");
    expect(getMultiplayerWinner([{ playerId: "p1", score: 100 }, { playerId: "p2", score: 100 }])).toBeUndefined();
  });
});
