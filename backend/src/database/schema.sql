-- BharatDoc AI SQLite Schema

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  category TEXT DEFAULT 'general',
  preferred_language TEXT NOT NULL DEFAULT 'hi-IN',
  extracted_text TEXT,
  explanation TEXT,
  audio_path TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_documents_created_at
  ON documents (created_at DESC);
