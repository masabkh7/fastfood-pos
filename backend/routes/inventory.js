const express = require('express');
const router = express.Router();
const { getDb, all, get, run } = require('../db/database');

module.exports = router;

// GET /api/inventory
router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const items = all(db, 'SELECT * FROM inventory ORDER BY category, name');
    res.json(items);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/inventory
router.post('/', async (req, res) => {
  const { name, category, unit, currentStock, lowStockThreshold, purchasePrice, supplier, notes } = req.body;
  if (!name || !category) return res.status(400).json({ error: 'name and category required' });
  try {
    const db = await getDb();
    run(db, `INSERT INTO inventory (name, category, unit, currentStock, lowStockThreshold, purchasePrice, supplier, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, category, unit || 'pcs', parseFloat(currentStock) || 0, parseFloat(lowStockThreshold) || 0, parseFloat(purchasePrice) || 0, supplier || '', notes || '']);
    res.status(201).json({ message: 'Item added' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/inventory/:id
router.put('/:id', async (req, res) => {
  const { name, category, unit, currentStock, lowStockThreshold, purchasePrice, supplier, notes } = req.body;
  try {
    const db = await getDb();
    run(db, `UPDATE inventory SET name=?, category=?, unit=?, currentStock=?, lowStockThreshold=?, purchasePrice=?, supplier=?, notes=?, updatedAt=CURRENT_TIMESTAMP WHERE id=?`,
      [name, category, unit || 'pcs', parseFloat(currentStock) || 0, parseFloat(lowStockThreshold) || 0, parseFloat(purchasePrice) || 0, supplier || '', notes || '', req.params.id]);
    res.json({ message: 'Item updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/inventory/:id
router.delete('/:id', async (req, res) => {
  try {
    const db = await getDb();
    run(db, 'DELETE FROM inventory WHERE id = ?', [req.params.id]);
    res.json({ message: 'Item deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});