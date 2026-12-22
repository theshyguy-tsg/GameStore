-- =====================================================================
-- 006: Align PostgreSQL user settings with the Rust Hub API contract
-- =====================================================================

ALTER TABLE user_settings
  ADD COLUMN IF NOT EXISTS sfx_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS ui_sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS bgm_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS haptics_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS mic_device_id VARCHAR(255) NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS allow_spectators BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS spectators_hear_voice BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE user_settings
SET noise_suppression = CASE noise_suppression
  WHEN 'standard' THEN 'light'
  WHEN 'high' THEN 'strong'
  ELSE 'strong'
END
WHERE noise_suppression NOT IN ('off', 'light', 'strong');

ALTER TABLE user_settings
  ALTER COLUMN noise_suppression SET DEFAULT 'strong';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_settings_noise_suppression_check'
      AND conrelid = 'user_settings'::regclass
  ) THEN
    ALTER TABLE user_settings
      ADD CONSTRAINT user_settings_noise_suppression_check
      CHECK (noise_suppression IN ('off', 'light', 'strong'));
  END IF;
END $$;