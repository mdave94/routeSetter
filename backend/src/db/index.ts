import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { env } from '../lib/env.js';
import * as schema from './schema.js';

export const sqlite = createClient({ url: `file:${env.DATABASE_PATH}` });
export const db = drizzle(sqlite, { schema });

export async function applyMigrations(): Promise<void> {
  await sqlite.executeMultiple(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS walls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      image_path TEXT NOT NULL,
      image_width INTEGER NOT NULL,
      image_height INTEGER NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wall_id INTEGER NOT NULL REFERENCES walls(id) ON DELETE CASCADE,
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      grade TEXT,
      color TEXT,
      notes TEXT,
      is_public INTEGER NOT NULL DEFAULT 0,
      copied_from INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS holds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('start','middle','top','foot')),
      x_norm REAL NOT NULL,
      y_norm REAL NOT NULL,
      radius_norm REAL NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_walls_owner ON walls(owner_id);
    CREATE INDEX IF NOT EXISTS idx_walls_public ON walls(is_public);
    CREATE INDEX IF NOT EXISTS idx_routes_wall ON routes(wall_id);
    CREATE INDEX IF NOT EXISTS idx_routes_creator ON routes(created_by);
    CREATE INDEX IF NOT EXISTS idx_routes_public ON routes(is_public);
    CREATE INDEX IF NOT EXISTS idx_holds_route ON holds(route_id);
  `);
}
