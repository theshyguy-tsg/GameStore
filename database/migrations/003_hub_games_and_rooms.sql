-- =====================================================================
-- 003: Multi-Game Hub Catalog, Rooms & Spectators
-- =====================================================================

CREATE TABLE IF NOT EXISTS games (
  id              VARCHAR(50) PRIMARY KEY, -- e.g. 'loan_bien', 'ma_soi'
  slug            VARCHAR(50) NOT NULL UNIQUE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  min_players     INTEGER NOT NULL,
  max_players     INTEGER NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  version         VARCHAR(20) NOT NULL DEFAULT '1.0.0',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_expansions (
  id              VARCHAR(60) PRIMARY KEY, -- e.g. 'base', 'dodge_city', 'high_noon'
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  is_required     BOOLEAN NOT NULL DEFAULT FALSE,
  is_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  release_order   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_game_expansions_game ON game_expansions(game_id, release_order);

CREATE TABLE IF NOT EXISTS rooms (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            VARCHAR(8) NOT NULL UNIQUE,
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id),
  host_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  title           VARCHAR(80),
  max_players     INTEGER NOT NULL DEFAULT 7,
  is_private      BOOLEAN NOT NULL DEFAULT FALSE,
  password_hash   TEXT,
  state           VARCHAR(20) NOT NULL DEFAULT 'waiting', -- waiting | playing | finished | closed
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rooms_game_state ON rooms(game_id, state);

CREATE TABLE IF NOT EXISTS room_expansions (
  room_id         UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  expansion_id    VARCHAR(60) NOT NULL REFERENCES game_expansions(id) ON DELETE CASCADE,
  PRIMARY KEY (room_id, expansion_id)
);

CREATE TABLE IF NOT EXISTS room_players (
  room_id         UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  seat_index      INTEGER NOT NULL,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  is_bot          BOOLEAN NOT NULL DEFAULT FALSE,
  bot_name        VARCHAR(60),
  is_ready        BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, seat_index)
);

CREATE TABLE IF NOT EXISTS room_settings (
  room_id               UUID PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
  is_private            BOOLEAN NOT NULL DEFAULT FALSE,
  block_strangers       BOOLEAN NOT NULL DEFAULT FALSE,
  allow_spectators      BOOLEAN NOT NULL DEFAULT TRUE,
  spectators_hear_voice BOOLEAN NOT NULL DEFAULT TRUE,
  rule_mode             VARCHAR(20) NOT NULL DEFAULT 'full',
  turn_timeout_sec      INTEGER NOT NULL DEFAULT 45,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_spectators (
  room_id         UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);
