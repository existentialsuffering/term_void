import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, '../../ptt_translate.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    title TEXT,
    title_translated TEXT,
    category TEXT,
    is_online INTEGER DEFAULT 1,
    last_crawled_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aid TEXT UNIQUE NOT NULL,
    board TEXT NOT NULL,
    title TEXT NOT NULL,
    title_translated TEXT,
    author TEXT,
    date TEXT,
    url TEXT,
    content TEXT,
    content_translated TEXT,
    ip TEXT,
    pushes INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL,
    user TEXT,
    tag TEXT,
    content TEXT NOT NULL,
    content_translated TEXT,
    date TEXT,
    ip TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
  )
`);

try {
  db.exec('ALTER TABLE boards ADD COLUMN title_translated TEXT');
} catch (e) {
  if (!String(e.message).includes('duplicate column name')) throw e;
}
try {
  db.exec('ALTER TABLE articles ADD COLUMN title_translated TEXT');
} catch (e) {
  if (!String(e.message).includes('duplicate column name')) throw e;
}

export default db;
