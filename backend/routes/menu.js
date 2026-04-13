const express = require('express');
const router = express.Router();
const { getDb, all, get, run } = require('../db/database');

module.exports = router;

router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const items = all(db, 'SELECT * FROM menu_items ORDER BY category, name');
    res.json(items);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/categories', async (req, res) => {
  try {
    const db = await getDb();
    const cats = all(db, 'SELECT * FROM categories ORDER BY sortOrder');
    res.json(cats);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  const { name, category, price, description, imageUrl, isAvailable } = req.body;
  if (!name || !category || !price) return res.status(400).json({ error: 'name, category, price required' });
  try {
    const db = await getDb();
    run(db, 'INSERT INTO menu_items (name, category, price, description, imageUrl, isAvailable) VALUES (?, ?, ?, ?, ?, ?)',
      [name, category, parseFloat(price), description || '', imageUrl || '', isAvailable !== false ? 1 : 0]);
    res.status(201).json({ message: 'Item added' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', async (req, res) => {
  const { name, category, price, description, imageUrl, isAvailable } = req.body;
  try {
    const db = await getDb();
    run(db, 'UPDATE menu_items SET name=?, category=?, price=?, description=?, imageUrl=?, isAvailable=? WHERE id=?',
      [name, category, parseFloat(price), description, imageUrl, isAvailable ? 1 : 0, req.params.id]);
    res.json({ message: 'Item updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const db = await getDb();
    run(db, 'DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    res.json({ message: 'Item deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});