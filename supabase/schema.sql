-- ============================================================
-- Instant Bill telemetry schema
-- Run this in the Supabase SQL Editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS installs (
  install_id  UUID PRIMARY KEY,
  platform    TEXT NOT NULL DEFAULT 'android',
  app_version TEXT NOT NULL DEFAULT '1.0.0',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  install_id  UUID NOT NULL REFERENCES installs(install_id),
  event_type  TEXT NOT NULL CHECK (event_type IN ('app_open', 'invoice_created', 'pro_upgraded')),
  payload     JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_type_created ON events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_install_id    ON events (install_id);
CREATE INDEX IF NOT EXISTS idx_installs_last_seen    ON installs (last_seen DESC);

-- ============================================================
-- RLS: app can insert/upsert events, admin can read.
-- ============================================================

ALTER TABLE installs ENABLE ROW LEVEL SECURITY;
ALTER TABLE events  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "App can insert installs" ON installs;
DROP POLICY IF EXISTS "App can update installs" ON installs;
DROP POLICY IF EXISTS "App can update own install" ON installs;
DROP POLICY IF EXISTS "App can insert events" ON events;
DROP POLICY IF EXISTS "Admin can read installs" ON installs;
DROP POLICY IF EXISTS "Admin can read events" ON events;

CREATE POLICY "App can insert installs"
  ON installs FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "App can update installs"
  ON installs FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "App can insert events"
  ON events FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Admin can read installs"
  ON installs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin can read events"
  ON events FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================
-- Dashboard views
-- ============================================================

CREATE OR REPLACE VIEW daily_active_users AS
SELECT
  date_trunc('day', last_seen)::date AS day,
  COUNT(*) AS active_users
FROM installs
WHERE last_seen > now() - interval '30 days'
GROUP BY 1
ORDER BY 1 DESC;

CREATE OR REPLACE VIEW daily_invoice_stats AS
SELECT
  date_trunc('day', e.created_at)::date AS day,
  COUNT(*) AS invoice_count,
  COALESCE(SUM((e.payload->>'grandTotal')::numeric), 0) AS total_value
FROM events e
WHERE e.event_type = 'invoice_created'
  AND e.created_at > now() - interval '90 days'
GROUP BY 1
ORDER BY 1 DESC;

CREATE OR REPLACE VIEW version_distribution AS
SELECT app_version, COUNT(*) AS install_count
FROM installs
GROUP BY 1
ORDER BY 2 DESC;

CREATE OR REPLACE VIEW dashboard_overview AS
SELECT
  (SELECT COUNT(*) FROM installs) AS installs_total,
  (SELECT COUNT(*) FROM installs WHERE last_seen > now() - interval '7 days') AS active_users_7d,
  (SELECT COUNT(*) FROM events WHERE event_type = 'invoice_created') AS invoices_total,
  (SELECT COALESCE(SUM((payload->>'grandTotal')::numeric), 0) FROM events WHERE event_type = 'invoice_created') AS invoice_value_total,
  (SELECT COUNT(*) FROM events WHERE event_type = 'pro_upgraded') AS pro_upgrades_total;
