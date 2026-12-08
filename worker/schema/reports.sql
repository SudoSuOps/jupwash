-- Clean Reports (D1 database: jupwash-reports, binding REPORTS_DB)
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,          -- 22-char base64url, 128 random bits; the only key to a report
  created_at TEXT NOT NULL,     -- ISO timestamp
  data TEXT NOT NULL            -- sanitized report JSON (see cleanReport in worker/index.js)
);
