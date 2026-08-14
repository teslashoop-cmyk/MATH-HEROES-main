ALTER TABLE games ADD COLUMN IF NOT EXISTS game_mode TEXT NOT NULL DEFAULT 'solo' CHECK (game_mode IN ('solo', 'local_multiplayer'));
ALTER TABLE games ADD COLUMN IF NOT EXISTS client_match_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS games_player_client_match_idx ON games(player_id, client_match_id) WHERE client_match_id IS NOT NULL;

ALTER TABLE game_answers ADD COLUMN IF NOT EXISTS player_id UUID REFERENCES players(id) ON DELETE SET NULL;
ALTER TABLE game_answers ADD COLUMN IF NOT EXISTS submission_order INTEGER;
ALTER TABLE game_answers ADD COLUMN IF NOT EXISTS points_awarded INTEGER NOT NULL DEFAULT 0 CHECK (points_awarded >= 0);

CREATE TABLE IF NOT EXISTS match_players (
  id UUID PRIMARY KEY,
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  player_identifier TEXT NOT NULL,
  hero_id INTEGER NOT NULL REFERENCES heroes(id),
  final_score INTEGER NOT NULL DEFAULT 0 CHECK (final_score >= 0),
  correct_answers INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers >= 0),
  wrong_answers INTEGER NOT NULL DEFAULT 0 CHECK (wrong_answers >= 0),
  average_response_time INTEGER NOT NULL DEFAULT 0 CHECK (average_response_time >= 0),
  placement INTEGER CHECK (placement BETWEEN 1 AND 4),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, player_identifier)
);

CREATE INDEX IF NOT EXISTS match_players_game_id_idx ON match_players(game_id);
CREATE INDEX IF NOT EXISTS game_answers_player_id_idx ON game_answers(player_id);
