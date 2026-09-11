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

async function getOrCreateTag(name, parent = null) {
  const existing = await db.execute({ sql: 'SELECT * FROM tags WHERE name = ?', args: [name] });
  if (existing.rows.length > 0) return existing.rows[0];
  let parentId = null;
  if (parent) {
    const parentRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [parent] });
    if (parentRes.rows.length > 0) parentId = parentRes.rows[0].id;
  }
  const maxRes = parentId
    ? await db.execute({ sql: 'SELECT MAX(order_index) as m FROM tags WHERE parent_id = ?', args: [parentId] })
    : await db.execute('SELECT MAX(order_index) as m FROM tags WHERE parent_id IS NULL');
  const nextOrder = (maxRes.rows[0].m || 0) + 1;
  const insertRes = await db.execute({
    sql: 'INSERT INTO tags (name, order_index, parent_id) VALUES (?, ?, ?)',
    args: [name, nextOrder, parentId]
  });
  return { id: Number(insertRes.lastInsertRowid), name, order_index: nextOrder, parent_id: parentId };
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
    const tagRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [tag] });
    if (tagRes.rows.length === 0) return res.json([]);
    const tagId = tagRes.rows[0].id;
    const childRes = await db.execute({ sql: 'SELECT id FROM tags WHERE parent_id = ?', args: [tagId] });
    if (childRes.rows.length === 0) {
      result = await db.execute({
        sql: `
          SELECT images.*
          FROM images
          JOIN image_tags ON image_tags.image_id = images.id
          WHERE image_tags.tag_id = ?
          ORDER BY image_tags.order_index ASC
        `,
        args: [tagId]
      });
    } else {
      const ids = [tagId, ...childRes.rows.map(r => r.id)];
      const placeholders = ids.map(() => '?').join(',');
      result = await db.execute({
        sql: `
          SELECT DISTINCT images.*
          FROM images
          JOIN image_tags ON image_tags.image_id = images.id
          WHERE image_tags.tag_id IN (${placeholders})
          ORDER BY images.order_index ASC
        `,
        args: ids
      });
    }
  } else {
    result = await db.execute('SELECT * FROM images ORDER BY order_index ASC');
  }
  const withTags = await attachTags(result.rows);
  res.json(withTags);
});

app.get('/api/tags', async (req, res) => {
  const result = await db.execute('SELECT * FROM tags');
  const mains = result.rows
    .filter(r => r.parent_id == null)
    .sort((a, b) => a.order_index - b.order_index)
    .map(r => ({ id: r.id, name: r.name, order_index: r.order_index, children: [] }));
  const childRows = result.rows
    .filter(r => r.parent_id != null)
    .sort((a, b) => a.order_index - b.order_index);
  mains.forEach(m => {
    m.children = childRows
      .filter(r => r.parent_id === m.id)
      .map(r => ({ id: r.id, name: r.name, order_index: r.order_index }));
  });
  res.json(mains);
});

