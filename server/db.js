const Database = require('better-sqlite3');
const db = new Database('portfolyo.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_url TEXT NOT NULL,
    public_id TEXT NOT NULL,
    title TEXT,
    tags TEXT NOT NULL DEFAULT '[]',
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Eski tablo varsa ve order_index kolonu yoksa ekle
try {
  db.exec(`ALTER TABLE images ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0`);
} catch (e) {
  // kolon zaten varsa hata verir, göz ardı et
}

module.exports = db;