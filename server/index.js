require('dotenv').config();
const app = require('./app');
const { initDb } = require('./db');

const PORT = process.env.PORT || 4000;
initDb().then(() => {
  app.listen(PORT, () => console.log(`Sunucu ${PORT} portunda çalışıyor (Turso bağlı)`));
}).catch(e => {
  console.error('DB başlatılamadı:', e);
  process.exit(1);
});
