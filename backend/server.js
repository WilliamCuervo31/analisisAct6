const express = require('express');
const { DatabaseSync } = require('node:sqlite'); // SQLite incluido en Node (22.13+), sin compilar
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'agrimarket.db'));
db.exec(`CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price_per_kg INTEGER NOT NULL,
  quantity_kg REAL NOT NULL,
  image TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`);
try { db.exec('ALTER TABLE products ADD COLUMN image TEXT'); } catch (_) { /* ya existe */ }

const app = express();
// CORS para poder probar la app en el navegador (Expo web)
app.use((req, res, next) => {
  res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '5mb' })); // la foto llega en base64

function validate(b) {
  const errors = {};
  const name = String(b.name || '').trim();
  const price = Number(b.price_per_kg);
  const qty = Number(b.quantity_kg);
  if (name.length < 2) errors.name = 'Escribe el nombre del producto. Ejemplo: Papa criolla.';
  if (!Number.isInteger(price) || price <= 0) errors.price_per_kg = 'Escribe el precio de un kilo, solo números. Ejemplo: 2000.';
  if (!(qty > 0)) errors.quantity_kg = 'Escribe cuántos kilos tienes, solo números. Ejemplo: 40.';
  const image = typeof b.image === 'string' && b.image.startsWith('data:image/') ? b.image : null;
  return { errors, data: { name, price, qty, image } };
}

app.get('/api/products', (req, res) => {
  const products = db.prepare('SELECT id, name, price_per_kg, quantity_kg, created_at, image IS NOT NULL AS has_image FROM products ORDER BY id DESC').all();
  res.json({ products, stock_total: Math.round(products.reduce((s, p) => s + p.price_per_kg * p.quantity_kg, 0)) });
});

app.get('/api/products/:id/image', (req, res) => {
  const row = db.prepare('SELECT image FROM products WHERE id = ?').get(Number(req.params.id));
  res.json({ image: row ? row.image : null });
});

// Sirve la foto como imagen real para usarla en <Image source={{ uri }} />
app.get('/api/products/:id/photo', (req, res) => {
  const row = db.prepare('SELECT image FROM products WHERE id = ?').get(Number(req.params.id));
  const m = row && row.image && row.image.match(/^data:(image\/[\w.+-]+);base64,([\s\S]+)$/);
  if (!m) return res.status(404).end();
  res.set({ 'Content-Type': m[1], 'Cache-Control': 'max-age=3600' });
  res.send(Buffer.from(m[2], 'base64'));
});

app.post('/api/products', (req, res) => {
  const { errors, data } = validate(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  const info = db.prepare('INSERT INTO products (name, price_per_kg, quantity_kg, image) VALUES (?, ?, ?, ?)')
    .run(data.name, data.price, data.qty, data.image);
  res.status(201).json(db.prepare('SELECT id, name, price_per_kg, quantity_kg FROM products WHERE id = ?').get(info.lastInsertRowid));
});

app.delete('/api/products/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.status(204).end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`AgriMarket API en http://localhost:${PORT}`));
