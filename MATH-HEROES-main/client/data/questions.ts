export type QuestionTopic = "addition" | "subtraction" | "multiplication" | "division";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fr" | "ar";
export type LocalizedQuestion = {
  id: string;
  text: Record<Language, string>;
  answers: number[];
  correctAnswer: number;
  topic: QuestionTopic;
  difficulty: QuestionDifficulty;
  explanation: Record<Language, string>;
};

type Seed = [number, number, QuestionTopic, QuestionDifficulty];
const seeds: Seed[] = [
  [2,3,"addition","easy"],[5,4,"addition","easy"],[7,6,"addition","easy"],[10,5,"addition","easy"],[8,9,"addition","easy"],[12,7,"addition","easy"],[14,5,"addition","easy"],[16,8,"addition","easy"],[9,11,"addition","easy"],[18,6,"addition","easy"],
  [24,18,"addition","medium"],[37,26,"addition","medium"],[45,39,"addition","medium"],[58,27,"addition","medium"],[64,29,"addition","medium"],[76,18,"addition","medium"],[83,47,"addition","medium"],[96,35,"addition","medium"],[125,48,"addition","medium"],[147,36,"addition","medium"],
  [128,247,"addition","hard"],[356,189,"addition","hard"],[475,368,"addition","hard"],[219,486,"addition","hard"],[527,296,"addition","hard"],[638,175,"addition","hard"],[749,186,"addition","hard"],[284,579,"addition","hard"],[815,127,"addition","hard"],[463,398,"addition","hard"],
  [8,3,"subtraction","easy"],[10,4,"subtraction","easy"],[15,7,"subtraction","easy"],[18,9,"subtraction","easy"],[20,6,"subtraction","easy"],[17,8,"subtraction","easy"],[25,10,"subtraction","easy"],[30,12,"subtraction","easy"],[22,5,"subtraction","easy"],[28,14,"subtraction","easy"],
  [32,17,"subtraction","medium"],[54,28,"subtraction","medium"],[73,39,"subtraction","medium"],[86,47,"subtraction","medium"],[95,38,"subtraction","medium"],[112,56,"subtraction","medium"],[134,67,"subtraction","medium"],[148,79,"subtraction","medium"],[167,88,"subtraction","medium"],[195,76,"subtraction","medium"],
  [245,128,"subtraction","hard"],[503,267,"subtraction","hard"],[724,389,"subtraction","hard"],[816,278,"subtraction","hard"],[930,485,"subtraction","hard"],[654,287,"subtraction","hard"],[1000,376,"subtraction","hard"],[782,194,"subtraction","hard"],[905,468,"subtraction","hard"],[643,219,"subtraction","hard"],
  [2,3,"multiplication","easy"],[4,5,"multiplication","easy"],[6,3,"multiplication","easy"],[7,4,"multiplication","easy"],[3,8,"multiplication","easy"],[5,6,"multiplication","easy"],[9,2,"multiplication","easy"],[4,7,"multiplication","easy"],[8,5,"multiplication","easy"],[6,6,"multiplication","easy"],
  [8,7,"multiplication","medium"],[9,6,"multiplication","medium"],[12,7,"multiplication","medium"],[14,5,"multiplication","medium"],[11,8,"multiplication","medium"],[13,6,"multiplication","medium"],[15,7,"multiplication","medium"],[16,4,"multiplication","medium"],[18,5,"multiplication","medium"],[12,9,"multiplication","medium"],[17,9,"multiplication","medium"],[19,4,"multiplication","medium"],[21,5,"multiplication","medium"],[22,6,"multiplication","medium"],[24,7,"multiplication","medium"],[25,8,"multiplication","medium"],[27,5,"multiplication","medium"],[28,6,"multiplication","medium"],[32,4,"multiplication","medium"],[35,4,"multiplication","medium"],
  [17,12,"multiplication","hard"],[24,13,"multiplication","hard"],[35,16,"multiplication","hard"],[28,17,"multiplication","hard"],[42,15,"multiplication","hard"],[36,24,"multiplication","hard"],[48,19,"multiplication","hard"],[27,32,"multiplication","hard"],[54,16,"multiplication","hard"],[63,14,"multiplication","hard"],
  [12,3,"division","easy"],[20,4,"division","easy"],[24,6,"division","easy"],[18,3,"division","easy"],[35,5,"division","easy"],[42,7,"division","easy"],[32,8,"division","easy"],[45,9,"division","easy"],[27,3,"division","easy"],[50,10,"division","easy"],
  [56,7,"division","medium"],[72,8,"division","medium"],[96,12,"division","medium"],[84,7,"division","medium"],[108,9,"division","medium"],[132,11,"division","medium"],[144,12,"division","medium"],[156,12,"division","medium"],[180,15,"division","medium"],[216,18,"division","medium"],
  [225,15,"division","hard"],[288,16,"division","hard"],[324,18,"division","hard"],[392,14,"division","hard"],[450,15,"division","hard"],[512,16,"division","hard"],[576,24,"division","hard"],[625,25,"division","hard"],[720,24,"division","hard"],[864,27,"division","hard"]
];

