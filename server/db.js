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

  const eventCols = await db.execute('PRAGMA table_info(events)');
  if (!eventCols.rows.some(c => c.name === 'image_url')) {
    await db.execute("ALTER TABLE events ADD COLUMN image_url TEXT DEFAULT ''");
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT DEFAULT '',
      title TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      about TEXT DEFAULT '',
      socials TEXT DEFAULT '{}',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS experience (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      description TEXT DEFAULT '',
      order_index INTEGER NOT NULL DEFAULT 0
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      description TEXT DEFAULT '',
      link TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      date TEXT DEFAULT '',
      location TEXT DEFAULT '',
      description TEXT DEFAULT '',
      link TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS featured_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_id INTEGER NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      UNIQUE(image_id)
    )
  `);

  const profileRes = await db.execute('SELECT COUNT(*) as c FROM profile');
  if (profileRes.rows[0].c === 0) {
    await db.execute({
      sql: `INSERT INTO profile (id, name, title, bio, about, socials) VALUES (1, ?, ?, ?, ?, ?)`,
      args: [
        'Adınız Soyadınız',
        'Grafik Tasarımcı | Fotoğrafçı',
        'Merhaba! Ben Vasquenos, yaratıcı çalışmalarımla markalara ve bireylere benzersiz bir kimlik kazandırıyorum. Bu portfolyoda beni ve işlerimi keşfedebilirsiniz.',
        'Merhaba! Ben Adınız Soyadınız.\n\nYaratıcılığımı tasarım ve görsel sanatlar alanında kullanan bir profesyonelim. Markalara özgün kimlikler, kişilere unutulmaz deneyimler tasarlıyorum.\n\nBu sitesinde çalışmalarımı, deneyimlerimi ve katıldığım etkinlikleri bulabilirsiniz. Benimle iletişime geçmek için aşağıdaki kanalları kullanabilirsiniz.',
        JSON.stringify({
          linkedin: 'https://linkedin.com/in/KULLANICI_ADIN',
          behance: 'https://behance.net/KULLANICI_ADIN',
          instagram: 'https://instagram.com/KULLANICI_ADIN',
          x: 'https://x.com/KULLANICI_ADIN',
          email: 'mail@ornek.com'
        })
      ]
    });
    console.log('Örnek profil verisi eklendi (admin panelinden düzenleyebilirsiniz)');
  }
}

module.exports = { db, initDb };