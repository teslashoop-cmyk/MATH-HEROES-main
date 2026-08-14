import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { useI18n } from "@/lib/i18n";
import { flushSyncQueue, queueMultiplayerMatch, syncLocalProgress } from "@/lib/sync";
import { questionsForLevel, type Language as QuestionLanguage } from "@/data/questions";
import { heroes, type Hero } from "@/data/heroes";
import { GameModeView, MultiplayerGameView, MultiplayerResultView, MultiplayerSetupView } from "@/components/LocalMultiplayer";
import { canSubmitMultiplayerAnswer, hasFinalTie, scoreMultiplayerRound } from "@/lib/multiplayer";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Home,
  Lock,
  Medal,
  Pause,
  Play,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

type Tab = "home" | "worlds" | "heroes" | "rewards" | "progress" | "settings";
type GameState = "MENU" | "CHARACTER_SELECT" | "LEVEL_SELECT" | "COUNTDOWN" | "PLAYING" | "PAUSED" | "RESULT" | "REWARDS";
type GameMode = "solo" | "local_multiplayer";
type MultiplayerPlayer = { id: string; name: string; identifier: string; heroIndex: number; color: string; score: number; answered: number; correct: number; wrong: number; totalResponseTimeMs: number; fastestCorrectMs: number | null; placements: number[] };
type MultiplayerAnswer = { playerId: string; questionId: string; answer: number | null; isCorrect: boolean; responseTimeMs: number | null; submissionOrder: number | null; pointsAwarded: number };

const playerColors = ["#6048E8", "#F43F5E", "#0EA5E9", "#F6A623"];
const defaultMultiplayerPlayers = (count: number): MultiplayerPlayer[] => Array.from({ length: count }, (_, index) => ({ id: `player-${index + 1}`, name: "", identifier: `P${index + 1}`, heroIndex: index, color: playerColors[index], score: 0, answered: 0, correct: 0, wrong: 0, totalResponseTimeMs: 0, fastestCorrectMs: null, placements: [] }));
type Question = { id?: string; text: string; answers: number[]; correct: number; topic: string; difficulty: string; explanation?: string };
type Achievement = { id: string; title: string; description: string; icon: string; unlocked: boolean; unlockedAt: string | null };
type QuestionStat = { timesShown: number; timesCorrect: number; timesWrong: number; averageResponseTime: number };
type SaveData = { xp: number; coins: number; stars: number; unlocked: number; hero: number; answered: number; best: number; correct: number; wrong: number; completed: number[]; bestStars: Record<number, number>; questionStats: Record<string, QuestionStat>; achievements: Achievement[]; gamesPlayed: number; gamesWon: number; multiplayerGamesPlayed: number; winStreak: number; fastAnswers: number; maxCombo: number };


const questions: Question[] = [
  ["2 + 3 = ?", [4, 5, 6, 7], 5, "Addition", "Easy"], ["5 + 4 = ?", [8, 9, 10, 11], 9, "Addition", "Easy"], ["8 - 3 = ?", [4, 5, 6, 7], 5, "Subtraction", "Easy"], ["2 × 4 = ?", [6, 8, 10, 12], 8, "Multiplication", "Easy"],
  ["7 + 6 = ?", [11, 12, 13, 14], 13, "Addition", "Easy"], ["10 - 7 = ?", [2, 3, 4, 5], 3, "Subtraction", "Easy"], ["3 × 3 = ?", [6, 8, 9, 12], 9, "Multiplication", "Easy"], ["12 ÷ 3 = ?", [3, 4, 5, 6], 4, "Division", "Easy"],
  ["9 + 8 = ?", [15, 16, 17, 18], 17, "Addition", "Easy"], ["14 - 6 = ?", [6, 7, 8, 9], 8, "Subtraction", "Easy"], ["4 × 5 = ?", [18, 20, 22, 24], 20, "Multiplication", "Easy"], ["20 ÷ 4 = ?", [4, 5, 6, 7], 5, "Division", "Easy"],
  ["27 + 18 = ?", [43, 44, 45, 46], 45, "Addition", "Medium"], ["45 - 19 = ?", [24, 25, 26, 27], 26, "Subtraction", "Medium"], ["7 × 8 = ?", [48, 54, 56, 64], 56, "Multiplication", "Medium"], ["48 ÷ 6 = ?", [6, 7, 8, 9], 8, "Division", "Medium"],
  ["36 + 29 = ?", [63, 64, 65, 66], 65, "Addition", "Medium"], ["72 - 38 = ?", [32, 33, 34, 35], 34, "Subtraction", "Medium"], ["9 × 6 = ?", [45, 52, 54, 56], 54, "Multiplication", "Medium"], ["81 ÷ 9 = ?", [7, 8, 9, 10], 9, "Division", "Medium"],
  ["125 + 278 = ?", [393, 403, 413, 423], 403, "Addition", "Hard"], ["450 - 187 = ?", [253, 263, 273, 283], 263, "Subtraction", "Hard"], ["14 × 16 = ?", [214, 224, 234, 244], 224, "Multiplication", "Hard"], ["144 ÷ 12 = ?", [10, 11, 12, 13], 12, "Division", "Hard"],
  ["236 + 187 = ?", [413, 423, 433, 443], 423, "Addition", "Hard"], ["600 - 245 = ?", [345, 355, 365, 375], 355, "Subtraction", "Hard"], ["18 × 12 = ?", [196, 206, 216, 226], 216, "Multiplication", "Hard"], ["225 ÷ 15 = ?", [13, 14, 15, 16], 15, "Division", "Hard"],
  ["42 + 35 = ?", [75, 76, 77, 78], 77, "Addition", "Medium"], ["90 - 47 = ?", [41, 42, 43, 44], 43, "Subtraction", "Medium"], ["11 × 7 = ?", [67, 77, 87, 97], 77, "Multiplication", "Medium"], ["100 ÷ 10 = ?", [8, 9, 10, 11], 10, "Division", "Easy"],
  ["16 + 16 = ?", [30, 31, 32, 33], 32, "Addition", "Easy"], ["25 - 9 = ?", [14, 15, 16, 17], 16, "Subtraction", "Easy"], ["12 × 4 = ?", [36, 48, 52, 56], 48, "Multiplication", "Medium"], ["63 ÷ 7 = ?", [7, 8, 9, 10], 9, "Division", "Easy"],
  ["58 + 24 = ?", [80, 81, 82, 83], 82, "Addition", "Medium"], ["120 - 55 = ?", [55, 65, 75, 85], 65, "Subtraction", "Medium"], ["15 × 6 = ?", [80, 90, 100, 110], 90, "Multiplication", "Medium"], ["96 ÷ 8 = ?", [10, 11, 12, 13], 12, "Division", "Medium"],
].map(([text, answers, correct, topic, difficulty]) => ({ text: text as string, answers: answers as number[], correct: correct as number, topic: topic as string, difficulty: difficulty as string }));

