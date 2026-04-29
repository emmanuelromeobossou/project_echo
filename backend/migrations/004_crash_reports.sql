CREATE TABLE IF NOT EXISTS crash_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind VARCHAR(64) NOT NULL,
  app_version VARCHAR(32),
  platform TEXT,
  electron_version VARCHAR(32),
  node_version VARCHAR(32),
  message TEXT,
  stack TEXT,
  extra JSONB,
  reporter_ip VARCHAR(64),
  reported_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crash_reports_created ON crash_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crash_reports_kind ON crash_reports(kind);