function makeQuestion([a, b, topic, difficulty]: Seed, index: number): LocalizedQuestion {
  const correctAnswer = topic === "addition" ? a + b : topic === "subtraction" ? a - b : topic === "multiplication" ? a * b : a / b;
  const expression = topic === "addition" ? `${a} + ${b}` : topic === "subtraction" ? `${a} − ${b}` : topic === "multiplication" ? `${a} × ${b}` : `${a} ÷ ${b}`;
  const offsets = [-(index % 3 + 1), index % 4 + 1, index % 5 + 2];
  const answers = Array.from(new Set([correctAnswer, ...offsets.map((offset) => correctAnswer + offset)])).filter((answer) => answer >= 0).slice(0, 4);
  while (answers.length < 4) answers.push(correctAnswer + answers.length + 3);
  const text = { en: `${expression} = ?`, fr: `${expression} = ?`, ar: `${expression} = ؟` };
  const explanation = { en: `${expression} = ${correctAnswer}`, fr: `${expression} = ${correctAnswer}`, ar: `${expression} = ${correctAnswer}` };
  return { id: `${topic}_${difficulty}_${String(index + 1).padStart(3, "0")}`, text, answers, correctAnswer, topic, difficulty, explanation };
}

export const questionBank = seeds.map(makeQuestion);

export function validateQuestion(question: LocalizedQuestion) {
  const valid = question.id && question.answers.length === 4 && new Set(question.answers).size === 4 && question.answers.includes(question.correctAnswer) && ["addition", "subtraction", "multiplication", "division"].includes(question.topic) && ["easy", "medium", "hard"].includes(question.difficulty) && Object.values(question.text).every(Boolean) && Object.values(question.explanation).every(Boolean);
  if (!valid && import.meta.env.DEV) console.error("Invalid Math Heroes question", question.id);
  return Boolean(valid);
}

const levelRules: Record<number, { topics: QuestionTopic[]; difficulties: QuestionDifficulty[] }> = {
  1: { topics: ["addition"], difficulties: ["easy", "medium"] }, 2: { topics: ["addition"], difficulties: ["easy", "medium"] },
  3: { topics: ["subtraction"], difficulties: ["easy", "medium"] }, 4: { topics: ["subtraction"], difficulties: ["easy", "medium"] },
  5: { topics: ["addition", "subtraction"], difficulties: ["medium"] }, 6: { topics: ["multiplication"], difficulties: ["easy", "medium"] },
  7: { topics: ["multiplication"], difficulties: ["medium"] }, 8: { topics: ["division"], difficulties: ["easy", "medium"] },
  9: { topics: ["addition", "subtraction", "multiplication", "division"], difficulties: ["medium"] }, 10: { topics: ["addition", "subtraction", "multiplication", "division"], difficulties: ["hard"] }
};

export function questionsForLevel(level: number) { const rule = levelRules[level] || levelRules[1]; return questionBank.filter((question) => rule.topics.includes(question.topic) && rule.difficulties.includes(question.difficulty) && validateQuestion(question)); }
