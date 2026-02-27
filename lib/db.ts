import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure the data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize SQLite database connection
const dbPath = path.join(dataDir, 'minor-project.db');
export const db = new Database(dbPath, { verbose: console.log });

// Enable Write-Ahead Logging for better performance
db.pragma('journal_mode = WAL');

// Initialize schema if not exists
function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS url_cache (
      id TEXT PRIMARY KEY,
      url TEXT UNIQUE NOT NULL,
      title TEXT,
      scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      content TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS url_chunks (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      content TEXT NOT NULL,
      embedding TEXT NOT NULL
    );
  `);
}

// Call init on connection
initDB();

export default db;
