-- =====================================================================
-- 005: Social (Friends, Chat, Avatar Interactions) & Daily Engagement
-- =====================================================================

CREATE TABLE IF NOT EXISTS friendships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, friend_id)
);
CREATE INDEX IF NOT EXISTS idx_friendships_friend_status ON friendships(friend_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_user_status ON friendships(user_id, status);

CREATE TABLE IF NOT EXISTS chat_groups (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(80) NOT NULL,
  owner_id        UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope           VARCHAR(20) NOT NULL CHECK (scope IN ('world', 'room', 'group')),
  room_code       VARCHAR(8),
  group_id        UUID REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  display_name    VARCHAR(60) NOT NULL,
  text            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_scope_created ON chat_messages(scope, room_code, created_at DESC);

CREATE TABLE IF NOT EXISTS avatar_interactions (
  id                BIGSERIAL PRIMARY KEY,
  room_id           UUID REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  interaction_type  VARCHAR(30) NOT NULL, -- wave | cheers | broadside | laugh | emote
  item_id           VARCHAR(60) REFERENCES avatar_items(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_challenges (
  id              VARCHAR(40) PRIMARY KEY,
  title           VARCHAR(120) NOT NULL,
  reward_gold     INTEGER NOT NULL DEFAULT 150,
  target_date     DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS daily_claims (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date_key        VARCHAR(10) NOT NULL, -- YYYY-MM-DD
  reward_coins    INTEGER NOT NULL DEFAULT 100,
  claimed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, date_key)
);
