-- =====================================================================
-- 002: Profiles, Cosmetics (Avatars/Hats/Frames/Emotes) & User Settings
-- =====================================================================

CREATE TABLE IF NOT EXISTS avatar_items (
  id              VARCHAR(60) PRIMARY KEY,
  category        VARCHAR(30) NOT NULL, -- base_avatar | frame | hat | outfit | emote | badge
  name            VARCHAR(100) NOT NULL,
  icon            VARCHAR(60),
  color           VARCHAR(20),
  asset_url       TEXT,
  rarity          VARCHAR(20) NOT NULL DEFAULT 'common', -- common | rare | epic | legendary
  price_coins     INTEGER NOT NULL DEFAULT 0,
  price_gems      INTEGER NOT NULL DEFAULT 0,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id           UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name      VARCHAR(60) NOT NULL,
  bio               VARCHAR(240) NOT NULL DEFAULT '',
  avatar_id         VARCHAR(60) REFERENCES avatar_items(id),
  custom_avatar_url TEXT,
  frame_id          VARCHAR(60) REFERENCES avatar_items(id),
  hat_id            VARCHAR(60) REFERENCES avatar_items(id),
  status            VARCHAR(20) NOT NULL DEFAULT 'offline', -- offline | lobby | in_room | in_game
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_inventory (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id         VARCHAR(60) NOT NULL REFERENCES avatar_items(id) ON DELETE CASCADE,
  acquired_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  master_volume       INTEGER NOT NULL DEFAULT 80,
  voice_volume        INTEGER NOT NULL DEFAULT 100,
  noise_suppression   VARCHAR(20) NOT NULL DEFAULT 'strong', -- off | light | strong
  sfx_enabled         BOOLEAN NOT NULL DEFAULT TRUE,
  ui_sound_enabled    BOOLEAN NOT NULL DEFAULT TRUE,
  bgm_enabled         BOOLEAN NOT NULL DEFAULT TRUE,
  haptics_enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  mic_device_id       VARCHAR(255) NOT NULL DEFAULT 'default',
  allow_spectators    BOOLEAN NOT NULL DEFAULT TRUE,
  spectators_hear_voice BOOLEAN NOT NULL DEFAULT TRUE,
  echo_cancellation   BOOLEAN NOT NULL DEFAULT TRUE,
  auto_gain           BOOLEAN NOT NULL DEFAULT TRUE,
  invite_pref         VARCHAR(20) NOT NULL DEFAULT 'everyone', -- everyone | friends | none
  snow_enabled        BOOLEAN NOT NULL DEFAULT TRUE,
  sidebar_expanded    BOOLEAN NOT NULL DEFAULT FALSE,
  read_mail_ids       JSONB NOT NULL DEFAULT '[]'::jsonb,
  extra               JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_settings_noise_suppression_check
    CHECK (noise_suppression IN ('off', 'light', 'strong'))
);
