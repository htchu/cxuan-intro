import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client } from "@libsql/client";

let client: Client | undefined;
let schemaReady: Promise<void> | undefined;

// 資料庫連線：本機為 file:./data/app.db；部署時設定 TURSO_DATABASE_URL 指向 Turso（SQLite 相容）
export function db(): Client {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL ?? "file:./data/app.db";
    if (url.startsWith("file:")) {
      if (process.env.VERCEL) {
        throw new Error(
          "Vercel 上不能使用本機 SQLite 檔案（資料會遺失），請設定 TURSO_DATABASE_URL。",
        );
      }
      mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
    }
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  }
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS admins (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     password_hash TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token TEXT PRIMARY KEY,
     admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     starts_at TEXT NOT NULL,
     location TEXT NOT NULL,
     address TEXT,
     description TEXT,
     is_active INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  // 同時間只能有一場進行中的活動
  `CREATE UNIQUE INDEX IF NOT EXISTS one_active_event ON events(is_active) WHERE is_active = 1`,
  `CREATE TABLE IF NOT EXISTS registrations (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     event_id INTEGER NOT NULL REFERENCES events(id),
     name TEXT NOT NULL,
     email TEXT NOT NULL,
     phone TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     UNIQUE (event_id, email)
   )`,
];

// 第一次存取資料庫時建立資料表（只做一次）
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = db()
      .batch(SCHEMA, "write")
      .then(() => undefined)
      .catch((err) => {
        schemaReady = undefined;
        throw err;
      });
  }
  return schemaReady;
}
