CREATE TABLE IF NOT EXISTS heroes (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  avatar TEXT NOT NULL,
  unlock_level INTEGER NOT NULL DEFAULT 1 CHECK (unlock_level BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS levels (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  topic TEXT NOT NULL CHECK (topic IN ('addition', 'subtraction', 'multiplication', 'division', 'mixed')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  order_index INTEGER NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL CHECK (topic IN ('addition', 'subtraction', 'multiplication', 'division')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_en TEXT NOT NULL,
  question_fr TEXT NOT NULL,
  question_ar TEXT NOT NULL,
  explanation_en TEXT NOT NULL,
  explanation_fr TEXT NOT NULL,
  explanation_ar TEXT NOT NULL,
  answers JSONB NOT NULL,
  correct_answer INTEGER NOT NULL,
  level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_array_length(answers) = 4)
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'Math Hero',
  hero_id INTEGER NOT NULL REFERENCES heroes(id),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 10),
  coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
  stars INTEGER NOT NULL DEFAULT 0 CHECK (stars >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL REFERENCES levels(id),
  status TEXT NOT NULL CHECK (status IN ('playing', 'victory', 'defeat', 'draw', 'abandoned')),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  rope_power INTEGER NOT NULL DEFAULT 0 CHECK (rope_power BETWEEN -100 AND 100),
  correct_answers INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
  wrong_answers INTEGER NOT NULL DEFAULT 0 CHECK (wrong_answers >= 0),
  total_questions INTEGER NOT NULL DEFAULT 20 CHECK (total_questions > 0),
  stars INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  xp_earned INTEGER NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  coins_earned INTEGER NOT NULL DEFAULT 0 CHECK (coins_earned >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS game_answers (
  id UUID PRIMARY KEY,
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id),
  answer INTEGER,
  is_correct BOOLEAN NOT NULL,
  response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, question_id)
);

CREATE TABLE IF NOT EXISTS player_progress (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL REFERENCES levels(id),
  best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
  best_stars INTEGER NOT NULL DEFAULT 0 CHECK (best_stars BETWEEN 0 AND 3),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, level_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_fr TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  icon TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_achievements (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS daily_missions (
  id UUID PRIMARY KEY,
  mission_date DATE NOT NULL,
  type TEXT NOT NULL,
  target INTEGER NOT NULL CHECK (target > 0),
  reward_xp INTEGER NOT NULL DEFAULT 0 CHECK (reward_xp >= 0),
  reward_coins INTEGER NOT NULL DEFAULT 0 CHECK (reward_coins >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (mission_date, type)
);

CREATE TABLE IF NOT EXISTS player_missions (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mission_id UUID NOT NULL REFERENCES daily_missions(id) ON DELETE CASCADE,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  UNIQUE (player_id, mission_id)
);

CREATE TABLE IF NOT EXISTS player_settings (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fr', 'ar')),
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  music_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS games_player_id_idx ON games(player_id);
CREATE INDEX IF NOT EXISTS games_level_id_idx ON games(level_id);
CREATE INDEX IF NOT EXISTS game_answers_game_id_idx ON game_answers(game_id);
CREATE INDEX IF NOT EXISTS game_answers_question_id_idx ON game_answers(question_id);
CREATE INDEX IF NOT EXISTS player_progress_player_id_idx ON player_progress(player_id);
CREATE INDEX IF NOT EXISTS player_progress_level_id_idx ON player_progress(level_id);
CREATE INDEX IF NOT EXISTS player_achievements_player_id_idx ON player_achievements(player_id);
CREATE INDEX IF NOT EXISTS player_missions_player_id_idx ON player_missions(player_id);
