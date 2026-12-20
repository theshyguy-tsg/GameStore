-- Loạn Biển Hub — Neon PostgreSQL Schema
-- Compatible with Neon Postgres, Supabase Postgres, and self-hosted PostgreSQL 15+

CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY,
  username       TEXT UNIQUE NOT NULL,
  email          TEXT UNIQUE,
  auth_provider  TEXT NOT NULL DEFAULT 'guest', -- 'guest' | 'google'
  google_sub     TEXT UNIQUE,
  level          INTEGER NOT NULL DEFAULT 1,
  xp             INTEGER NOT NULL DEFAULT 0,
  coins          INTEGER NOT NULL DEFAULT 500,
  wins           INTEGER NOT NULL DEFAULT 0,
  games_played   INTEGER NOT NULL DEFAULT 0,
  streak         INTEGER NOT NULL DEFAULT 1,
  last_login_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token       TEXT PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS profiles (
  user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name       TEXT NOT NULL,
  bio                TEXT NOT NULL DEFAULT '',
  avatar_id          TEXT NOT NULL DEFAULT 'av_navy_01',
  custom_avatar_url  TEXT,
  hat_id             TEXT,
  frame_id           TEXT DEFAULT 'fr_teal_wave',
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data        JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS friendships (
  id            UUID PRIMARY KEY,
  from_user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (from_user_id, to_user_id)
);
CREATE INDEX IF NOT EXISTS idx_friendships_to_status ON friendships(to_user_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_from_status ON friendships(from_user_id, status);

CREATE TABLE IF NOT EXISTS chat_messages (
  id            UUID PRIMARY KEY,
  scope         TEXT NOT NULL CHECK (scope IN ('world', 'room')),
  room_code     TEXT,
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  display_name  TEXT NOT NULL,
  text          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_scope_created ON chat_messages(scope, room_code, created_at DESC);

CREATE TABLE IF NOT EXISTS matches (
  id            UUID PRIMARY KEY,
  room_code     TEXT NOT NULL,
  game_id       TEXT NOT NULL DEFAULT 'loan_bien',
  expansions    JSONB NOT NULL DEFAULT '["base"]'::jsonb,
  winner_team   TEXT,
  winner_label  TEXT,
  rounds        INTEGER NOT NULL DEFAULT 1,
  players       JSONB NOT NULL DEFAULT '[]'::jsonb,
  ended_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_matches_ended ON matches(ended_at DESC);

CREATE TABLE IF NOT EXISTS daily_claims (
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date_key      TEXT NOT NULL, -- YYYY-MM-DD
  reward_coins  INTEGER NOT NULL DEFAULT 100,
  claimed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, date_key)
);

CREATE TABLE IF NOT EXISTS avatar_items (
  id           TEXT PRIMARY KEY,
  category     TEXT NOT NULL, -- 'base_avatar' | 'hat' | 'frame'
  name         TEXT NOT NULL,
  icon         TEXT NOT NULL,
  color        TEXT NOT NULL,
  price_coins  INTEGER NOT NULL DEFAULT 0,
  is_default   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS email_otps (
  email       TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default avatar catalog
INSERT INTO avatar_items (id, category, name, icon, color, price_coins, is_default) VALUES
  ('av_navy_01',      'base_avatar', 'Thủy Thủ Hải Quân',  'navy',       '#1B4965', 0,    TRUE),
  ('av_pirate_01',    'base_avatar', 'Hải Tặc Tự Do',      'pirate',     '#6E2525', 0,    TRUE),
  ('av_navigator_01', 'base_avatar', 'Hoa Tiêu Biển',      'compass',    '#1B5E52', 0,    TRUE),
  ('av_admiral_01',   'base_avatar', 'Đô Đốc Vàng',        'admiral',    '#7D5A18', 0,    TRUE),
  ('hat_tricorn',     'hat',         'Mũ Ba Sừng Đen',     'hat_pirate', '#243044', 450,  FALSE),
  ('hat_admiral',     'hat',         'Mũ Đô Đốc Vàng',     'hat_navy',   '#C99732', 500,  FALSE),
  ('fr_brass_helm',   'frame',       'Khung Bánh Lái Vàng','frame_gold', '#E4B44B', 1200, FALSE),
  ('fr_teal_wave',    'frame',       'Khung Sóng Ngọc',    'frame_teal', '#2A9D8F', 600,  FALSE)
ON CONFLICT (id) DO NOTHING;
