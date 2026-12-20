-- =====================================================================
-- Game Hub Platform + Dust & Lead (BANG! IP-safe) — PostgreSQL Schema
-- Hỗ trợ: Tài khoản & Phân quyền, Avatar & Tương tác, Sảnh nhiều Game,
--         Phòng chơi, Mở rộng, Lịch sử trận đấu & Hệ thống Logs/Replay
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TÀI KHOẢN, ĐĂNG NHẬP & PHÂN QUYỀN
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username        VARCHAR(40) NOT NULL UNIQUE,
  email           VARCHAR(255) UNIQUE,
  password_hash   TEXT,                        -- NULL nếu đăng nhập OAuth / Guest
  auth_provider   VARCHAR(20) NOT NULL DEFAULT 'local', -- local | google | apple | guest
  provider_sub    VARCHAR(255),
  role            VARCHAR(20) NOT NULL DEFAULT 'player', -- player | moderator | admin
  coins           INTEGER NOT NULL DEFAULT 0,
  gems            INTEGER NOT NULL DEFAULT 0,
  xp              INTEGER NOT NULL DEFAULT 0,
  level           INTEGER NOT NULL DEFAULT 1,
  is_banned       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at   TIMESTAMPTZ
);

CREATE TABLE user_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token   TEXT NOT NULL UNIQUE,
  device_info     VARCHAR(255),
  ip_address      INET,
  expires_at      TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. AVATAR, TRANG PHỤC & HỒ SƠ SẢNH GAME
