const { createClient } = require('@libsql/client');

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function initDb() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      order_index INTEGER NOT NULL DEFAULT 0
    )
  `);  await db.execute(`
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_url TEXT NOT NULL,
      public_id TEXT NOT NULL,
      title TEXT,
      description TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS image_tags (
      image_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (image_id, tag_id)
    )
  `);

  const tagCols = await db.execute('PRAGMA table_info(tags)');
  if (!tagCols.rows.some(c => c.name === 'parent_id')) {
    await db.execute('ALTER TABLE tags ADD COLUMN parent_id INTEGER');
  }
}

module.exports = { db, initDb };