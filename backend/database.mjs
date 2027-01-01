import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { migrate } from './migrations.mjs';

// ────────── 01. DATABASE CONNECTION / දත්ත සම්බන්ධතාව ──────────
export function openDatabase(path) {
  if(path !== ':memory:') mkdirSync(dirname(path),{recursive:true});
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  if(path !== ':memory:') db.exec('PRAGMA journal_mode=WAL;');
  // ────────── 02. DATABASE SCHEMA / Tables සහ relationships ──────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS auth_sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS preferences(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, theme TEXT NOT NULL DEFAULT 'lavender', daily INTEGER NOT NULL DEFAULT 30, annual INTEGER NOT NULL DEFAULT 24, reminder TEXT NOT NULL DEFAULT '', favorite_genre TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS books(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT NOT NULL DEFAULT 'Other', language TEXT NOT NULL DEFAULT 'English', pages INTEGER NOT NULL DEFAULT 0 CHECK(pages>=0), page INTEGER NOT NULL DEFAULT 0 CHECK(page>=0 AND page<=pages), status TEXT NOT NULL, format TEXT NOT NULL DEFAULT 'Physical', cover TEXT NOT NULL DEFAULT '', isbn TEXT NOT NULL DEFAULT '', shelf TEXT NOT NULL DEFAULT '', favorite INTEGER NOT NULL DEFAULT 0, owned INTEGER NOT NULL DEFAULT 0, price REAL NOT NULL DEFAULT 0 CHECK(price>=0), purchased TEXT NOT NULL DEFAULT '', rating INTEGER NOT NULL DEFAULT 0 CHECK(rating BETWEEN 0 AND 5), started TEXT NOT NULL DEFAULT '', finished TEXT NOT NULL DEFAULT '', created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS reading_sessions(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE, day TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes>0), pages INTEGER NOT NULL CHECK(pages>=0), mood TEXT NOT NULL DEFAULT '', created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_id INTEGER REFERENCES books(id) ON DELETE SET NULL, type TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, page INTEGER NOT NULL DEFAULT 0, mood TEXT NOT NULL DEFAULT '', day TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS goals(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, metric TEXT NOT NULL, target INTEGER NOT NULL CHECK(target>0), start TEXT NOT NULL, end TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, due TEXT NOT NULL, kind TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS study_sessions(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, subject TEXT NOT NULL, day TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes>0));
    CREATE TABLE IF NOT EXISTS loans(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE, person TEXT NOT NULL, due TEXT NOT NULL, direction TEXT NOT NULL, returned INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, content TEXT NOT NULL, topic TEXT NOT NULL, day TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS blocks(user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, blocked_id INTEGER REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(user_id,blocked_id));
    CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE, reason TEXT NOT NULL, UNIQUE(user_id,post_id));
    CREATE INDEX IF NOT EXISTS idx_books_user ON books(user_id);
    CREATE INDEX IF NOT EXISTS idx_reading_day ON reading_sessions(user_id,day);
  `);
  migrate(db);
  return db;
}
