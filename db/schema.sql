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

-- ---------------- Stage 1.1 ----------------
-- Home page picture per parish (default: the bundled Holy Family image)
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS hero_image_path TEXT;

-- Platform-wide settings: diocese profile, donation appeal, bank details, Paystack keys (secret key encrypted)
CREATE TABLE IF NOT EXISTS app_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Leaders of the diocese the app serves (Archbishop, Bishop, Auxiliary Bishop, Vicar General, ...)
CREATE TABLE IF NOT EXISTS diocese_leaders (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  name        TEXT NOT NULL,
  photo_path  TEXT,
  bio         TEXT,
  sort_order  INT NOT NULL DEFAULT 100,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Free-will donations supporting the app's hosting and development
CREATE TABLE IF NOT EXISTS donations (
  id          SERIAL PRIMARY KEY,
  user_id     INT REFERENCES users(id) ON DELETE SET NULL,
  parish_id   INT REFERENCES parishes(id) ON DELETE SET NULL,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  method      TEXT NOT NULL CHECK (method IN ('paystack','transfer')),
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','success','failed','reported','confirmed','rejected')),
  reference   TEXT UNIQUE NOT NULL,
  donor_name  TEXT,
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS donations_created ON donations (created_at DESC);

-- ---------------- Stage 1.2: Latin ----------------
ALTER TABLE prayers ADD COLUMN IF NOT EXISTS body_la JSONB;        -- Latin version (same block format); NULL = English only
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS prayer_lang TEXT NOT NULL DEFAULT 'en';   -- en | la | both
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS latin_voice TEXT;

-- ---------------- Stage 2.1: hymns before / between decades / after prayers ----------------
-- prayer_song_* (above) is the hymn BEFORE prayers. A parish without its own uses the diocese default (app_settings 'songs').
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS prayer_between_path TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS prayer_between_title TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS prayer_after_path TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS prayer_after_title TEXT;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS song_breaks BOOLEAN NOT NULL DEFAULT TRUE;   -- short hymn between decades

-- ---------------- Stage 3: daily spiritual life ----------------
CREATE TABLE IF NOT EXISTS reflections (
  id          SERIAL PRIMARY KEY,
  parish_id   INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  day         DATE NOT NULL,                 -- the day it is for
  title       TEXT NOT NULL,
  scripture   TEXT,                          -- e.g. "Matthew 21:28-32"
  body        TEXT NOT NULL,
  audio_path  TEXT,                          -- the priest's own recording (optional)
  author_id   INT REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT,
  status      TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reflections_parish_day ON reflections (parish_id, day DESC);

-- Readings entered by the parish for a date (proper feasts, or licensed text the parish may use)
CREATE TABLE IF NOT EXISTS readings_overrides (
  parish_id  INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  note       TEXT,
  items      JSONB NOT NULL,                 -- [{label, ref, text?}]
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (parish_id, day)
);

ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS bible_translation TEXT NOT NULL DEFAULT 'web';

-- ---------------- Stage 4: news, announcements, notifications ----------------
CREATE TABLE IF NOT EXISTS posts (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL DEFAULT 'announcement' CHECK (kind IN ('announcement','news','bulletin','event')),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL DEFAULT '',
  images       JSONB NOT NULL DEFAULT '[]',     -- stored paths of pictures / flyers
  pdf_path     TEXT,                            -- bulletin or document
  pinned       BOOLEAN NOT NULL DEFAULT FALSE,
  publish_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ,
  status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  notify       BOOLEAN NOT NULL DEFAULT TRUE,   -- send a notification when it goes live
  notified_at  TIMESTAMPTZ,
  author_id    INT REFERENCES users(id) ON DELETE SET NULL,
  author_name  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_feed ON posts (parish_id, publish_at DESC);

-- In-app notifications (the bell). user_id NULL = everyone in the parish.
CREATE TABLE IF NOT EXISTS notifications (
  id          SERIAL PRIMARY KEY,
  parish_id   INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id     INT REFERENCES users(id) ON DELETE CASCADE,
  topic       TEXT NOT NULL DEFAULT 'news',      -- news | reflection | general
  title       TEXT NOT NULL,
  body        TEXT,
  url         TEXT,
  ref         TEXT UNIQUE,                       -- e.g. post:12, reflection:7 (prevents duplicates)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  pushed_at   TIMESTAMPTZ                        -- when phone/browser notifications were sent
);
CREATE INDEX IF NOT EXISTS notifications_parish ON notifications (parish_id, created_at DESC);

-- Phones and browsers that receive notifications
CREATE TABLE IF NOT EXISTS push_devices (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parish_id   INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('webpush','fcm')),
  token       TEXT UNIQUE NOT NULL,               -- web push endpoint, or FCM registration token
  keys        JSONB,                              -- web push p256dh/auth
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_ok_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS push_devices_parish ON push_devices (parish_id);

ALTER TABLE reflections ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS notifications_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS notify_news BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS notify_reflections BOOLEAN NOT NULL DEFAULT TRUE;

-- ---------------- Stage 5: parish giving ----------------
-- Finance role (treasurer / financial secretary): confirms transfers, records cash, sees reports.
DO $$ BEGIN
  ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check;
  ALTER TABLE memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('member','catechist','shop','finance','priest','admin'));
END $$;

-- Each parish receives its own money: its own Paystack keys and bank accounts.
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS paystack_public TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS paystack_secret_enc TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS receipt_prefix TEXT;
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS receipt_seq INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS parish_accounts (
  id             SERIAL PRIMARY KEY,
  parish_id      INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  bank_name      TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_name   TEXT NOT NULL,
  note           TEXT,
  active         BOOLEAN NOT NULL DEFAULT TRUE
);

-- What members give to: Tithe, AMC, Thanksgiving, Building fund ...
--   kind: free (any amount) | yearly (e.g. AMC: one payment per year, fixed amount) | monthly (e.g. tithe)
CREATE TABLE IF NOT EXISTS giving_funds (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  kind         TEXT NOT NULL DEFAULT 'free' CHECK (kind IN ('free','yearly','monthly')),
  amount_kobo  BIGINT,                 -- fixed/suggested amount (yearly dues such as AMC)
  description  TEXT,
  account_id   INT REFERENCES parish_accounts(id) ON DELETE SET NULL,
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INT NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS gifts (
  id            SERIAL PRIMARY KEY,
  parish_id     INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id       INT REFERENCES users(id) ON DELETE SET NULL,
  fund_id       INT REFERENCES giving_funds(id) ON DELETE SET NULL,
  fund_name     TEXT NOT NULL,                 -- kept even if the fund is renamed or removed
  amount_kobo   BIGINT NOT NULL CHECK (amount_kobo > 0),
  method        TEXT NOT NULL CHECK (method IN ('paystack','transfer','cash','pos','cheque')),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reported','paid','rejected','failed')),
  period        TEXT,                          -- '2026' for yearly dues, '2026-12' for monthly
  reference     TEXT UNIQUE NOT NULL,
  receipt_no    TEXT,
  donor_name    TEXT NOT NULL,
  donor_phone   TEXT,
  proof_path    TEXT,                          -- transfer slip / screenshot
  note          TEXT,
  recorded_by   INT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_by  INT REFERENCES users(id) ON DELETE SET NULL,
  reject_reason TEXT,
  paid_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gifts_parish ON gifts (parish_id, created_at DESC);
CREATE INDEX IF NOT EXISTS gifts_user ON gifts (user_id, created_at DESC);

-- ============ Stage 6: Bookings ============
-- Payments for bookings reuse the gifts table (same receipts, same finance queue).
ALTER TABLE gifts ADD COLUMN IF NOT EXISTS purpose    TEXT;   -- NULL = giving | 'intention' | 'hall'
ALTER TABLE gifts ADD COLUMN IF NOT EXISTS purpose_id INT;
CREATE INDEX IF NOT EXISTS gifts_purpose ON gifts (purpose, purpose_id) WHERE purpose IS NOT NULL;

ALTER TABLE parishes ADD COLUMN IF NOT EXISTS booking_settings JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Regular Mass times; members book intentions against these.
CREATE TABLE IF NOT EXISTS mass_times (
  id             SERIAL PRIMARY KEY,
  parish_id      INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  weekday        SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),   -- 0 = Sunday
  time           TEXT NOT NULL CHECK (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  label          TEXT,                       -- e.g. "1st Mass", "Igbo Mass", "Children's Mass"
  max_intentions INT,                        -- NULL = no limit
  active         BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS mass_times_parish ON mass_times (parish_id, weekday, time);

CREATE TABLE IF NOT EXISTS intention_types (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  stipend_kobo BIGINT NOT NULL DEFAULT 0,    -- minimum offering; 0 = free
  description  TEXT,
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INT NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS mass_intentions (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id      INT REFERENCES users(id) ON DELETE SET NULL,
  type_id      INT REFERENCES intention_types(id) ON DELETE SET NULL,
  type_name    TEXT NOT NULL,
  mass_date    DATE NOT NULL,
  mass_time    TEXT NOT NULL,
  mass_label   TEXT,
  intention    TEXT NOT NULL,                -- "For the repose of the soul of ..."
  requested_by TEXT NOT NULL,
  phone        TEXT,
  amount_kobo  BIGINT NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','awaiting','booked','read','cancelled')),
  recorded_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mass_intentions_day ON mass_intentions (parish_id, mass_date, mass_time);
CREATE INDEX IF NOT EXISTS mass_intentions_user ON mass_intentions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS prayer_requests (
  id         SERIAL PRIMARY KEY,
  parish_id  INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id    INT REFERENCES users(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  request    TEXT NOT NULL,
  anonymous  BOOLEAN NOT NULL DEFAULT FALSE,   -- read out without the name
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','prayed','archived')),
  prayed_at  TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS prayer_requests_parish ON prayer_requests (parish_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS halls (
  id                SERIAL PRIMARY KEY,
  parish_id         INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  capacity          INT,
  description       TEXT,
  photo_path        TEXT,
  price_full_kobo   BIGINT,
  price_half_kobo   BIGINT,
  deposit_kobo      BIGINT,                  -- amount that secures the date
  rules             TEXT,
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order        INT NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS hall_bookings (
  id            SERIAL PRIMARY KEY,
  parish_id     INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  hall_id       INT NOT NULL REFERENCES halls(id) ON DELETE CASCADE,
  user_id       INT REFERENCES users(id) ON DELETE SET NULL,
  event_date    DATE NOT NULL,
  slot          TEXT NOT NULL CHECK (slot IN ('full','morning','evening')),
  event_type    TEXT NOT NULL,
  title         TEXT,
  guests        INT,
  contact_name  TEXT NOT NULL,
  contact_phone TEXT,
  notes         TEXT,
  status        TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','confirmed','rejected','cancelled','completed')),
  price_kobo    BIGINT,
  deposit_kobo  BIGINT,
  admin_note    TEXT,
  decided_by    INT REFERENCES users(id) ON DELETE SET NULL,
  decided_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hall_bookings_day ON hall_bookings (hall_id, event_date);

CREATE TABLE IF NOT EXISTS hall_blocks (
  id         SERIAL PRIMARY KEY,
  parish_id  INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  hall_id    INT REFERENCES halls(id) ON DELETE CASCADE,   -- NULL = every hall
  day        DATE NOT NULL,
  reason     TEXT
);
CREATE INDEX IF NOT EXISTS hall_blocks_day ON hall_blocks (parish_id, day);

-- ============ Stage 7: Chat with priest / catechist ============
ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check;
ALTER TABLE memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('member','catechist','shop','finance','priest','admin'));

CREATE TABLE IF NOT EXISTS chat_topics (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT,
  icon         TEXT,
  welcome      TEXT,                     -- automatic first reply when a member starts a conversation
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INT NOT NULL DEFAULT 100
);
-- Who answers each topic (priests, catechists...). Only they can read its conversations.
CREATE TABLE IF NOT EXISTS chat_topic_handlers (
  topic_id  INT NOT NULL REFERENCES chat_topics(id) ON DELETE CASCADE,
  user_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (topic_id, user_id)
);
CREATE TABLE IF NOT EXISTS chat_conversations (
  id              SERIAL PRIMARY KEY,
  parish_id       INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  topic_id        INT REFERENCES chat_topics(id) ON DELETE SET NULL,
  topic_name      TEXT NOT NULL,
  member_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject         TEXT,
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  handled_by      INT REFERENCES users(id) ON DELETE SET NULL,   -- the priest/catechist who answered first
  member_read_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  staff_read_at   TIMESTAMPTZ,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_from_staff BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_conv_member ON chat_conversations (member_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS chat_conv_topic ON chat_conversations (topic_id, status, last_message_at DESC);
CREATE TABLE IF NOT EXISTS chat_messages (
  id              SERIAL PRIMARY KEY,
  conversation_id INT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id       INT REFERENCES users(id) ON DELETE SET NULL,
  from_staff      BOOLEAN NOT NULL DEFAULT FALSE,
  auto            BOOLEAN NOT NULL DEFAULT FALSE,
  body            TEXT,
  file_path       TEXT,
  file_kind       TEXT CHECK (file_kind IN ('image','voice','pdf')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_messages_conv ON chat_messages (conversation_id, id);
CREATE INDEX IF NOT EXISTS chat_messages_file ON chat_messages (file_path) WHERE file_path IS NOT NULL;

-- ============ Stage 8: Parish shop (repository) ============
ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check;
ALTER TABLE memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('member','catechist','shop','finance','priest','admin'));
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS shop_settings JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS shop_categories (
  id         SERIAL PRIMARY KEY,
  parish_id  INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  icon       TEXT,
  sort_order INT NOT NULL DEFAULT 100
);
CREATE TABLE IF NOT EXISTS shop_products (
  id           SERIAL PRIMARY KEY,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  category_id  INT REFERENCES shop_categories(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  description  TEXT,
  price_kobo   BIGINT NOT NULL CHECK (price_kobo >= 0),
  stock        INT,                          -- NULL = not counted
  variants     TEXT[] NOT NULL DEFAULT '{}', -- e.g. {Small, Medium, Large} or {Brown, Blue}
  photo_path   TEXT,
  photos       TEXT[] NOT NULL DEFAULT '{}',
  featured     BOOLEAN NOT NULL DEFAULT FALSE,
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INT NOT NULL DEFAULT 100,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shop_products_parish ON shop_products (parish_id, active, category_id);

CREATE TABLE IF NOT EXISTS shop_orders (
  id              SERIAL PRIMARY KEY,
  parish_id       INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id         INT REFERENCES users(id) ON DELETE SET NULL,
  order_no        TEXT NOT NULL UNIQUE,
  status          TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','awaiting','paid','ready','completed','cancelled')),
  pay_at_office   BOOLEAN NOT NULL DEFAULT FALSE,
  fulfil          TEXT NOT NULL DEFAULT 'pickup' CHECK (fulfil IN ('pickup','delivery')),
  customer_name   TEXT NOT NULL,
  phone           TEXT,
  address         TEXT,
  note            TEXT,
  subtotal_kobo   BIGINT NOT NULL,
  delivery_kobo   BIGINT NOT NULL DEFAULT 0,
  total_kobo      BIGINT NOT NULL,
  staff_note      TEXT,
  handled_by      INT REFERENCES users(id) ON DELETE SET NULL,
  paid_at         TIMESTAMPTZ,
  ready_at        TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shop_orders_parish ON shop_orders (parish_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS shop_orders_user ON shop_orders (user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS shop_order_items (
  id          SERIAL PRIMARY KEY,
  order_id    INT NOT NULL REFERENCES shop_orders(id) ON DELETE CASCADE,
  product_id  INT REFERENCES shop_products(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  variant     TEXT,
  price_kobo  BIGINT NOT NULL,
  qty         INT NOT NULL CHECK (qty > 0)
);

-- ============ Stage 9: Projects & donations ============
CREATE TABLE IF NOT EXISTS projects (
  id             SERIAL PRIMARY KEY,
  parish_id      INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  summary        TEXT,
  body           TEXT,
  cover_path     TEXT,
  photos         TEXT[] NOT NULL DEFAULT '{}',
  target_kobo    BIGINT,                       -- NULL = no fixed target
  ends_on        DATE,                         -- target date for the appeal
  status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','completed')),
  account_id     INT REFERENCES parish_accounts(id) ON DELETE SET NULL,
  allow_pledges  BOOLEAN NOT NULL DEFAULT TRUE,
  show_donors    BOOLEAN NOT NULL DEFAULT TRUE, -- honour roll of names (people can still give anonymously)
  show_amounts   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order     INT NOT NULL DEFAULT 100,
  announced_at   TIMESTAMPTZ,
  completed_at   TIMESTAMPTZ,
  created_by     INT REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS projects_parish ON projects (parish_id, status, sort_order);

CREATE TABLE IF NOT EXISTS project_updates (
  id           SERIAL PRIMARY KEY,
  project_id   INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  body         TEXT,
  photos       TEXT[] NOT NULL DEFAULT '{}',
  progress_pct INT CHECK (progress_pct BETWEEN 0 AND 100),   -- work done on site, not money
  author_id    INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_updates_project ON project_updates (project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS project_pledges (
  id           SERIAL PRIMARY KEY,
  project_id   INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  parish_id    INT NOT NULL REFERENCES parishes(id) ON DELETE CASCADE,
  user_id      INT REFERENCES users(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  phone        TEXT,
  amount_kobo  BIGINT NOT NULL CHECK (amount_kobo > 0),
  due_on       DATE,
  anonymous    BOOLEAN NOT NULL DEFAULT FALSE,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','fulfilled','cancelled')),
  reminded_at  TIMESTAMPTZ,
  fulfilled_at TIMESTAMPTZ,
  recorded_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_pledges_project ON project_pledges (project_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS project_pledges_one_open ON project_pledges (project_id, user_id) WHERE status = 'open' AND user_id IS NOT NULL;

ALTER TABLE gifts ADD COLUMN IF NOT EXISTS anonymous BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE gifts ADD COLUMN IF NOT EXISTS message   TEXT;   -- a short public message for the honour roll

-- ============ Stage 10: Production hardening ============
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 1;  -- bump to sign out every device
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Counters for rate limits (sign-in attempts, uploads, payments...). Old rows are cleaned by the worker.
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hits         INT NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

-- Who did what: role changes, money confirmations, key changes, cancellations...
CREATE TABLE IF NOT EXISTS audit_log (
  id         BIGSERIAL PRIMARY KEY,
  parish_id  INT REFERENCES parishes(id) ON DELETE CASCADE,
  user_id    INT REFERENCES users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,
  details    JSONB,
  ip         TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_parish ON audit_log (parish_id, created_at DESC);

-- Errors from phones/browsers, so problems are seen without asking members for screenshots.
CREATE TABLE IF NOT EXISTS client_errors (
  id         BIGSERIAL PRIMARY KEY,
  user_id    INT REFERENCES users(id) ON DELETE SET NULL,
  url        TEXT,
  message    TEXT,
  stack      TEXT,
  ua         TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS client_errors_time ON client_errors (created_at DESC);

-- ============ Parish voices (up to 7 chosen by the Parish Admin) ============
ALTER TABLE parishes ADD COLUMN IF NOT EXISTS voices TEXT[] NOT NULL DEFAULT '{}';
