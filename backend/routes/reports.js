const express = require('express');
const router = express.Router();
const { getDb, all, get } = require('../db/database');

router.get('/daily', async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  try {
    const db = await getDb();
    const sales = get(db, 'SELECT * FROM daily_sales WHERE date=?', [date]);
    res.json(sales || { date, totalOrders: 0, totalSales: 0, totalTax: 0, totalDiscount: 0 });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/popular', async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  try {
    const db = await getDb();
    const orders = all(db, `SELECT items FROM orders WHERE DATE(createdAt) >= ? AND status NOT IN ('cancelled','refunded')`, [since]);
    const counts = {};
    orders.forEach(o => {
      try {
        const items = JSON.parse(o.items);
        items.forEach(item => { counts[item.name] = (counts[item.name] || 0) + (item.quantity || 1); });
      } catch {}
    });
    const sorted = Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10);
    res.json(sorted);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/peak-hours', async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  try {
    const db = await getDb();
    const orders = all(db, `SELECT createdAt FROM orders WHERE DATE(createdAt) = ? AND status NOT IN ('cancelled')`, [date]);
    const hourCounts = Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 }));
    orders.forEach(o => { const h = new Date(o.createdAt).getHours(); hourCounts[h].count++; });
    res.json(hourCounts);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/summary', async (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  try {
    const db = await getDb();
    const rows = get(db, `SELECT SUM(totalOrders) as totalOrders, SUM(totalSales) as totalSales, SUM(totalTax) as totalTax, SUM(totalDiscount) as totalDiscount FROM daily_sales WHERE date >= ?`, [since]);
    res.json(rows || { totalOrders: 0, totalSales: 0, totalTax: 0, totalDiscount: 0 });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;