export type ScoringAnswer = {
  playerId: string;
  responseTimeMs: number | null;
  submissionOrder: number | null;
  isCorrect: boolean;
  pointsAwarded?: number;
};

export function scoreMultiplayerRound<T extends ScoringAnswer>(answers: T[]) {
  const points = [10, 8, 6, 4];
  const correct = answers
    .filter((answer) => answer.isCorrect)
    .sort((a, b) => (a.responseTimeMs ?? Number.MAX_SAFE_INTEGER) - (b.responseTimeMs ?? Number.MAX_SAFE_INTEGER) || (a.submissionOrder ?? Number.MAX_SAFE_INTEGER) - (b.submissionOrder ?? Number.MAX_SAFE_INTEGER));
  return answers.map((answer) => ({
    ...answer,
    pointsAwarded: answer.isCorrect ? points[correct.indexOf(answer)] || 0 : 0,
  }));
}

export function hasFinalTie(scores: number[]) {
  return scores.length > 1 && scores[0] === scores[1];
}

export function getMultiplayerWinner<T extends { score: number }>(players: T[]) {
  const highestScore = Math.max(...players.map((player) => player.score));
  const leaders = players.filter((player) => player.score === highestScore);
  return leaders.length === 1 ? leaders[0] : undefined;
}

export function canSubmitMultiplayerAnswer(input: { active: boolean; time: number; roundResolved: boolean; alreadySubmitted: boolean }) {
  return input.active && input.time > 0 && !input.roundResolved && !input.alreadySubmitted;
}