const achievementCatalog = [
  ["FIRST_VICTORY", "First Victory", "Win your first match.", "🏆"], ["SPEED_MASTER", "Speed Master", "Answer 5 questions quickly.", "⚡"], ["MATH_STARTER", "Math Starter", "Answer 50 questions.", "🎯"], ["MATH_MASTER", "Math Master", "Answer 100 questions.", "🧠"], ["PERFECT_GAME", "Perfect Game", "Finish a match with 90% accuracy.", "💎"], ["COMBO_HERO", "Combo Hero", "Reach combo x5.", "🔥"], ["POWER_PULL_HERO", "Power Pull Hero", "Activate Power Pull.", "💪"], ["WIN_STREAK", "Win Streak", "Win 3 matches.", "🏅"], ["THREE_STAR_HERO", "Three-Star Hero", "Earn 3 stars on a level.", "⭐"], ["LEVEL_MASTER", "Level Master", "Complete Math Forest.", "👑"], ["MULTIPLAYER_STARTER", "Multiplayer Starter", "Complete a local multiplayer match.", "👥"], ["WIN_FIRST_MULTIPLAYER", "Multiplayer Winner", "Win your first local multiplayer match.", "🏆"], ["SPEED_CHAMPION", "Speed Champion", "Earn first place answers.", "⚡"], ["FASTEST_ANSWER", "Fastest Answer", "Give the fastest correct answer.", "🚀"], ["MULTIPLAYER_MASTER", "Multiplayer Master", "Complete 10 local multiplayer matches.", "👑"], ["TOP_SCORER", "Top Scorer", "Finish as the top scorer.", "🥇"], ["COMEBACK_HERO", "Comeback Hero", "Come from behind to win.", "🔄"]
].map(([id, title, description, icon]) => ({ id, title, description, icon, unlocked: false, unlockedAt: null } as Achievement));
const initialSave: SaveData = { xp: 120, coins: 340, stars: 8, unlocked: 1, hero: 0, answered: 0, best: 0, correct: 0, wrong: 0, completed: [], bestStars: {}, questionStats: {}, achievements: achievementCatalog, gamesPlayed: 0, gamesWon: 0, multiplayerGamesPlayed: 0, winStreak: 0, fastAnswers: 0, maxCombo: 0 };
const levels = ["Addition Easy", "Addition Easy", "Subtraction Easy", "Subtraction Easy", "Mixed Practice", "Multiplication Easy", "Multiplication Easy", "Division Easy", "Mixed Operations", "Math Challenge"];

function getSaved(): SaveData {
  try {
    const saved = JSON.parse(localStorage.getItem("math-heroes-save") || "null");
    const savedAchievements = saved?.achievements || [];
    const achievements = achievementCatalog.map((achievement) => savedAchievements.find((item: Achievement) => item.id === achievement.id) || achievement);
    return { ...initialSave, ...saved, completed: saved?.completed || [], bestStars: saved?.bestStars || {}, questionStats: saved?.questionStats || {}, achievements };
  } catch { return initialSave; }
}
function shuffle<T>(items: T[]) { return [...items].sort(() => Math.random() - 0.5); }
function recordQuestionStat(stats: Record<string, QuestionStat>, id: string, correct: boolean, responseTime: number) { const previous = stats[id] || { timesShown: 0, timesCorrect: 0, timesWrong: 0, averageResponseTime: 0 }; const timesShown = previous.timesShown + 1; return { ...stats, [id]: { timesShown, timesCorrect: previous.timesCorrect + (correct ? 1 : 0), timesWrong: previous.timesWrong + (correct ? 0 : 1), averageResponseTime: ((previous.averageResponseTime * previous.timesShown) + responseTime) / timesShown } }; }
function unlockAchievements(existing: Achievement[], metrics: { gamesWon: number; answered: number; fastAnswers: number; accuracy: number; maxCombo: number; powerPull: boolean; stars: number; completed: number[]; winStreak: number }) {
  const conditions: Record<string, boolean> = { FIRST_VICTORY: metrics.gamesWon >= 1, SPEED_MASTER: metrics.fastAnswers >= 5, MATH_STARTER: metrics.answered >= 50, MATH_MASTER: metrics.answered >= 100, PERFECT_GAME: metrics.accuracy >= 90, COMBO_HERO: metrics.maxCombo >= 5, POWER_PULL_HERO: metrics.powerPull, WIN_STREAK: metrics.winStreak >= 3, THREE_STAR_HERO: metrics.stars >= 3, LEVEL_MASTER: metrics.completed.length >= 10 };
  return existing.map((achievement) => conditions[achievement.id] && !achievement.unlocked ? { ...achievement, unlocked: true, unlockedAt: new Date().toISOString() } : achievement);
}
function unlockMultiplayerAchievements(existing: Achievement[], metrics: { won: boolean; fastest: boolean; firstPlaceAnswers: number; gamesPlayed: number; comeback: boolean }) {
  const conditions: Record<string, boolean> = { MULTIPLAYER_STARTER: true, WIN_FIRST_MULTIPLAYER: metrics.won, SPEED_CHAMPION: metrics.firstPlaceAnswers > 0, FASTEST_ANSWER: metrics.fastest, MULTIPLAYER_MASTER: metrics.gamesPlayed >= 10, TOP_SCORER: metrics.won, COMEBACK_HERO: metrics.comeback };
  return existing.map((achievement) => conditions[achievement.id] && !achievement.unlocked ? { ...achievement, unlocked: true, unlockedAt: new Date().toISOString() } : achievement);
}
function Avatar({ hero, small = false, motion = "" }: { hero: Hero; small?: boolean; motion?: string }) {
  return <div className={`hero-avatar flex shrink-0 items-center justify-center rounded-2xl ${hero.className} ${small ? "h-10 w-10 text-2xl" : "h-20 w-20 text-5xl"} ${motion}`}>{hero.emoji}</div>;
}

