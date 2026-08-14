import "dotenv/config";
import { Pool } from "pg";
import { questionBank } from "../client/data/questions";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const levels = [
    [1, "Addition Easy", "addition", "easy"], [2, "Addition Easy", "addition", "easy"], [3, "Subtraction Easy", "subtraction", "easy"], [4, "Subtraction Easy", "subtraction", "easy"], [5, "Mixed Practice", "mixed", "medium"], [6, "Multiplication Easy", "multiplication", "easy"], [7, "Multiplication Medium", "multiplication", "medium"], [8, "Division Easy", "division", "easy"], [9, "Mixed Operations", "mixed", "medium"], [10, "Math Challenge", "mixed", "hard"],
  ];
  for (const [id, name, topic, difficulty] of levels) await client.query("INSERT INTO levels (id, name, topic, difficulty, order_index) VALUES ($1,$2,$3,$4,$1) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, topic=EXCLUDED.topic, difficulty=EXCLUDED.difficulty", [id, name, topic, difficulty]);
  const questionLevel = (question: typeof questionBank[number]) => question.difficulty === "hard" ? 10 : question.topic === "addition" && question.difficulty === "medium" ? 2 : question.topic === "subtraction" && question.difficulty === "medium" ? 4 : question.topic === "multiplication" && question.difficulty === "medium" ? 7 : question.topic === "division" && question.difficulty === "medium" ? 8 : question.topic === "addition" ? 1 : question.topic === "subtraction" ? 3 : question.topic === "multiplication" ? 6 : 8;
  for (const question of questionBank) await client.query("INSERT INTO questions (id, topic, difficulty, question_en, question_fr, question_ar, explanation_en, explanation_fr, explanation_ar, answers, correct_answer, level_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO UPDATE SET question_en=EXCLUDED.question_en, question_fr=EXCLUDED.question_fr, question_ar=EXCLUDED.question_ar, explanation_en=EXCLUDED.explanation_en, explanation_fr=EXCLUDED.explanation_fr, explanation_ar=EXCLUDED.explanation_ar, answers=EXCLUDED.answers, correct_answer=EXCLUDED.correct_answer, level_id=EXCLUDED.level_id", [question.id, question.topic, question.difficulty, question.text.en, question.text.fr, question.text.ar, question.explanation.en, question.explanation.fr, question.explanation.ar, JSON.stringify(question.answers), question.correctAnswer, questionLevel(question)]);
  await client.query("COMMIT");
  console.log(`Seeded ${questionBank.length} questions and ${levels.length} levels.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
