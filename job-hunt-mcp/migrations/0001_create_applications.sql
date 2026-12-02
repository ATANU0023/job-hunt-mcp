CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    location TEXT,
    status TEXT NOT NULL DEFAULT 'saved',
    job_url TEXT,
    notes TEXT,
    applied_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_applications_status
ON applications(status);

CREATE INDEX IF NOT EXISTS idx_applications_user
ON applications(user_id);