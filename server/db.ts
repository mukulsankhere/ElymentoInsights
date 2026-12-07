import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync as SqliteDatabase } from 'node:sqlite';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');

export type AppDatabase = SqliteDatabase;

export function resolveDatabasePath(explicitPath?: string): string {
  if (explicitPath) return explicitPath;
  const envPath = process.env.DATABASE_PATH?.trim();
  if (envPath) return envPath;
  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return ':memory:';
  }
  return path.resolve(process.cwd(), 'data', 'elymento.db');
}

export function createDatabase(dbPath?: string): AppDatabase {
  const resolvedPath = resolveDatabasePath(dbPath);

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_login_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS otp_challenges (
      email TEXT PRIMARY KEY,
      otp_hash BLOB NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_sent_at INTEGER NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('signin', 'signup')),
      full_name TEXT NOT NULL,
      company_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      session_id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      signed_in_at TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS login_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (event_type IN ('signup', 'signin')),
      client_ip TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('contact', 'demo')),
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      company TEXT,
      erp TEXT,
      team_size TEXT,
      focus TEXT,
      message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS demo_requests (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      erp TEXT NOT NULL,
      team_size TEXT NOT NULL,
      focus TEXT,
      status TEXT NOT NULL DEFAULT 'confirmed',
      user_email TEXT,
      created_at TEXT NOT NULL
    );

    INSERT OR IGNORE INTO demo_requests (
      id, name, company, email, phone, erp, team_size, focus, status, created_at
    )
    SELECT
      id,
      name,
      COALESCE(company, ''),
      email,
      phone,
      COALESCE(erp, 'Tally'),
      COALESCE(team_size, '15–50 Distributors'),
      focus,
      'confirmed',
      created_at
    FROM leads
    WHERE type = 'demo';

    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_otp_expires_at ON otp_challenges(expires_at);
    CREATE INDEX IF NOT EXISTS idx_login_events_email ON login_events(email);
    CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
    CREATE INDEX IF NOT EXISTS idx_demo_requests_email ON demo_requests(email);
    CREATE INDEX IF NOT EXISTS idx_demo_requests_user_email ON demo_requests(user_email);
    CREATE INDEX IF NOT EXISTS idx_demo_requests_created_at ON demo_requests(created_at);
  `);

  return db;
}
