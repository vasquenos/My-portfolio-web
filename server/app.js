const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { v2: cloudinary } = require('cloudinary');
const { db, initDb } = require('./db');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('CORS hatası'));
  }
}));
app.use(express.json({ limit: '2mb' }));

const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use('/api', generalLimiter);
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

const CLOUDINARY_FOLDER = process.env.CLOUDINARY_FOLDER || 'vasquenos-portfolyo';

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Token yok' });
  try {
    jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Geçersiz token' });
  }
}

async function getOrCreateTag(name) {
  const existing = await db.execute({ sql: 'SELECT * FROM tags WHERE name = ?', args: [name] });
  if (existing.rows.length > 0) return existing.rows[0];
  const maxRes = await db.execute('SELECT MAX(order_index) as m FROM tags');
  const nextOrder = (maxRes.rows[0].m || 0) + 1;
  const insertRes = await db.execute({ sql: 'INSERT INTO tags (name, order_index) VALUES (?, ?)', args: [name, nextOrder] });
  return { id: Number(insertRes.lastInsertRowid), name, order_index: nextOrder };
}

async function attachTags(imageRows) {
  if (imageRows.length === 0) return [];
  const ids = imageRows.map(r => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const tagsRes = await db.execute({
    sql: `SELECT image_tags.image_id, tags.name FROM image_tags JOIN tags ON tags.id = image_tags.tag_id WHERE image_tags.image_id IN (${placeholders})`,
    args: ids
  });
  const tagMap = {};
  tagsRes.rows.forEach(row => {
    if (!tagMap[row.image_id]) tagMap[row.image_id] = [];
    tagMap[row.image_id].push(row.name);
  });
  return imageRows.map(r => ({ ...r, tags: tagMap[r.id] || [] }));
}

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const { password } = req.body;
  if (!password || typeof password !== 'string') return res.status(400).json({ error: 'Şifre gerekli' });
  const valid = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH || '');
  if (!valid) return res.status(401).json({ error: 'Şifre hatalı' });
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token });
});

app.get('/api/images', async (req, res) => {
  const { tag } = req.query;
  let result;
  if (tag) {
    result = await db.execute({
      sql: `
        SELECT images.*, image_tags.order_index as tag_order
        FROM images
        JOIN image_tags ON image_tags.image_id = images.id
        JOIN tags ON tags.id = image_tags.tag_id
        WHERE tags.name = ?
        ORDER BY image_tags.order_index ASC
      `,
      args: [tag]
    });
  } else {
    result = await db.execute('SELECT * FROM images ORDER BY order_index ASC');
  }
  const withTags = await attachTags(result.rows);
  res.json(withTags);
});

app.get('/api/tags', async (req, res) => {
  const result = await db.execute('SELECT * FROM tags ORDER BY order_index ASC');
  res.json(result.rows.map(r => r.name));
});

app.post('/api/cloudinary/sign', requireAuth, (req, res) => {
  const timestamp = Math.round(Date.now() / 1000);
  const params = `folder=${CLOUDINARY_FOLDER}&timestamp=${timestamp}`;
  const signature = crypto.createHash('sha1').update(`${params}${process.env.CLOUDINARY_API_SECRET}`).digest('hex');
  res.json({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    folder: CLOUDINARY_FOLDER,
    signature
  });
});

app.post('/api/images', requireAuth, async (req, res) => {
  const { title, description, tags, image_url, public_id } = req.body;
  if (!image_url || !public_id) return res.status(400).json({ error: 'image_url ve public_id gerekli' });

  let tagsArr;
  try { tagsArr = Array.isArray(tags) ? tags : JSON.parse(tags || '[]'); } catch { return res.status(400).json({ error: 'Geçersiz etiket verisi' }); }

  try {
    const safeTitle = (title || '').toString().slice(0, 120);
    const safeDesc = (description || '').toString().slice(0, 500);
    const maxRes = await db.execute('SELECT MAX(order_index) as m FROM images');
    const nextOrder = (maxRes.rows[0].m || 0) + 1;
    const insertRes = await db.execute({
      sql: 'INSERT INTO images (image_url, public_id, title, description, order_index) VALUES (?, ?, ?, ?, ?)',
      args: [image_url, public_id, safeTitle, safeDesc, nextOrder]
    });
    const imageId = Number(insertRes.lastInsertRowid);

    for (const tagName of tagsArr) {
      const tag = await getOrCreateTag(tagName);
      const maxTagOrderRes = await db.execute({ sql: 'SELECT MAX(order_index) as m FROM image_tags WHERE tag_id = ?', args: [tag.id] });
      const tagOrder = (maxTagOrderRes.rows[0].m || 0) + 1;
      await db.execute({ sql: 'INSERT INTO image_tags (image_id, tag_id, order_index) VALUES (?, ?, ?)', args: [imageId, tag.id, tagOrder] });
    }

    res.json({ id: imageId, image_url });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Görsel kaydedilemedi' });
  }
});

