-- Schéma Neon (Postgres 16+). Appliqué automatiquement au premier appel de l'API,
-- ou à la main : psql "$DATABASE_URL" -f db/schema.sql
CREATE TABLE IF NOT EXISTS games (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  source        text NOT NULL DEFAULT 'jouer',      -- 'jouer' | 'import'
  white         text NOT NULL,
  black         text NOT NULL,
  player_color  char(1) CHECK (player_color IN ('w','b')),
  level         text,
  result        text NOT NULL DEFAULT '*' CHECK (result IN ('1-0','0-1','1/2-1/2','*')),
  termination   text,
  opening       text,
  start_fen     text NOT NULL,
  pgn           text NOT NULL CHECK (length(pgn) <= 20000),
  moves         jsonb NOT NULL,                     -- [{san, uci}]
  ply_count     integer NOT NULL CHECK (ply_count BETWEEN 1 AND 600),
  analysis      jsonb,                              -- voir CLAUDE.md, section « Analyse »
  acc_w         real,
  acc_b         real,
  depth         integer
);
CREATE INDEX IF NOT EXISTS games_created_at_idx ON games (created_at DESC);

-- Rôle de l'application, en moindre privilège (lecture et écriture sur games, rien d'autre) :
-- CREATE ROLE chess_app LOGIN PASSWORD '…';
-- GRANT USAGE ON SCHEMA public TO chess_app;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON games TO chess_app;
