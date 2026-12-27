CREATE TABLE IF NOT EXISTS care_content (
  id TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
  updated_at TEXT NOT NULL,
  content_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS care_content_status_updated
  ON care_content (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS care_admin_audit (
  id TEXT PRIMARY KEY NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('published', 'updated', 'archived', 'rollback')),
  content_title TEXT NOT NULL,
  revision INTEGER NOT NULL,
  at TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  snapshot_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS care_admin_audit_at
  ON care_admin_audit (at DESC);
