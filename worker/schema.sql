-- Hanoi Pins — Cloudflare D1 (SQLite) Schema
-- Run once via: npx wrangler d1 execute hanoi-pins-db --remote --file=./worker/schema.sql
-- (The Worker also runs CREATE TABLE IF NOT EXISTS automatically on cold start.)

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  headline TEXT NOT NULL DEFAULT '',
  sapo TEXT NOT NULL DEFAULT '',
  place_name TEXT NOT NULL,
  address TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Tâm sự Hà Nội',
  lat REAL,
  lng REAL,
  story TEXT NOT NULL,
  media_url TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Chờ duyệt',
  editor_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Hiển thị',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comments_post_status ON comments(post_id, status);

CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