export default function Index() {
  const { t, language } = useI18n();
  const [save, setSave] = useState<SaveData>(getSaved);
  const [tab, setTab] = useState<Tab>("home");
  const [screen, setScreen] = useState<GameState>("MENU");
  const [modePickerOpen, setModePickerOpen] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>("solo");
  const [multiplayerCount, setMultiplayerCount] = useState(2);
  const [multiplayerMatchId, setMultiplayerMatchId] = useState("");
  const [multiplayerPlayers, setMultiplayerPlayers] = useState<MultiplayerPlayer[]>(defaultMultiplayerPlayers(2));
  const [multiplayerAnswers, setMultiplayerAnswers] = useState<MultiplayerAnswer[]>([]);
  const [multiplayerMatchAnswers, setMultiplayerMatchAnswers] = useState<MultiplayerAnswer[]>([]);
  const [multiplayerRoundResult, setMultiplayerRoundResult] = useState<MultiplayerAnswer[] | null>(null);
  const [multiplayerMatchResults, setMultiplayerMatchResults] = useState<MultiplayerPlayer[]>([]);
  const multiplayerRoundStartedAtRef = useRef(0);
  const multiplayerSubmissionSequenceRef = useRef(0);
  const multiplayerSubmittedPlayersRef = useRef(new Set<string>());
  const multiplayerRoundResolvedRef = useRef(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [activeLevel, setActiveLevel] = useState(1);
  const [matchQuestions, setMatchQuestions] = useState<Question[]>([]);
  const [countdown, setCountdown] = useState(3);
  const [opponentPulse, setOpponentPulse] = useState(false);
  const [opponentFeedback, setOpponentFeedback] = useState<string | null>(null);
  const ropeRef = useRef(0);
  const [rope, setRope] = useState(0);
  const [time, setTime] = useState(10);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [fastAnswers, setFastAnswers] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const resultAwardedRef = useRef(false);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | "power" | "fast" | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [resultVictory, setResultVictory] = useState(false);
  const [resultOutcome, setResultOutcome] = useState<"victory" | "defeat" | "draw">("draw");
  const current = matchQuestions[questionIndex] || questions[0];
  const hero = heroes[save.hero];
  const xpProgress = Math.min(100, ((save.xp - 100) / 150) * 100);

  useEffect(() => { localStorage.setItem("math-heroes-save", JSON.stringify(save)); }, [save]);
  useEffect(() => {
    const flush = () => { void flushSyncQueue(); };
    window.addEventListener("online", flush);
    flush();
    return () => window.removeEventListener("online", flush);
  }, []);
  useEffect(() => {
    void syncLocalProgress(save);
  }, [save.xp, save.coins, save.stars, save.unlocked, save.hero]);
  useEffect(() => {
    if (gameMode !== "solo" || screen !== "PLAYING" || feedback) return;
    const interval = window.setInterval(() => setTime((value) => value <= 1 ? 0 : value - 1), 1000);
    return () => window.clearInterval(interval);
  }, [screen, questionIndex, feedback]);
  useEffect(() => {
    if (gameMode === "solo" && screen === "PLAYING" && time === 0 && !feedback) answer(null);
    if (gameMode === "local_multiplayer" && screen === "PLAYING" && time === 0 && !multiplayerRoundResult) {
      const missing = multiplayerPlayers.filter((player) => !multiplayerAnswers.some((answer) => answer.playerId === player.id)).map((player) => ({ playerId: player.id, questionId: current.id || current.text, answer: null, isCorrect: false, responseTimeMs: null, submissionOrder: null, pointsAwarded: 0 }));
      resolveMultiplayerRound([...multiplayerAnswers, ...missing]);
    }
  }, [time, screen, feedback, gameMode, multiplayerAnswers, multiplayerRoundResult, multiplayerPlayers, current]);
  useEffect(() => {
    if (screen !== "COUNTDOWN") return;
    const interval = window.setInterval(() => setCountdown((value) => {
      if (value <= 1) { window.clearInterval(interval); setScreen("PLAYING"); setTime(10); multiplayerRoundStartedAtRef.current = performance.now(); return 0; }
      return value - 1;
    }), 700);
    return () => window.clearInterval(interval);
  }, [screen]);
  useEffect(() => {
    if (gameMode !== "solo" || screen !== "PLAYING" || feedback) return;
    const difficulty = current.difficulty;
    const ranges = difficulty === "Hard" ? [1500, 4000, 0.86] : difficulty === "Medium" ? [2000, 5000, 0.72] : [3000, 7000, 0.52];
    const delay = ranges[0] + Math.random() * (ranges[1] - ranges[0]);
    setOpponentPulse(true);
    const opponentTurn = window.setTimeout(() => {
      const isCorrect = Math.random() < ranges[2];
      const isFast = delay < 3000;
      setOpponentPulse(false);
      setOpponentFeedback(isCorrect ? (isFast ? "Good move!" : "Nice!") : (Math.random() > 0.5 ? "Oops!" : "Almost!"));
      if (isCorrect) {
        const delta = isFast ? -15 : -10;
        const next = Math.max(-100, Math.min(100, ropeRef.current + delta));
        ropeRef.current = next;
        setRope(next);
      }
      window.setTimeout(() => setOpponentFeedback(null), 700);
    }, delay);
    return () => window.clearTimeout(opponentTurn);
  }, [screen, questionIndex, feedback, current.difficulty]);

  const startGame = (level = activeLevel) => {
    setGameMode("solo");
    setModePickerOpen(false);
    setActiveLevel(level);
    const deck = shuffle(questionsForLevel(level).map((question) => ({ id: question.id, text: question.text[language as QuestionLanguage], answers: shuffle(question.answers), correct: question.correctAnswer, topic: question.topic, difficulty: question.difficulty === "easy" ? "Easy" : question.difficulty === "medium" ? "Medium" : "Hard", explanation: question.explanation[language as QuestionLanguage] }))).slice(0, 20);
    setMatchQuestions(deck); setScreen("COUNTDOWN"); setCountdown(3); setQuestionIndex(0); ropeRef.current = 0; setRope(0); setTime(10); setCombo(0); setScore(0); setCorrectCount(0); setWrongCount(0); setFastAnswers(0); setMaxCombo(0); resultAwardedRef.current = false; setResultVictory(false); setResultOutcome("draw"); setFeedback(null); setSelectedAnswer(null); setOpponentPulse(false);
  };
  const openModePicker = (level = activeLevel) => { setActiveLevel(level); setModePickerOpen(true); setScreen("MENU"); };
  const openMultiplayerSetup = (count: number) => { setGameMode("local_multiplayer"); setMultiplayerCount(count); setMultiplayerPlayers(defaultMultiplayerPlayers(count)); multiplayerSubmittedPlayersRef.current.clear(); multiplayerRoundResolvedRef.current = false; setMultiplayerAnswers([]); setMultiplayerMatchAnswers([]); setMultiplayerRoundResult(null); setModePickerOpen(false); setScreen("CHARACTER_SELECT"); };
  const updateMultiplayerPlayer = (index: number, patch: Partial<MultiplayerPlayer>) => setMultiplayerPlayers((players) => players.map((player, playerIndex) => playerIndex === index ? { ...player, ...patch } : player));
  const beginMultiplayer = () => {
    const identifiers = multiplayerPlayers.map((player) => player.identifier.trim().toUpperCase());
    const namesValid = multiplayerPlayers.every((player) => /^[\p{L}0-9][\p{L}0-9 .'-]{0,19}$/u.test(player.name.trim()));
    if (!namesValid || new Set(identifiers).size !== identifiers.length || identifiers.some((identifier) => !/^[A-Z0-9-]{1,6}$/.test(identifier))) return;
    const deck = shuffle(questionsForLevel(activeLevel).map((question) => ({ id: question.id, text: question.text[language as QuestionLanguage], answers: shuffle(question.answers), correct: question.correctAnswer, topic: question.topic, difficulty: question.difficulty === "easy" ? "Easy" : question.difficulty === "medium" ? "Medium" : "Hard", explanation: question.explanation[language as QuestionLanguage] }))).slice(0, 20);
    resultAwardedRef.current = false; setMultiplayerMatchId(`local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`); multiplayerSubmittedPlayersRef.current.clear(); multiplayerRoundResolvedRef.current = false; setMatchQuestions(deck); setQuestionIndex(0); setTime(10); setCountdown(3); setMultiplayerAnswers([]); setMultiplayerMatchAnswers([]); setMultiplayerRoundResult(null); setMultiplayerMatchResults(multiplayerPlayers.map((player) => ({ ...player, name: player.name.trim(), identifier: player.identifier.trim().toUpperCase(), score: 0, answered: 0, correct: 0, wrong: 0, totalResponseTimeMs: 0, fastestCorrectMs: null, placements: [] }))); setScreen("COUNTDOWN"); multiplayerRoundStartedAtRef.current = 0; multiplayerSubmissionSequenceRef.current = 0;
  };
  const submitMultiplayerAnswer = (playerId: string, value: number) => {
    if (!canSubmitMultiplayerAnswer({ active: gameMode === "local_multiplayer" && screen === "PLAYING", time, roundResolved: Boolean(multiplayerRoundResult) || multiplayerRoundResolvedRef.current, alreadySubmitted: multiplayerSubmittedPlayersRef.current.has(playerId) })) return;
    multiplayerSubmittedPlayersRef.current.add(playerId);
    const now = performance.now();
    if (!multiplayerRoundStartedAtRef.current) multiplayerRoundStartedAtRef.current = now - 1;
    const responseTimeMs = Math.max(0, Math.round(now - multiplayerRoundStartedAtRef.current));
    const isCorrect = value === current.correct;
    const nextAnswer: MultiplayerAnswer = { playerId, questionId: current.id || current.text, answer: value, isCorrect, responseTimeMs, submissionOrder: ++multiplayerSubmissionSequenceRef.current, pointsAwarded: 0 };
    const nextAnswers = [...multiplayerAnswers, nextAnswer];
    setMultiplayerAnswers(nextAnswers);
    if (nextAnswers.length >= multiplayerPlayers.length) resolveMultiplayerRound(nextAnswers);
  };
  const resolveMultiplayerRound = (answers: MultiplayerAnswer[]) => {
    if (multiplayerRoundResult || multiplayerRoundResolvedRef.current) return;
    multiplayerRoundResolvedRef.current = true;
    const scored = scoreMultiplayerRound(answers);
    const rankedCorrect = scored.filter((answer) => answer.isCorrect).sort((a, b) => b.pointsAwarded - a.pointsAwarded);
    setMultiplayerRoundResult(scored);
    setMultiplayerMatchAnswers((history) => [...history, ...scored]);
    setMultiplayerPlayers((players) => players.map((player) => { const answer = scored.find((item) => item.playerId === player.id); if (!answer) return player; return { ...player, score: player.score + answer.pointsAwarded, answered: player.answered + 1, correct: player.correct + (answer.isCorrect ? 1 : 0), wrong: player.wrong + (answer.isCorrect ? 0 : 1), totalResponseTimeMs: player.totalResponseTimeMs + (answer.responseTimeMs || 0), fastestCorrectMs: answer.isCorrect && (player.fastestCorrectMs === null || (answer.responseTimeMs || 0) < player.fastestCorrectMs) ? answer.responseTimeMs : player.fastestCorrectMs, placements: answer.isCorrect ? [...player.placements, rankedCorrect.findIndex((ranked) => ranked.playerId === player.id) + 1] : player.placements }; }));
    window.setTimeout(() => { if (questionIndex >= 19) finishMultiplayer(scored); else { setQuestionIndex((index) => index + 1); setTime(10); setMultiplayerAnswers([]); setMultiplayerRoundResult(null); multiplayerSubmittedPlayersRef.current.clear(); multiplayerRoundResolvedRef.current = false; multiplayerRoundStartedAtRef.current = performance.now(); multiplayerSubmissionSequenceRef.current = 0; } }, 1100);
  };
  const finishMultiplayer = (lastRound: MultiplayerAnswer[]) => {
    if (resultAwardedRef.current) return;
    resultAwardedRef.current = true;
    const finalPlayers = multiplayerPlayers.map((player) => ({ ...player, placements: [...player.placements] })).sort((a, b) => b.score - a.score || (a.fastestCorrectMs ?? Number.MAX_SAFE_INTEGER) - (b.fastestCorrectMs ?? Number.MAX_SAFE_INTEGER) || a.identifier.localeCompare(b.identifier)).map((player, index) => ({ ...player, placements: [...player.placements, index + 1] }));
    const isTie = hasFinalTie(finalPlayers.map((player) => player.score));
    const winner = isTie ? undefined : finalPlayers[0];
    const participantXp = 50;
    const placementBonus = [30, 20, 10, 5];
    const earnedStars = winner?.score >= 150 ? 3 : winner?.score >= 90 ? 2 : 1;
    const fastestPlayer = finalPlayers.find((player) => player.fastestCorrectMs !== null && player.fastestCorrectMs === Math.min(...finalPlayers.filter((item) => item.fastestCorrectMs !== null).map((item) => item.fastestCorrectMs as number)));
    const firstPlaceAnswers = finalPlayers.reduce((total, player) => total + player.placements.filter((placement) => placement === 1).length, 0);
    const nextAchievements = unlockMultiplayerAchievements(save.achievements, { won: Boolean(winner), fastest: Boolean(fastestPlayer), firstPlaceAnswers, gamesPlayed: save.multiplayerGamesPlayed + 1, comeback: false });
    setMultiplayerMatchResults(finalPlayers);
    void queueMultiplayerMatch({ matchId: multiplayerMatchId, levelId: activeLevel, players: finalPlayers.map((player) => ({ id: player.id, name: player.name, identifier: player.identifier, heroId: player.heroIndex + 1 })), answers: [...multiplayerMatchAnswers, ...lastRound].map((answer) => ({ playerId: answer.playerId, questionId: answer.questionId, answer: answer.answer, isCorrect: answer.isCorrect, responseTimeMs: answer.responseTimeMs, submissionOrder: answer.submissionOrder })) });
    setSave((saveData) => ({ ...saveData, xp: saveData.xp + participantXp + (winner ? placementBonus[0] || 0 : 0), coins: saveData.coins + 20, stars: saveData.stars + earnedStars, gamesPlayed: saveData.gamesPlayed + 1, multiplayerGamesPlayed: saveData.multiplayerGamesPlayed + 1, gamesWon: saveData.gamesWon + (winner ? 1 : 0), answered: saveData.answered + finalPlayers.reduce((total, player) => total + player.answered, 0), correct: saveData.correct + finalPlayers.reduce((total, player) => total + player.correct, 0), wrong: saveData.wrong + finalPlayers.reduce((total, player) => total + player.wrong, 0), achievements: nextAchievements }));
    setScreen("RESULT");
  };
  function answer(value: number | null) {
    if (feedback || screen !== "PLAYING") return;
    const isCorrect = value === current.correct;
    setOpponentPulse(false);
    setSelectedAnswer(value);
    const newCombo = isCorrect ? combo + 1 : 0;
    setCombo(newCombo);
    setMaxCombo((value) => Math.max(value, newCombo));
    if (isCorrect && time >= 7) setFastAnswers((value) => value + 1);
    const playerDelta = isCorrect ? (time >= 7 ? 15 : 10) : -5;
    const nextRope = Math.max(-100, Math.min(100, ropeRef.current + playerDelta));
    ropeRef.current = nextRope;
    if (isCorrect) { setCorrectCount((n) => n + 1); setScore((n) => n + 100 + (time >= 7 ? 50 : 0) + (newCombo >= 2 ? newCombo * 10 : 0)); setRope(nextRope); setSave((s) => ({ ...s, xp: s.xp + (time >= 7 ? 15 : 10), coins: s.coins + 5, answered: s.answered + 1, correct: s.correct + 1, questionStats: recordQuestionStat(s.questionStats, current.id || current.text, true, 10 - time) })); setFeedback(newCombo >= 3 ? "power" : time >= 7 ? "fast" : "correct"); }
    else { setWrongCount((n) => n + 1); setRope(nextRope); setSave((s) => ({ ...s, answered: s.answered + 1, wrong: s.wrong + 1, questionStats: recordQuestionStat(s.questionStats, current.id || current.text, false, 10 - time) })); setFeedback("wrong"); }
    window.setTimeout(() => { if (nextRope >= 100 || nextRope <= -100 || questionIndex >= 19) { finish(isCorrect, nextRope); } else { setQuestionIndex((n) => n + 1); setTime(10); setFeedback(null); setSelectedAnswer(null); } }, 850);
  }
  function finish(lastCorrect = false, finalRope = rope) {
    if (resultAwardedRef.current) return;
    resultAwardedRef.current = true;
    const finalCorrect = correctCount + (lastCorrect ? 1 : 0);
    const victory = finalRope >= 100 || (questionIndex >= 19 && finalRope > 0);
    const outcome = victory ? "victory" : finalRope === 0 ? "draw" : "defeat";
    setResultVictory(victory); setResultOutcome(outcome);
    const earnedStars = victory ? (finalCorrect >= 18 ? 3 : finalCorrect >= 12 ? 2 : 1) : 0;
    setSave((s) => {
      const gamesWon = s.gamesWon + (victory ? 1 : 0);
      const gamesPlayed = s.gamesPlayed + 1;
      const completed = victory ? Array.from(new Set([...s.completed, Math.min(10, s.unlocked)])) : s.completed;
      const unlocked = victory ? Math.max(s.unlocked, Math.min(10, s.unlocked + 1)) : s.unlocked;
      const nextAchievements = unlockAchievements(s.achievements, { gamesWon, answered: s.answered, fastAnswers: s.fastAnswers + fastAnswers + (lastCorrect && time >= 7 ? 1 : 0), accuracy: Math.round((finalCorrect / 20) * 100), maxCombo: Math.max(s.maxCombo, maxCombo, combo), powerPull: Math.max(maxCombo, combo) >= 3, stars: s.stars + earnedStars, completed, winStreak: victory ? s.winStreak + 1 : 0 });
      return { ...s, xp: s.xp + (victory ? 100 : 25) + (finalCorrect === 20 ? 50 : 0), coins: s.coins + (victory ? 30 : 10) + (finalCorrect === 20 ? 50 : 0) + (earnedStars === 3 ? 25 : 0), stars: s.stars + earnedStars, best: Math.max(s.best, score + (lastCorrect ? 100 : 0) + (victory ? 500 : 0)), unlocked, completed, bestStars: { ...s.bestStars, [s.unlocked]: Math.max(s.bestStars[s.unlocked] || 0, earnedStars) }, gamesPlayed, gamesWon, winStreak: victory ? s.winStreak + 1 : 0, fastAnswers: s.fastAnswers + fastAnswers + (lastCorrect && time >= 7 ? 1 : 0), maxCombo: Math.max(s.maxCombo, maxCombo, combo), achievements: nextAchievements };
    });
    setScreen("RESULT");
  }

  const navItems = useMemo(() => [{ id: "home" as Tab, label: t("nav.home"), icon: Home }, { id: "worlds" as Tab, label: t("nav.worlds"), icon: MapIcon }, { id: "heroes" as Tab, label: t("nav.heroes"), icon: Users }, { id: "rewards" as Tab, label: t("nav.rewards"), icon: Gift }, { id: "progress" as Tab, label: t("nav.progress"), icon: Trophy }, { id: "settings" as Tab, label: t("nav.settings"), icon: Settings }], [t]);
  return <div className="min-h-screen bg-[#f7f9ff] text-slate-900">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-10">
      <button onClick={() => { setScreen("MENU"); setTab("home"); }} className="text-left"><BrandLogo compact /></button>
      <div className="hidden items-center gap-3 sm:flex"><div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm"><Coins className="text-[#f6a623]" size={18} fill="currentColor" /><b>{save.coins}</b></div><div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm"><Star className="text-[#ffbf36]" size={18} fill="currentColor" /><b>{save.stars}</b></div><Avatar hero={hero} small /></div>
    </header>
    <main className="mx-auto grid max-w-7xl gap-8 px-4 pb-32 sm:px-5 lg:grid-cols-[210px_1fr] lg:px-10 lg:pb-10">
      <aside className="hidden lg:block"><nav className="space-y-2 pt-5">{navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setTab(id); setScreen("MENU"); }} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold transition ${tab === id ? "bg-[#6048e8] text-white shadow-[0_5px_0_#4431b8]" : "text-slate-500 hover:bg-white hover:text-[#6048e8]"}`}><Icon size={19} />{label}{id === "rewards" && <span className="ml-auto h-2 w-2 rounded-full bg-[#ff6b5c]" />}</button>)}<div className="mt-10 rounded-3xl bg-[#e5f8ee] p-4"><div className="mb-2 flex items-center gap-2 text-[#239b68]"><Shield size={18} fill="currentColor" /><b className="text-xs">DAILY MISSION</b></div><p className="text-sm font-bold leading-5">{t("home.questionsToday")}</p><div className="mt-3 h-2 rounded-full bg-white"><div className="h-2 w-[35%] rounded-full bg-[#35bf82]" /></div><p className="mt-2 text-xs font-bold text-slate-400">7 / 20 {t("home.complete")}</p></div></nav></aside>
      <section className="min-w-0">
        {screen === "CHARACTER_SELECT" ? <MultiplayerSetupView players={multiplayerPlayers} save={save} onChange={updateMultiplayerPlayer} onBack={() => { setScreen("MENU"); setModePickerOpen(true); }} onStart={beginMultiplayer} /> : screen === "COUNTDOWN" ? <CountdownView value={countdown} /> : screen === "PLAYING" || screen === "PAUSED" ? gameMode === "local_multiplayer" ? <MultiplayerGameView current={current} players={multiplayerPlayers} answers={multiplayerAnswers} roundResult={multiplayerRoundResult} time={time} questionNumber={questionIndex + 1} onAnswer={submitMultiplayerAnswer} onQuit={() => { setGameMode("solo"); setTab("worlds"); setScreen("MENU"); }} /> : <GameView current={current} hero={hero} rope={rope} time={time} combo={combo} score={score} xp={save.xp} questionNumber={questionIndex + 1} feedback={feedback} selectedAnswer={selectedAnswer} opponentPulse={opponentPulse} opponentFeedback={opponentFeedback} paused={screen === "PAUSED"} onAnswer={answer} onPause={() => setScreen("PAUSED")} onResume={() => setScreen("PLAYING")} onRestart={startGame} onQuit={() => { setTab("worlds"); setScreen("MENU"); }} /> : screen === "RESULT" ? gameMode === "local_multiplayer" ? <MultiplayerResultView players={multiplayerMatchResults} onAgain={() => openMultiplayerSetup(multiplayerCount)} onHome={() => { setGameMode("solo"); setScreen("MENU"); setTab("home"); }} /> : <ResultView outcome={resultOutcome} victory={resultVictory} score={score} correct={correctCount} wrong={wrongCount} onAgain={startGame} onHome={() => { setScreen("MENU"); setTab("home"); }} /> : modePickerOpen ? <GameModeView level={activeLevel} onSolo={startGame} onMultiplayer={openMultiplayerSetup} onBack={() => setModePickerOpen(false)} /> : <MenuView tab={tab} save={save} hero={hero} navItems={navItems} onPlay={openModePicker} onTab={setTab} onHero={(i) => setSave((s) => heroes[i].unlockLevel <= s.unlocked ? { ...s, hero: i } : s)} />}
      </section>
    </main>
    <nav className="fixed inset-x-3 bottom-3 z-40 flex justify-around gap-1 rounded-2xl border border-white/80 bg-white/95 p-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] shadow-[0_12px_32px_rgba(56,43,133,.18)] backdrop-blur lg:hidden" aria-label="Primary navigation">{navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setTab(id); setScreen("MENU"); }} className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-black ${tab === id ? "bg-[#6048e8] text-white" : "text-slate-500"}`}><Icon size={17} /><span className="max-w-full truncate">{label}</span></button>)}</nav>
  </div>;
}

