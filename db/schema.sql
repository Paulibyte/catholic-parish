-- Parish Connect — Stage 1 schema (multi-parish)
-- Safe to re-run: every statement is idempotent.

CREATE TABLE IF NOT EXISTS parishes (
  id               SERIAL PRIMARY KEY,
  slug             TEXT UNIQUE NOT NULL,
  name             TEXT NOT NULL,
  diocese          TEXT,
  address          TEXT,
  phone            TEXT,
  email            TEXT,
  motto            TEXT,
  logo_path        TEXT,
  primary_color    TEXT NOT NULL DEFAULT '#6b1d2a',
  accent_color     TEXT NOT NULL DEFAULT '#c9a227',
  prayer_song_path TEXT,            -- song admin sets to play before prayers / with prayer alarms
  prayer_song_title TEXT,
  default_voice    TEXT NOT NULL DEFAULT 'en-NG-EzinneNeural',
  join_requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT UNIQUE,
  phone          TEXT UNIQUE,
  password_hash  TEXT NOT NULL,
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

-- A user can belong to more than one parish; role is per parish.
CREATE TABLE IF NOT EXISTS memberships (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parish_id  INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  role       TEXT NOT NULL DEFAULT 'member'
             CHECK (role IN ('member','catechist','priest','admin')),
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending','blocked')),
  society    TEXT,                 -- e.g. CWO, CMO, Legion of Mary, Youth (optional)
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, parish_id)
);

-- Prayer library. parish_id NULL = shared library for every parish.
-- A parish can override a shared prayer by creating one with the same key.
CREATE TABLE IF NOT EXISTS prayers (
  id          SERIAL PRIMARY KEY,
  parish_id   INT REFERENCES parishes(id) ON DELETE CASCADE,
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  category    TEXT NOT NULL,
  summary     TEXT,
  body        JSONB NOT NULL,       -- array of blocks: {t:'text'|'heading'|'rubric'|'vr'|'q', v, r?, repeat?}
  audio_path  TEXT,                 -- optional human recording that replaces AI voice
  sort_order  INT NOT NULL DEFAULT 100,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS prayers_scope_key ON prayers (COALESCE(parish_id, 0), key);

CREATE TABLE IF NOT EXISTS user_prefs (
  user_id     INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  voice       TEXT,                 -- null = parish default
  rate        NUMERIC(3,2) NOT NULL DEFAULT 1.00,
  text_size   TEXT NOT NULL DEFAULT 'md',
  play_song   BOOLEAN NOT NULL DEFAULT TRUE,
  favourites  TEXT[] NOT NULL DEFAULT '{}',
  hidden      TEXT[] NOT NULL DEFAULT '{}',
  rosary_extras TEXT[] NOT NULL DEFAULT '{opening}',   -- optional parts: opening, memorare, st-michael
  reminders   JSONB NOT NULL DEFAULT '[]',              -- [{id, prayer_key, label, time:'HH:MM', days:[0-6], enabled}]
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