app.patch('/api/images/:id', requireAuth, async (req, res) => {
  const { title, description } = req.body;
  await db.execute({
    sql: 'UPDATE images SET title = ?, description = ? WHERE id = ?',
    args: [(title || '').slice(0, 120), (description || '').slice(0, 500), req.params.id]
  });
  res.json({ ok: true });
});

app.patch('/api/images/:id/tags', requireAuth, async (req, res) => {
  const { tags } = req.body;
  if (!Array.isArray(tags)) return res.status(400).json({ error: 'Geçersiz etiket verisi' });
  const imageId = req.params.id;
  await db.execute({ sql: 'DELETE FROM image_tags WHERE image_id = ?', args: [imageId] });
  for (const tagName of tags) {
    const tag = await getOrCreateTag(tagName);
    const maxTagOrderRes = await db.execute({ sql: 'SELECT MAX(order_index) as m FROM image_tags WHERE tag_id = ?', args: [tag.id] });
    const tagOrder = (maxTagOrderRes.rows[0].m || 0) + 1;
    await db.execute({ sql: 'INSERT INTO image_tags (image_id, tag_id, order_index) VALUES (?, ?, ?)', args: [imageId, tag.id, tagOrder] });
  }
  res.json({ ok: true });
});

app.patch('/api/images/reorder', requireAuth, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  for (let i = 0; i < ids.length; i++) {
    await db.execute({ sql: 'UPDATE images SET order_index = ? WHERE id = ?', args: [i, ids[i]] });
  }
  res.json({ ok: true });
});

app.patch('/api/images/reorder-in-tag', requireAuth, async (req, res) => {
  const { tag, ids } = req.body;
  if (!tag || !Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  const tagRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [tag] });
  if (tagRes.rows.length === 0) return res.status(404).json({ error: 'Etiket bulunamadı' });
  const tagId = tagRes.rows[0].id;
  for (let i = 0; i < ids.length; i++) {
    await db.execute({ sql: 'UPDATE image_tags SET order_index = ? WHERE tag_id = ? AND image_id = ?', args: [i, tagId, ids[i]] });
  }
  res.json({ ok: true });
});

app.patch('/api/tags/reorder', requireAuth, async (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) return res.status(400).json({ error: 'Geçersiz veri' });
  for (let i = 0; i < order.length; i++) {
    await db.execute({ sql: 'UPDATE tags SET order_index = ? WHERE name = ?', args: [i, order[i]] });
  }
  res.json({ ok: true });
});

app.patch('/api/tags/:name/rename', requireAuth, async (req, res) => {
  const { newName } = req.body;
  if (!newName || !newName.trim()) return res.status(400).json({ error: 'Yeni isim gerekli' });
  try {
    await db.execute({ sql: 'UPDATE tags SET name = ? WHERE name = ?', args: [newName.trim(), req.params.name] });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Bu isimde bir etiket zaten var' });
  }
});

app.delete('/api/tags/:name', requireAuth, async (req, res) => {
  const tagRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [req.params.name] });
  if (tagRes.rows.length > 0) {
    const tagId = tagRes.rows[0].id;
    await db.execute({ sql: 'DELETE FROM image_tags WHERE tag_id = ?', args: [tagId] });
    await db.execute({ sql: 'DELETE FROM tags WHERE id = ?', args: [tagId] });
  }
  res.json({ ok: true });
});

app.delete('/api/images/:id', requireAuth, async (req, res) => {
  const imgRes = await db.execute({ sql: 'SELECT * FROM images WHERE id = ?', args: [req.params.id] });
  if (imgRes.rows.length > 0) {
    const row = imgRes.rows[0];
    try { await cloudinary.uploader.destroy(row.public_id); } catch (e) { console.error(e); }
    await db.execute({ sql: 'DELETE FROM image_tags WHERE image_id = ?', args: [req.params.id] });
    await db.execute({ sql: 'DELETE FROM images WHERE id = ?', args: [req.params.id] });
  }
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Sunucu hatası' });
});

initDb().catch(e => console.error('DB başlatılamadı:', e));

module.exports = app;
