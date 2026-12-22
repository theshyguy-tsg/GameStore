-- =====================================================================
-- 004: Matches, Replay Logs, Leaderboard Ratings & System Audit Logs
-- =====================================================================

CREATE TABLE IF NOT EXISTS matches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         UUID REFERENCES rooms(id) ON DELETE SET NULL,
  room_code       VARCHAR(8),
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id),
  expansions_used JSONB NOT NULL DEFAULT '["base"]'::jsonb,
  status          VARCHAR(20) NOT NULL DEFAULT 'playing', -- playing | finished | aborted
  winner_team     VARCHAR(30),
  winner_label    VARCHAR(80),
  total_rounds    INTEGER NOT NULL DEFAULT 0,
  snapshot_state  JSONB,                                  -- Latest serialized state for reconnect
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at        TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_matches_game_ended ON matches(game_id, ended_at DESC);

CREATE TABLE IF NOT EXISTS match_players (
  match_id        UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  seat_index      INTEGER NOT NULL,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  is_bot          BOOLEAN NOT NULL DEFAULT FALSE,
  role_id         VARCHAR(30),
  character_id    VARCHAR(60),
  final_hp        INTEGER,
  survived        BOOLEAN NOT NULL DEFAULT FALSE,
  won             BOOLEAN NOT NULL DEFAULT FALSE,
  damage_dealt    INTEGER NOT NULL DEFAULT 0,
  eliminations    INTEGER NOT NULL DEFAULT 0,
  stats           JSONB NOT NULL DEFAULT '{}'::jsonb,     -- Game-specific metrics
  PRIMARY KEY (match_id, seat_index)
);

CREATE TABLE IF NOT EXISTS match_logs (
  id              BIGSERIAL PRIMARY KEY,
  match_id        UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  seq_no          INTEGER NOT NULL,
  round_no        INTEGER NOT NULL DEFAULT 1,
  actor_seat      INTEGER,
  target_seat     INTEGER,
  event_type      VARCHAR(40) NOT NULL,
  payload         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_match_logs_match_seq ON match_logs(match_id, seq_no);

CREATE TABLE IF NOT EXISTS leaderboard_ratings (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  elo             INTEGER NOT NULL DEFAULT 1000,
  wins            INTEGER NOT NULL DEFAULT 0,
  losses          INTEGER NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX IF NOT EXISTS idx_leaderboard_game_elo ON leaderboard_ratings(game_id, elo DESC);

CREATE TABLE IF NOT EXISTS system_logs (
  id              BIGSERIAL PRIMARY KEY,
  level           VARCHAR(12) NOT NULL, -- info | warn | error | security
  service         VARCHAR(40) NOT NULL, -- auth | hub | game_engine | ws
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  action          VARCHAR(60) NOT NULL,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