app.post('/api/tags', requireAuth, async (req, res) => {
  const { name, parent } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Etiket adı gerekli' });
  if (parent) {
    const parentRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [parent] });
    if (parentRes.rows.length === 0) return res.status(404).json({ error: 'Ana etiket bulunamadı' });
  }
  try {
    const tag = await getOrCreateTag(name.trim(), parent || null);
    res.json({ id: tag.id, name: tag.name });
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: 'Etiket eklenemedi' });
  }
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
  const { order, parent } = req.body;
  if (!Array.isArray(order)) return res.status(400).json({ error: 'Geçersiz veri' });
  let parentId = null;
  if (parent) {
    const parentRes = await db.execute({ sql: 'SELECT id FROM tags WHERE name = ?', args: [parent] });
    if (parentRes.rows.length === 0) return res.status(404).json({ error: 'Ana etiket bulunamadı' });
    parentId = parentRes.rows[0].id;
  }
  for (let i = 0; i < order.length; i++) {
    if (parentId) {
      await db.execute({ sql: 'UPDATE tags SET order_index = ? WHERE name = ? AND parent_id = ?', args: [i, order[i], parentId] });
    } else {
      await db.execute({ sql: 'UPDATE tags SET order_index = ? WHERE name = ? AND parent_id IS NULL', args: [i, order[i]] });
    }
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
    const childRes = await db.execute({ sql: 'SELECT id FROM tags WHERE parent_id = ?', args: [tagId] });
    const ids = [tagId, ...childRes.rows.map(r => r.id)];
    const placeholders = ids.map(() => '?').join(',');
    await db.execute({ sql: `DELETE FROM image_tags WHERE tag_id IN (${placeholders})`, args: ids });
    await db.execute({ sql: `DELETE FROM tags WHERE id IN (${placeholders})`, args: ids });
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

// ─── Profile ────────────────────────────────────────────────────────
app.get('/api/profile', async (req, res) => {
  const result = await db.execute('SELECT * FROM profile WHERE id = 1');
  if (result.rows.length === 0) return res.json({ name: '', title: '', bio: '', about: '', socials: {} });
  const row = result.rows[0];
  res.json({ ...row, socials: JSON.parse(row.socials || '{}') });
});

app.patch('/api/profile', requireAuth, async (req, res) => {
  const { name, title, bio, about, socials } = req.body;
  const socialsJson = JSON.stringify(socials || {});
  const existing = await db.execute('SELECT id FROM profile WHERE id = 1');
  if (existing.rows.length === 0) {
    await db.execute({
      sql: 'INSERT INTO profile (id, name, title, bio, about, socials) VALUES (1, ?, ?, ?, ?, ?)',
      args: [(name || '').slice(0, 100), (title || '').slice(0, 200), (bio || '').slice(0, 500), (about || '').slice(0, 5000), socialsJson]
    });
  } else {
    await db.execute({
      sql: 'UPDATE profile SET name = ?, title = ?, bio = ?, about = ?, socials = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1',
      args: [(name || '').slice(0, 100), (title || '').slice(0, 200), (bio || '').slice(0, 500), (about || '').slice(0, 5000), socialsJson]
    });
  }
  res.json({ ok: true });
});

// ─── Experience ─────────────────────────────────────────────────────
app.get('/api/experience', async (req, res) => {
  const result = await db.execute('SELECT * FROM experience ORDER BY order_index ASC');
  res.json(result.rows);
});

app.post('/api/experience', requireAuth, async (req, res) => {
  const { company, role, start_date, end_date, description } = req.body;
  if (!company && !role) return res.status(400).json({ error: 'Şirket veya pozisyon gerekli' });
  const maxRes = await db.execute('SELECT MAX(order_index) as m FROM experience');
  const nextOrder = (maxRes.rows[0].m || 0) + 1;
  const insertRes = await db.execute({
    sql: 'INSERT INTO experience (company, role, start_date, end_date, description, order_index) VALUES (?, ?, ?, ?, ?, ?)',
    args: [(company || '').slice(0, 200), (role || '').slice(0, 200), (start_date || '').slice(0, 20), (end_date || '').slice(0, 20), (description || '').slice(0, 2000), nextOrder]
  });
  res.json({ id: Number(insertRes.lastInsertRowid) });
});

app.patch('/api/experience/:id', requireAuth, async (req, res) => {
  const { company, role, start_date, end_date, description, order_index } = req.body;
  const fields = [];
  const args = [];
  if (company !== undefined) { fields.push('company = ?'); args.push(company.slice(0, 200)); }
  if (role !== undefined) { fields.push('role = ?'); args.push(role.slice(0, 200)); }
  if (start_date !== undefined) { fields.push('start_date = ?'); args.push(start_date.slice(0, 20)); }
  if (end_date !== undefined) { fields.push('end_date = ?'); args.push(end_date.slice(0, 20)); }
  if (description !== undefined) { fields.push('description = ?'); args.push(description.slice(0, 2000)); }
  if (order_index !== undefined) { fields.push('order_index = ?'); args.push(order_index); }
  if (fields.length === 0) return res.json({ ok: true });
  args.push(req.params.id);
  await db.execute({ sql: `UPDATE experience SET ${fields.join(', ')} WHERE id = ?`, args });
  res.json({ ok: true });
});

app.delete('/api/experience/:id', requireAuth, async (req, res) => {
  await db.execute({ sql: 'DELETE FROM experience WHERE id = ?', args: [req.params.id] });
  res.json({ ok: true });
});

app.patch('/api/experience/reorder', requireAuth, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  for (let i = 0; i < ids.length; i++) {
    await db.execute({ sql: 'UPDATE experience SET order_index = ? WHERE id = ?', args: [i, ids[i]] });
  }
  res.json({ ok: true });
});

// ─── Projects ───────────────────────────────────────────────────────
app.get('/api/projects', async (req, res) => {
  const result = await db.execute('SELECT * FROM projects ORDER BY order_index ASC');
  res.json(result.rows.map(r => ({ ...r, tags: JSON.parse(r.tags || '[]') })));
});

app.post('/api/projects', requireAuth, async (req, res) => {
  const { title, description, link, image_url, tags } = req.body;
  if (!title) return res.status(400).json({ error: 'Başlık gerekli' });
  const maxRes = await db.execute('SELECT MAX(order_index) as m FROM projects');
  const nextOrder = (maxRes.rows[0].m || 0) + 1;
  const insertRes = await db.execute({
    sql: 'INSERT INTO projects (title, description, link, image_url, tags, order_index) VALUES (?, ?, ?, ?, ?, ?)',
    args: [(title || '').slice(0, 200), (description || '').slice(0, 2000), (link || '').slice(0, 500), (image_url || '').slice(0, 500), JSON.stringify(tags || []), nextOrder]
  });
  res.json({ id: Number(insertRes.lastInsertRowid) });
});