function MenuView({ tab, save, hero, navItems, onPlay, onTab, onHero }: { tab: Tab; save: SaveData; hero: Hero; navItems: { id: Tab; label: string; icon: any }[]; onPlay: (level?: number) => void; onTab: (tab: Tab) => void; onHero: (i: number) => void }) {
  const { t } = useI18n();
  if (tab === "heroes") return <div className="animate-rise"><SectionTitle eyebrow="YOUR SQUAD" title={t("heroes.title")} sub={t("heroes.subtitle")} /><div className="grid gap-4 sm:grid-cols-2">{heroes.map((item, i) => <button key={item.name} onClick={() => onHero(i)} className={`rounded-[28px] border-2 p-5 text-left transition hover:-translate-y-1 ${save.hero === i ? "border-[#6048e8] bg-white shadow-lg" : "border-transparent bg-white"}`}><div className="flex items-center gap-4"><div className={`flex h-20 w-20 items-center justify-center rounded-3xl ${item.className} text-5xl`}>{item.emoji}</div><div><h3 className="font-display text-xl font-black">{item.name}</h3><p className="text-sm text-slate-400">{item.tagline}</p><p className="mt-1 text-xs font-bold text-slate-400">{save.hero === i ? "Currently selected" : "Tap to select"}</p></div>{save.hero === i && <div className="ml-auto rounded-full bg-[#6048e8] p-2 text-white"><Star size={16} fill="currentColor" /></div>}</div></button>)}</div></div>;
  if (tab === "worlds") return <div className="animate-rise"><SectionTitle eyebrow="ADVENTURE MAP" title={t("worlds.title")} sub={t("worlds.subtitle")} /><div className="rounded-[32px] bg-[#dff7ec] p-6 sm:p-8"><div className="mb-6 flex items-center justify-between"><div><p className="text-sm font-black uppercase tracking-widest text-[#239b68]">WORLD 01</p><h2 className="font-display text-3xl font-black">Math Forest</h2></div><div className="rounded-2xl bg-white px-4 py-3 text-center"><p className="text-2xl font-black text-[#239b68]">{save.unlocked}/10</p><p className="text-[10px] font-bold uppercase text-slate-400">unlocked</p></div></div><div className="grid gap-3 sm:grid-cols-2">{levels.map((level, i) => <button key={level + i} onClick={i < save.unlocked ? () => onPlay(i + 1) : undefined} className={`flex items-center gap-4 rounded-2xl p-4 text-left ${i < save.unlocked ? "bg-white shadow-sm" : "bg-white/50 text-slate-400"}`}><div className={`flex h-10 w-10 items-center justify-center rounded-xl font-black ${i < save.unlocked ? "bg-[#6048e8] text-white" : "bg-slate-200"}`}>{i < save.unlocked ? i + 1 : <Lock size={16} />}</div><div className="flex-1"><p className="font-bold">Level {i + 1}</p><p className="text-xs font-semibold text-slate-400">{level}</p></div>{i < save.unlocked && <ChevronRight size={18} className="text-[#6048e8]" />}</button>)}</div></div></div>;
  if (tab === "rewards") return <RewardsView save={save} />;
  if (tab === "progress") return <ProgressView save={save} />;
  if (tab === "settings") return <><SettingsView /><ResetProgressControl /></>;
  return <div className="animate-rise"><div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between"><div><p className="mb-2 text-sm font-black uppercase tracking-[.2em] text-[#ff6b5c]">{t("home.welcome")}</p><h1 className="font-display max-w-xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">{t("home.ready")}</h1><p className="mt-4 max-w-md text-base font-medium leading-7 text-slate-500">{t("home.description")}</p></div><div className="flex items-center gap-4 rounded-3xl bg-white p-3 shadow-sm"><Avatar hero={hero} /><div className="pr-4"><p className="font-display text-lg font-black">Alex</p><p className="text-xs font-bold text-slate-400">Level 2 · Bright Beginner</p><div className="mt-2 h-2 w-36 rounded-full bg-[#edeafd]"><div className="h-2 w-[48%] rounded-full bg-[#6048e8]" /></div></div></div></div><div className="grid gap-5 md:grid-cols-[1.35fr_.65fr]"><button onClick={() => onPlay()} className="group relative min-h-[300px] overflow-hidden rounded-[32px] bg-[#6048e8] p-7 text-left text-white shadow-[0_8px_0_#4431b8] transition hover:-translate-y-1 hover:shadow-[0_10px_0_#4431b8]"><div className="absolute -right-8 -top-10 h-52 w-52 rounded-full bg-white/10" /><div className="relative z-10 flex h-full flex-col justify-between"><div className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-widest">Level 1 · Math Forest</span><Gamepad2 size={27} /></div><div><h2 className="font-display text-4xl font-black">Tug of Math</h2><p className="mt-2 max-w-xs font-medium text-indigo-100">Answer fast. Pull hard. Be the hero!</p><div className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#ffbf36] px-5 py-3 font-black text-slate-900 shadow-[0_4px_0_#d8871c]">{t("home.play")} <ArrowRight size={18} /></div></div></div><div className="absolute bottom-1 right-8 text-[110px] leading-none transition group-hover:scale-110">🧒🏻</div><div className="absolute bottom-4 right-32 text-5xl">🪢</div></button><div className="flex flex-col gap-5"><div className="rounded-[28px] bg-[#fff0c7] p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-[#d98a18]">DAILY MISSION</p><h3 className="mt-2 font-display text-2xl font-black">Question Quest</h3></div><Award className="text-[#f6a623]" size={35} /></div><p className="mt-4 text-sm font-semibold text-slate-500">{t("home.questionsToday")}</p><div className="mt-3 h-3 rounded-full bg-white"><div className="h-3 w-[35%] rounded-full bg-[#f6a623]" /></div><p className="mt-2 text-xs font-black text-slate-400">7 / 20</p></div><div className="rounded-[28px] bg-[#e7e4ff] p-6"><div className="flex items-center gap-3"><Flame className="text-[#ff6b5c]" fill="currentColor" /><p className="text-xs font-black uppercase tracking-widest text-[#6048e8]">BEST SCORE</p></div><p className="mt-2 font-display text-4xl font-black">{save.best || "—"}<span className="ml-2 text-sm text-slate-400">points</span></p><p className="mt-1 text-sm font-semibold text-slate-500">Your biggest pull yet!</p></div></div></div><div className="fixed inset-x-3 bottom-3 z-30 flex justify-around gap-1 rounded-2xl border border-white/80 bg-white/95 p-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] shadow-[0_12px_32px_rgba(56,43,133,.18)] backdrop-blur lg:hidden">{navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => onTab(id)} className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${tab === id ? "bg-[#6048e8] text-white" : "bg-white text-slate-500"}`}><Icon size={16} />{label}</button>)}</div></div>;
}

function CountdownView({ value }: { value: number }) { const { t } = useI18n(); return <div className="flex min-h-[70vh] flex-col items-center justify-center text-center"><div className="text-7xl">🪢</div><p className="mt-6 text-sm font-black uppercase tracking-[.25em] text-[#ff6b5c]">{t("game.ready")}</p><p className="font-display text-8xl font-black text-[#6048e8]">{value}</p><p className="font-semibold text-slate-400">{t("game.readySub")}</p></div>; }

function GameView({ current, hero, rope, time, combo, score, xp, questionNumber, feedback, selectedAnswer, opponentPulse, opponentFeedback, paused, onAnswer, onPause, onResume, onRestart, onQuit }: { current: Question; hero: Hero; rope: number; time: number; combo: number; score: number; xp: number; questionNumber: number; feedback: "correct" | "wrong" | "power" | "fast" | null; selectedAnswer: number | null; opponentPulse: boolean; opponentFeedback: string | null; paused: boolean; onAnswer: (value: number | null) => void; onPause: () => void; onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  const { t } = useI18n();
  const playerMotion = feedback === "power" ? "hero-power" : feedback === "wrong" ? "hero-sad" : feedback ? "hero-happy" : "hero-idle";
  return <div className={`animate-rise game-stage ${feedback === "power" ? "shake" : ""} ${feedback === "fast" ? "fast-feedback" : ""}`}><div className="mb-4 flex items-center justify-between"><button onClick={onQuit} className="text-sm font-bold text-slate-400 hover:text-slate-700">{t("game.back")}</button><button onClick={onPause} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-black shadow-sm"><Pause size={15} /> {t("game.pause")}</button></div><div className="rounded-[34px] bg-[#6048e8] p-4 text-white shadow-[0_8px_0_#4431b8] sm:p-7"><div className="flex items-center justify-between"><div className="flex items-center gap-3"><Avatar hero={hero} small motion={playerMotion} /><div><p className="text-xs font-bold text-indigo-200">{t("game.you")}</p><p className="font-display text-xl font-black">{score} pts</p><p className="text-[10px] font-bold text-indigo-200">{xp} XP</p></div></div><div className="text-center"><p className="text-[10px] font-black uppercase tracking-widest text-indigo-200">{t("game.question")}</p><p className="font-display text-xl font-black">{questionNumber} <span className="text-indigo-200">/ 20</span></p></div><div className={`timer-card rounded-2xl px-5 py-3 text-center ${time <= 3 ? "bg-[#ff6b5c] timer-warning" : time <= 5 ? "bg-[#f6a623] timer-soft-warning" : "bg-white/15"}`}><p className="text-[10px] font-black uppercase tracking-widest text-indigo-100">{t("game.time")}</p><p className="font-display text-3xl font-black">0:{time.toString().padStart(2, "0")}</p></div><div className="flex items-center gap-3 text-right"><div><p className="text-xs font-bold text-indigo-200">{t("game.opponent")}</p><p className="font-display text-xl font-black">{Math.max(0, Math.round(Math.abs(rope) * .7))} pts</p></div><div className="relative"><div className={`opponent-avatar flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-2xl ${opponentPulse ? "opponent-thinking" : opponentFeedback ? "opponent-react" : ""}`}>👧🏽</div>{opponentFeedback && <span className="absolute -top-8 right-0 whitespace-nowrap rounded-full bg-white px-2 py-1 text-[10px] font-black text-rose-500 shadow-sm">{opponentFeedback}</span>}</div></div></div><div className="relative my-12 px-5"><div className="h-4 rounded-full bg-[#c79a5d] shadow-[0_3px_0_#8d673a]" /><div className="absolute left-1/2 top-1/2 h-16 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffbf36] shadow-[0_0_0_4px_#fff,0_0_0_7px_#ffbf36] transition-all duration-700" style={{ transform: `translate(calc(-50% + ${rope * 1.25}px), -50%)` }} /><div className="absolute -top-12 left-1/2 -translate-x-1/2 rounded-full bg-[#ffbf36] px-3 py-1 text-xs font-black text-slate-900">{rope > 0 ? `+${rope}` : rope} POWER</div><div className="absolute -left-2 -top-12 text-5xl transition-transform duration-500" style={{ transform: rope > 20 ? "translateX(15px) rotate(-8deg)" : "none" }}>{hero.emoji}</div><div className="absolute -right-2 -top-12 text-5xl">👧🏽</div></div><div className="flex items-center justify-center gap-2"><Flame size={18} className={combo > 0 ? "text-[#ffbf36]" : "text-indigo-300"} fill="currentColor" /><span className="font-black">{combo > 4 ? "SUPER COMBO" : combo > 2 ? "POWER PULL!" : combo > 0 ? `COMBO x${combo}` : "Build your combo"}</span><span className="ml-2 text-sm text-indigo-200">+{Math.max(0, combo * 5)} XP</span></div></div><div className="relative mt-6 rounded-[32px] bg-white p-6 text-center shadow-sm sm:p-9"><div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-[.2em] text-[#6048e8]"><BookOpen size={15} /> {current.topic} · {current.difficulty}</div><h2 className="mt-4 font-display text-4xl font-black tracking-tight sm:text-5xl">{current.text}</h2><div className="mx-auto mt-7 grid max-w-2xl grid-cols-2 gap-3 sm:gap-4">{current.answers.map((answerValue, i) => <button key={answerValue} disabled={!!feedback || paused} onClick={() => onAnswer(answerValue)} className={`answer-btn rounded-2xl border-2 border-slate-100 bg-[#f7f9ff] py-4 font-display text-2xl font-black transition hover:-translate-y-1 hover:border-[#6048e8] hover:bg-[#edeafd] sm:py-5 ${selectedAnswer === answerValue ? answerValue === current.correct ? "!border-[#35bf82] !bg-[#e5f8ee] !text-[#239b68]" : "!border-[#ff6b5c] !bg-[#fff0ee] !text-[#e44e40]" : ""}`}><span className="mr-2 text-sm text-slate-300">{String.fromCharCode(65 + i)}</span>{answerValue}</button>)}</div>{feedback && <div className={`absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full px-5 py-2 font-black shadow-lg ${feedback === "wrong" ? "bg-[#fff0ee] text-[#e44e40]" : feedback === "power" ? "bg-[#fff0c7] text-[#d98a18]" : "bg-[#e5f8ee] text-[#239b68]"}`}>{feedback === "wrong" ? `Try again! The answer is ${current.correct}.` : feedback === "power" ? "POWER PULL!" : feedback === "fast" ? "FAST! Amazing pull!" : "Correct! Great pull!"}</div>}</div>{paused && <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[34px] bg-[#302477]/90 p-6"><div className="w-full max-w-sm rounded-[28px] bg-white p-7 text-center text-slate-900 shadow-xl"><p className="text-xs font-black uppercase tracking-[.25em] text-[#ff6b5c]">TUG OF MATH</p><h2 className="mt-2 font-display text-4xl font-black">PAUSED</h2><div className="mt-6 grid gap-3"><button onClick={onResume} className="rounded-2xl bg-[#6048e8] px-5 py-3 font-black text-white">RESUME</button><button onClick={onRestart} className="rounded-2xl bg-[#ffbf36] px-5 py-3 font-black">RESTART</button><button onClick={onQuit} className="rounded-2xl bg-slate-100 px-5 py-3 font-black text-slate-500">EXIT TO LEVELS</button></div></div></div>}</div>;
}

function ResultView({ outcome, victory, score, correct, wrong, onAgain, onHome }: { outcome: "victory" | "defeat" | "draw"; victory: boolean; score: number; correct: number; wrong: number; onAgain: () => void; onHome: () => void }) { const { t } = useI18n(); return <div className="mx-auto max-w-3xl animate-rise"><div className={`rounded-[36px] p-8 text-center text-white shadow-[0_8px_0_#4431b8] sm:p-12 ${victory ? "bg-[#6048e8]" : "bg-[#ff6b5c]"}`}><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/20 text-5xl">{victory ? "🏆" : "💪"}</div><p className="mt-5 text-sm font-black uppercase tracking-[.25em] text-white/70">{t("result.complete")}</p><h1 className="mt-2 font-display text-5xl font-black">{outcome === "victory" ? t("result.victory") : outcome === "draw" ? t("result.draw") : t("result.defeat")}</h1><p className="mx-auto mt-3 max-w-sm font-medium text-white/80">{outcome === "victory" ? t("result.victorySub") : outcome === "draw" ? t("result.drawSub") : t("result.defeatSub")}</p><div className="mx-auto mt-8 grid max-w-md grid-cols-3 gap-3"><ResultStat label={t("result.score")} value={score} /><ResultStat label={t("result.correct")} value={correct} /><ResultStat label={t("result.accuracy")} value={`${Math.round((correct / Math.max(1, correct + wrong)) * 100)}%`} /></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-[28px] bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-[#fff0c7] p-3 text-[#f6a623]"><Gift size={22} /></div><div className="text-left"><p className="text-xs font-black uppercase tracking-widest text-slate-400">REWARDS EARNED</p><p className="font-display text-2xl font-black">+125 XP · +30 coins</p></div></div></div><div className="flex flex-col gap-3"><button onClick={onAgain} className="flex-1 rounded-2xl bg-[#ffbf36] px-4 py-3 font-black text-slate-900 shadow-[0_4px_0_#d8871c]">{victory ? t("result.next") : t("result.playAgain")}</button><div className="flex gap-3"><button onClick={onAgain} className="flex-1 rounded-2xl bg-[#edeafd] px-4 py-3 font-black text-[#6048e8]">{t("result.playAgain")}</button><button onClick={onHome} className="flex-1 rounded-2xl bg-white px-4 py-3 font-black text-[#6048e8] shadow-sm">{t("result.home")}</button></div></div></div></div> }

function RewardsView({ save }: { save: SaveData }) { const unlocked = save.achievements.filter((achievement) => achievement.unlocked); return <div className="animate-rise"><SectionTitle eyebrow="TREASURE CHEST" title="Player Rewards" sub="Every question helps your hero grow." /><div className="grid gap-4 sm:grid-cols-4"><StatCard icon={<Zap />} label="XP" value={save.xp} color="purple" /><StatCard icon={<Coins />} label="Coins" value={save.coins} color="yellow" /><StatCard icon={<Star />} label="Stars" value={save.stars} color="orange" /><StatCard icon={<Medal />} label="Level" value={Math.max(1, Math.min(5, Math.floor(save.xp / 150) + 1))} color="purple" /></div><div className="mt-5 grid gap-5 lg:grid-cols-3"><div className="rounded-[28px] bg-[#fff0c7] p-6"><p className="text-xs font-black uppercase tracking-widest text-[#d98a18]">DAILY REWARDS</p><h3 className="mt-2 font-display text-2xl font-black">Question Quest</h3><p className="mt-2 text-sm font-semibold text-slate-500">{Math.min(20, save.answered)} / 20 questions today</p><div className="mt-4 h-3 rounded-full bg-white"><div className="h-3 rounded-full bg-[#f6a623]" style={{ width: `${Math.min(100, save.answered * 5)}%` }} /></div><p className="mt-3 text-xs font-black text-[#d98a18]">{save.answered >= 20 ? "MISSION COMPLETE! +100 coins · +50 XP" : "Keep going for a bonus chest"}</p></div><div className="rounded-[28px] bg-white p-6 shadow-sm lg:col-span-2"><div className="flex items-center justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-[#6048e8]">ACHIEVEMENTS</p><h3 className="font-display text-2xl font-black">{unlocked.length} / {save.achievements.length} unlocked</h3></div><Trophy className="text-[#ffbf36]" size={38} /></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{save.achievements.slice(0, 6).map((achievement) => <div key={achievement.id} className={`flex items-center gap-3 rounded-2xl p-3 ${achievement.unlocked ? "bg-[#e5f8ee]" : "bg-slate-50 opacity-60"}`}><span className="text-2xl">{achievement.unlocked ? achievement.icon : "🔒"}</span><div><p className="font-bold">{achievement.title}</p><p className="text-xs text-slate-400">{achievement.description}</p></div></div>)}</div></div></div><div className="mt-5 rounded-[28px] bg-[#e7e4ff] p-6"><p className="text-xs font-black uppercase tracking-widest text-[#6048e8]">COLLECTIBLES</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-2xl bg-white/70 p-4 text-center text-3xl">🎒<p className="mt-2 text-xs font-black text-slate-500">Hero Backpack</p></div><div className="rounded-2xl bg-white/70 p-4 text-center text-3xl">🏅<p className="mt-2 text-xs font-black text-slate-500">Forest Badge</p></div><div className="rounded-2xl bg-white/50 p-4 text-center text-3xl opacity-50">❓<p className="mt-2 text-xs font-black text-slate-400">Locked</p></div><div className="rounded-2xl bg-white/50 p-4 text-center text-3xl opacity-50">❓<p className="mt-2 text-xs font-black text-slate-400">Locked</p></div></div></div></div>; }
function ProgressView({ save }: { save: SaveData }) { const accuracy = save.answered ? Math.round((save.correct / save.answered) * 100) : 0; return <div className="animate-rise"><SectionTitle eyebrow="YOUR JOURNEY" title="Progress" sub="Small steps make mighty math heroes." /><div className="grid gap-4 sm:grid-cols-3"><StatCard icon={<BookOpen />} label="Questions" value={save.answered} color="purple" /><StatCard icon={<CircleHelp />} label="Correct" value={save.correct} color="yellow" /><StatCard icon={<Trophy />} label="Best score" value={save.best} color="orange" /></div><div className="mt-5 rounded-[28px] bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-[#6048e8]">ACCURACY</p><h3 className="font-display text-3xl font-black">{accuracy}%</h3></div><Medal className="text-[#ffbf36]" size={38} /></div><div className="mt-5 h-3 rounded-full bg-[#edeafd]"><div className="h-3 rounded-full bg-[#35bf82]" style={{ width: `${accuracy}%` }} /></div><div className="mt-5 grid grid-cols-2 gap-3 text-sm font-bold text-slate-500"><p>Correct answers <b className="float-right text-[#239b68]">{save.correct}</b></p><p>Wrong answers <b className="float-right text-[#ff6b5c]">{save.wrong}</b></p><p>Levels won <b className="float-right text-[#6048e8]">{save.completed.length}</b></p><p>Best stars <b className="float-right text-[#f6a623]">{Math.max(0, ...Object.values(save.bestStars))}</b></p></div></div></div>; }
function SettingsView() { const { language, setLanguage, t } = useI18n(); const [sound, setSound] = useState(true); const [music, setMusic] = useState(true); return <div className="animate-rise"><SectionTitle eyebrow="YOUR SPACE" title={t("settings.title")} sub={t("settings.subtitle")} /><div className="rounded-[28px] bg-white p-6 shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 py-4"><div><p className="font-bold">{t("settings.sound")}</p><p className="text-sm text-slate-400">Correct answers, combos, and rewards</p></div><button onClick={() => setSound((value) => !value)} className={`rounded-full px-4 py-2 text-sm font-black ${sound ? "bg-[#e5f8ee] text-[#239b68]" : "bg-slate-100 text-slate-400"}`}>{sound ? t("settings.on") : t("settings.off")}</button></div><div className="flex items-center justify-between border-b border-slate-100 py-4"><div><p className="font-bold">{t("settings.music")}</p><p className="text-sm text-slate-400">Adventure background music</p></div><button onClick={() => setMusic((value) => !value)} className={`rounded-full px-4 py-2 text-sm font-black ${music ? "bg-[#e5f8ee] text-[#239b68]" : "bg-slate-100 text-slate-400"}`}>{music ? t("settings.on") : t("settings.off")}</button></div><div className="py-4"><div className="mb-3 flex items-center justify-between"><div><p className="font-bold">{t("settings.language")}</p><p className="text-sm text-slate-400">English · Français · العربية</p></div><span className="rounded-full bg-[#edeafd] px-3 py-1 text-xs font-black uppercase text-[#6048e8]">{language}</span></div><div className="grid grid-cols-3 gap-2">{([["en", t("settings.english")], ["fr", t("settings.french")], ["ar", t("settings.arabic")]] as const).map(([code, label]) => <button key={code} onClick={() => setLanguage(code)} className={`min-h-11 rounded-xl px-2 py-2 text-sm font-black transition ${language === code ? "bg-[#6048e8] text-white" : "bg-slate-100 text-slate-500"}`}>{label}</button>)}</div></div></div></div>; }

function ResetProgressControl() { const [confirm, setConfirm] = useState(false); const reset = () => { localStorage.removeItem("math-heroes-save"); window.location.reload(); }; return <div className="mx-auto mt-5 max-w-3xl rounded-[28px] border border-[#ffd9d4] bg-[#fff6f4] p-6"><p className="font-display text-xl font-black text-[#d9584d]">Reset local progress</p><p className="mt-1 text-sm text-slate-500">Start Math Heroes over on this device.</p>{confirm ? <div className="mt-4 rounded-2xl bg-white p-4"><p className="font-bold">Are you sure?</p><p className="mt-1 text-sm text-slate-500">All game progress will be permanently deleted.</p><div className="mt-3 flex gap-2"><button onClick={() => setConfirm(false)} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-black text-slate-500">CANCEL</button><button onClick={reset} className="rounded-xl bg-[#ff6b5c] px-4 py-2 text-sm font-black text-white">RESET</button></div></div> : <button onClick={() => setConfirm(true)} className="mt-4 rounded-xl bg-[#fff0ee] px-4 py-2 text-sm font-black text-[#d9584d]">RESET LOCAL PROGRESS</button>}</div>; }

function SectionTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) { return <div className="mb-7"><p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-[#ff6b5c]">{eyebrow}</p><h1 className="font-display text-4xl font-black sm:text-5xl">{title}</h1><p className="mt-3 font-medium text-slate-500">{sub}</p></div>; }
function StatCard({ icon, label, value, color }: { icon: ReactNode; label: string; value: number; color: string }) { return <div className="rounded-[26px] bg-white p-5 shadow-sm"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${color === "yellow" ? "bg-[#fff0c7] text-[#f6a623]" : color === "orange" ? "bg-[#fff0ee] text-[#ff6b5c]" : "bg-[#edeafd] text-[#6048e8]"}`}>{icon}</div><p className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</p><p className="mt-1 font-display text-3xl font-black">{value}</p></div>; }
function ResultStat({ label, value }: { label: string; value: string | number }) { return <div className="reward-pop rounded-2xl bg-white/15 p-3"><p className="text-xs font-bold text-white/70">{label}</p><p className="mt-1 font-display text-2xl font-black">{value}</p></div>; }
function MapIcon({ size }: { size?: number }) { return <div style={{ fontSize: size ? size * .9 : 18 }}>🗺️</div>; }
