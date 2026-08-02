require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { v2: cloudinary } = require('cloudinary');
const db = require('./db');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
}));
app.use(express.json({ limit: '2mb' }));

const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use('/api', generalLimiter);

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB sınır
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Sadece jpg, png, webp veya gif yükleyebilirsin.'));
    }
    cb(null, true);
  }
});

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'vasquenos-portfolyo' },
      (err, result) => err ? reject(err) : resolve(result)
    );
    stream.end(buffer);
  });
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Token yok' });
  const token = authHeader.split(' ')[1];
  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Geçersiz token' });
  }
}

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const { password } = req.body;
  if (!password || typeof password !== 'string') {
    return res.status(400).json({ error: 'Şifre gerekli' });
  }
  const valid = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH || '');
  if (!valid) {
    return res.status(401).json({ error: 'Şifre hatalı' });
  }
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token });
});

app.get('/api/images', (req, res) => {
  const rows = db.prepare('SELECT * FROM images ORDER BY order_index ASC, created_at DESC').all();
  const parsed = rows.map(r => ({ ...r, tags: JSON.parse(r.tags) }));
  const { tag } = req.query;
  const filtered = tag ? parsed.filter(img => img.tags.includes(tag)) : parsed;
  res.json(filtered);
});

app.get('/api/tags', (req, res) => {
  const rows = db.prepare('SELECT tags FROM images').all();
  const set = new Set();
  rows.forEach(r => JSON.parse(r.tags).forEach(t => set.add(t)));
  res.json([...set]);
});

app.post('/api/images', requireAuth, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'Görsel gerekli' });

    const { title, tags } = req.body;
    let tagsArr;
    try {
      tagsArr = JSON.parse(tags || '[]');
    } catch {
      return res.status(400).json({ error: 'Geçersiz etiket verisi' });
    }

    try {
      const result = await uploadToCloudinary(req.file.buffer);
      const safeTitle = (title || '').toString().slice(0, 120);
      const maxOrder = db.prepare('SELECT MAX(order_index) as m FROM images').get();
      const nextOrder = (maxOrder.m || 0) + 1;
      const stmt = db.prepare('INSERT INTO images (image_url, public_id, title, tags, order_index) VALUES (?, ?, ?, ?, ?)');
      const info = stmt.run(result.secure_url, result.public_id, safeTitle, JSON.stringify(tagsArr), nextOrder);
      res.json({ id: info.lastInsertRowid, image_url: result.secure_url });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Görsel yüklenemedi' });
    }
  });
});

// Görsel sıralamasını güncelle
app.patch('/api/images/reorder', requireAuth, (req, res) => {
  const { ids } = req.body; // sıralanmış id dizisi
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Geçersiz veri' });
  const stmt = db.prepare('UPDATE images SET order_index = ? WHERE id = ?');
  const transaction = db.transaction((idList) => {
    idList.forEach((id, index) => stmt.run(index, id));
  });
  transaction(ids);
  res.json({ ok: true });
});

// Tek bir görselin etiketlerini güncelle
app.patch('/api/images/:id/tags', requireAuth, (req, res) => {
  const { tags } = req.body;
  if (!Array.isArray(tags)) return res.status(400).json({ error: 'Geçersiz etiket verisi' });
  db.prepare('UPDATE images SET tags = ? WHERE id = ?').run(JSON.stringify(tags), req.params.id);
  res.json({ ok: true });
});

// Bir etiketi sistemden tamamen sil (tüm görsellerden çıkar)
app.delete('/api/tags/:tagName', requireAuth, (req, res) => {
  const tagName = req.params.tagName;
  const rows = db.prepare('SELECT id, tags FROM images').all();
  const stmt = db.prepare('UPDATE images SET tags = ? WHERE id = ?');
  rows.forEach(row => {
    const tags = JSON.parse(row.tags);
    if (tags.includes(tagName)) {
      const updated = tags.filter(t => t !== tagName);
      stmt.run(JSON.stringify(updated), row.id);
    }
  });
  res.json({ ok: true });
});

app.delete('/api/images/:id', requireAuth, async (req, res) => {
  const row = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
  if (row) {
    try { await cloudinary.uploader.destroy(row.public_id); } catch (e) { console.error(e); }
    db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);
  }
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Sunucu hatası' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Sunucu ${PORT} portunda çalışıyor`));