app.patch('/api/projects/:id', requireAuth, async (req, res) => {
  const { title, description, link, image_url, tags, order_index } = req.body;
  const fields = [];
  const args = [];
  if (title !== undefined) { fields.push('title = ?'); args.push(title.slice(0, 200)); }
  if (description !== undefined) { fields.push('description = ?'); args.push(description.slice(0, 2000)); }
  if (link !== undefined) { fields.push('link = ?'); args.push(link.slice(0, 500)); }
  if (image_url !== undefined) { fields.push('image_url = ?'); args.push(image_url.slice(0, 500)); }
  if (tags !== undefined) { fields.push('tags = ?'); args.push(JSON.stringify(tags)); }
  if (order_index !== undefined) { fields.push('order_index = ?'); args.push(order_index); }
  if (fields.length === 0) return res.json({ ok: true });
  args.push(req.params.id);
  await db.execute({ sql: `UPDATE projects SET ${fields.join(', ')} WHERE id = ?`, args });
  res.json({ ok: true });
});

app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  await db.execute({ sql: 'DELETE FROM projects WHERE id = ?', args: [req.params.id] });
  res.json({ ok: true });
});

app.patch('/api/projects/reorder', requireAuth, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  for (let i = 0; i < ids.length; i++) {
    await db.execute({ sql: 'UPDATE projects SET order_index = ? WHERE id = ?', args: [i, ids[i]] });
  }
  res.json({ ok: true });
});

// ─── Events ─────────────────────────────────────────────────────────
app.get('/api/events', async (req, res) => {
  const result = await db.execute('SELECT * FROM events ORDER BY order_index ASC');
  res.json(result.rows);
});

app.post('/api/events', requireAuth, async (req, res) => {
  const { title, date, location, description, link, image_url } = req.body;
  if (!title) return res.status(400).json({ error: 'Başlık gerekli' });
  const maxRes = await db.execute('SELECT MAX(order_index) as m FROM events');
  const nextOrder = (maxRes.rows[0].m || 0) + 1;
  const insertRes = await db.execute({
    sql: 'INSERT INTO events (title, date, location, description, link, image_url, order_index) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: [(title || '').slice(0, 200), (date || '').slice(0, 30), (location || '').slice(0, 200), (description || '').slice(0, 2000), (link || '').slice(0, 500), (image_url || '').slice(0, 500), nextOrder]
  });
  res.json({ id: Number(insertRes.lastInsertRowid) });
});

app.patch('/api/events/:id', requireAuth, async (req, res) => {
  const { title, date, location, description, link, image_url, order_index } = req.body;
  const fields = [];
  const args = [];
  if (title !== undefined) { fields.push('title = ?'); args.push(title.slice(0, 200)); }
  if (date !== undefined) { fields.push('date = ?'); args.push(date.slice(0, 30)); }
  if (location !== undefined) { fields.push('location = ?'); args.push(location.slice(0, 200)); }
  if (description !== undefined) { fields.push('description = ?'); args.push(description.slice(0, 2000)); }
  if (link !== undefined) { fields.push('link = ?'); args.push(link.slice(0, 500)); }
  if (image_url !== undefined) { fields.push('image_url = ?'); args.push(image_url.slice(0, 500)); }
  if (order_index !== undefined) { fields.push('order_index = ?'); args.push(order_index); }
  if (fields.length === 0) return res.json({ ok: true });
  args.push(req.params.id);
  await db.execute({ sql: `UPDATE events SET ${fields.join(', ')} WHERE id = ?`, args });
  res.json({ ok: true });
});

app.delete('/api/events/:id', requireAuth, async (req, res) => {
  await db.execute({ sql: 'DELETE FROM events WHERE id = ?', args: [req.params.id] });
  res.json({ ok: true });
});

app.patch('/api/events/reorder', requireAuth, async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  for (let i = 0; i < ids.length; i++) {
    await db.execute({ sql: 'UPDATE events SET order_index = ? WHERE id = ?', args: [i, ids[i]] });
  }
  res.json({ ok: true });
});

// ─── Featured Images ────────────────────────────────────────────────
app.get('/api/featured', async (req, res) => {
  const result = await db.execute(`
    SELECT featured_images.id as fid, featured_images.order_index, images.*
    FROM featured_images
    JOIN images ON images.id = featured_images.image_id
    ORDER BY featured_images.order_index ASC
  `);
  const withTags = await attachTags(result.rows.map(r => ({ ...r, id: r.id || r.fid })));
  res.json(withTags);
});

app.patch('/api/featured', requireAuth, async (req, res) => {
  const { image_ids } = req.body;
  if (!Array.isArray(image_ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  await db.execute('DELETE FROM featured_images');
  for (let i = 0; i < image_ids.length; i++) {
    await db.execute({
      sql: 'INSERT INTO featured_images (image_id, order_index) VALUES (?, ?)',
      args: [image_ids[i], i]
    });
  }
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Sunucu hatası' });
});

initDb().catch(e => console.error('DB başlatılamadı:', e));

module.exports = app;