CREATE TABLE avatar_items (
  id              VARCHAR(60) PRIMARY KEY,
  category        VARCHAR(30) NOT NULL, -- base_avatar | frame | hat | outfit | emote | badge
  name            VARCHAR(100) NOT NULL,
  asset_url       TEXT,
  rarity          VARCHAR(20) NOT NULL DEFAULT 'common', -- common | rare | epic | legendary
  price_coins     INTEGER NOT NULL DEFAULT 0,
  price_gems      INTEGER NOT NULL DEFAULT 0,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE user_profiles (
  user_id         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name    VARCHAR(60) NOT NULL,
  bio             VARCHAR(240),
  avatar_id       VARCHAR(60) REFERENCES avatar_items(id),
  frame_id        VARCHAR(60) REFERENCES avatar_items(id),
  hat_id          VARCHAR(60) REFERENCES avatar_items(id),
  status          VARCHAR(20) NOT NULL DEFAULT 'offline', -- offline | lobby | in_room | in_game
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_inventory (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id         VARCHAR(60) NOT NULL REFERENCES avatar_items(id) ON DELETE CASCADE,
  acquired_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

-- 3. DANH MỤC SẢNH GAME & BẢN MỞ RỘNG (MULTI-GAME HUB)
CREATE TABLE games (
  id              VARCHAR(50) PRIMARY KEY, -- vd: 'dust_and_lead'
  slug            VARCHAR(50) NOT NULL UNIQUE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  min_players     INTEGER NOT NULL,
  max_players     INTEGER NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  version         VARCHAR(20) NOT NULL DEFAULT '1.0.0',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE game_expansions (
  id              VARCHAR(60) PRIMARY KEY, -- vd: 'base', 'dodge_city', 'high_noon'
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  is_required     BOOLEAN NOT NULL DEFAULT FALSE,
  is_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  release_order   INTEGER NOT NULL DEFAULT 0
);

-- 4. PHÒNG CHƠI & SẢNH CHỜ
CREATE TABLE rooms (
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

CREATE TABLE room_expansions (
  room_id         UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  expansion_id    VARCHAR(60) NOT NULL REFERENCES game_expansions(id) ON DELETE CASCADE,
  PRIMARY KEY (room_id, expansion_id)
);

CREATE TABLE room_players (
  room_id         UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  seat_index      INTEGER NOT NULL,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  is_bot          BOOLEAN NOT NULL DEFAULT FALSE,
  bot_name        VARCHAR(60),
  is_ready        BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, seat_index)
);

-- 5. TRẬN ĐẤU, TRẠNG THÁI & LOGS / REPLAY
CREATE TABLE matches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         UUID REFERENCES rooms(id) ON DELETE SET NULL,
  game_id         VARCHAR(50) NOT NULL REFERENCES games(id),
  expansions_used JSONB NOT NULL DEFAULT '["base"]'::jsonb,
  status          VARCHAR(20) NOT NULL DEFAULT 'playing', -- playing | finished | aborted
  winner_team     VARCHAR(30),
  total_rounds    INTEGER NOT NULL DEFAULT 0,
  snapshot_state  JSONB,                       -- State mới nhất để reconnect
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at        TIMESTAMPTZ
);

CREATE TABLE match_players (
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
  PRIMARY KEY (match_id, seat_index)
);

-- Bảng Logs chuẩn hóa cho từng hành động (phục vụ animation, replay & audit)
CREATE TABLE match_logs (
  id              BIGSERIAL PRIMARY KEY,
  match_id        UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  seq_no          INTEGER NOT NULL,
  round_no        INTEGER NOT NULL DEFAULT 1,
  actor_seat      INTEGER,
  target_seat     INTEGER,
  event_type      VARCHAR(40) NOT NULL, -- turn_start | draw | play_card | attack | dodge | damage | heal | eliminate | event_flip | train_move | legend_unlock
  payload         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_match_logs_match_seq ON match_logs(match_id, seq_no);

-- 6. BẠN BÈ, CHAT & TƯƠNG TÁC AVATAR TRONG SẢNH
CREATE TABLE friendships (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | accepted | blocked
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, friend_id)
);

CREATE TABLE avatar_interactions (
  id              BIGSERIAL PRIMARY KEY,
  room_id         UUID REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  interaction_type VARCHAR(30) NOT NULL, -- wave | cheers | lasso | laugh | emote
  item_id         VARCHAR(60) REFERENCES avatar_items(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. AUDIT / SYSTEM LOGS
CREATE TABLE system_logs (
  id              BIGSERIAL PRIMARY KEY,
  level           VARCHAR(12) NOT NULL, -- info | warn | error | security
  service         VARCHAR(40) NOT NULL, -- auth | hub | game_engine | ws
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  action          VARCHAR(60) NOT NULL,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_system_logs_created_at ON system_logs(created_at DESC);

-- 8. ĐỒNG BỘ CÀI ĐẶT NGƯỜI DÙNG, PHÒNG, NHÓM CHAT, DAILY & XẾP HẠNG (Mục #3)
CREATE TABLE IF NOT EXISTS user_settings (
  user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  master_volume       INTEGER NOT NULL DEFAULT 80,
  voice_volume        INTEGER NOT NULL DEFAULT 100,
  noise_suppression   VARCHAR(20) NOT NULL DEFAULT 'standard', -- off | standard | high
  echo_cancellation   BOOLEAN NOT NULL DEFAULT TRUE,
  auto_gain           BOOLEAN NOT NULL DEFAULT TRUE,
  invite_pref         VARCHAR(20) NOT NULL DEFAULT 'everyone', -- everyone | friends | none
  snow_enabled        BOOLEAN NOT NULL DEFAULT TRUE,
  sidebar_expanded    BOOLEAN NOT NULL DEFAULT FALSE,
  read_mail_ids       JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

CREATE TABLE IF NOT EXISTS chat_groups (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(80) NOT NULL,
  owner_id        UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_challenges (
  id              VARCHAR(40) PRIMARY KEY,
  title           VARCHAR(120) NOT NULL,
  reward_gold     INTEGER NOT NULL DEFAULT 150,
  target_date     DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS leaderboard_ratings (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id         VARCHAR(40) NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  elo             INTEGER NOT NULL DEFAULT 1000,
  wins            INTEGER NOT NULL DEFAULT 0,
  losses          INTEGER NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);
