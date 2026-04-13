/**
 * ordersController.js — Order processing + print dispatch
 */
const { getDb, all, get, run } = require('../db/database');
const { printBoth, printCancellation } = require('../services/printerService');

// ─── ID Generation ────────────────────────────────────────────────────────────
async function generateOrderId(db) {
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = all(db, "SELECT id FROM orders WHERE id LIKE ?", [`ORD-${today.replace(/-/g, '')}-%`]);
  const maxNum = todayOrders.reduce((max, row) => {
    const num = parseInt(row.id.split('-')[2]);
    return num > max ? num : max;
  }, 0);
  return `ORD-${today.replace(/-/g, '')}-${String(maxNum + 1).padStart(4, '0')}`;
}

// ─── Get All Orders ──────────────────────────────────────────────────────────
async function getOrders(req, res) {
  try {
    const db = await getDb();
    const { status, date } = req.query;
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];
    if (status) { query += ' AND status = ?'; params.push(status); }
    if (date) { query += " AND DATE(createdAt) = ?"; params.push(date); }
    query += ' ORDER BY createdAt DESC';
    const orders = all(db, query, params);
    res.json(orders.map(o => ({ ...o, items: JSON.parse(o.items || '[]') })));
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Create Order ─────────────────────────────────────────────────────────────
async function createOrder(req, res) {
  const { customerName, type, items, subtotal, tax, discount, total, paymentMethod, splitCount, notes, tableNumber, cashierName } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: 'No items in order' });

  try {
    const db = await getDb();
    const id = await generateOrderId(db);
    const itemsJson = JSON.stringify(items);

    // Save to DB first to get the actual createdAt timestamp
    run(db, `INSERT INTO orders (id, customerName, type, status, items, subtotal, tax, discount, total, paymentMethod, splitCount, notes, tableNumber, cashierName)
      VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, customerName || 'Guest', type || 'pickup', itemsJson, subtotal, tax, discount || 0, total, paymentMethod || 'cash', splitCount || 1, notes || '', tableNumber || '', cashierName || '']);

    // Read back to get the actual DB-generated timestamps
    const saved = get(db, 'SELECT * FROM orders WHERE id = ?', [id]);

    // Update daily sales
    const today = saved.createdAt.slice(0, 10);
    const existing = get(db, 'SELECT id FROM daily_sales WHERE date = ?', [today]);
    if (existing) {
      run(db, 'UPDATE daily_sales SET totalOrders=totalOrders+1, totalSales=totalSales+?, totalTax=totalTax+?, totalDiscount=totalDiscount+? WHERE date=?',
        [total, tax, discount || 0, today]);
    } else {
      run(db, 'INSERT INTO daily_sales (date, totalOrders, totalSales, totalTax, totalDiscount) VALUES (?,1,?,?,?)',
        [today, total, tax, discount || 0]);
    }

    const order = {
      id, customerName: customerName || 'Guest', type: type || 'pickup', status: 'pending',
      items, subtotal, tax, discount: discount || 0, total, paymentMethod: paymentMethod || 'cash',
      splitCount: splitCount || 1, notes: notes || '', tableNumber: tableNumber || '', cashierName: cashierName || '',
      createdAt: new Date(saved.createdAt).toISOString(),
    };

    // ── Print Both Tickets ──────────────────────────────────────────────────
    // Fire-and-forget: don't block the API response on print
    printBoth(order).then(results => {
      if (!results.kitchen.success) console.error('[Print] Kitchen failed:', results.kitchen.error);
      if (!results.customer.success) console.error('[Print] Customer receipt failed:', results.customer.error);
    }).catch(err => {
      console.error('[Print] Print service error:', err.message);
    });

    res.status(201).json(order);
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Update Status ────────────────────────────────────────────────────────────
async function updateStatus(req, res) {
  const { status } = req.body;
  const valid = ['pending', 'preparing', 'ready', 'completed', 'cancelled', 'refunded'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    const db = await getDb();
    run(db, 'UPDATE orders SET status=?, updatedAt=CURRENT_TIMESTAMP WHERE id=?', [status, req.params.id]);
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (order) order.items = JSON.parse(order.items || '[]');
    res.json(order || { id: req.params.id, status });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Update Order ─────────────────────────────────────────────────────────────
async function updateOrder(req, res) {
  const { status, customerName, type, notes } = req.body;
  try {
    const db = await getDb();
    run(db, 'UPDATE orders SET status=COALESCE(?,status), customerName=COALESCE(?,customerName), type=COALESCE(?,type), notes=COALESCE(?,notes), updatedAt=CURRENT_TIMESTAMP WHERE id=?',
      [status, customerName, type, notes, req.params.id]);
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (order) order.items = JSON.parse(order.items || '[]');
    res.json(order || { id: req.params.id });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Reprint Receipt ──────────────────────────────────────────────────────────
async function reprintReceipt(req, res) {
  try {
    const db = await getDb();
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    order.items = JSON.parse(order.items || '[]');

    const results = await printBoth(order);
    res.json({ success: true, results });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Reprint Kitchen Ticket ──────────────────────────────────────────────────
async function reprintKitchen(req, res) {
  try {
    const db = await getDb();
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    order.items = JSON.parse(order.items || '[]');

    const result = await printBoth({ ...order, receiptType: 'kitchen' });
    res.json({ success: true, result });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── Cancel Order ─────────────────────────────────────────────────────────────
const CANCEL_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

async function cancelOrder(req, res) {
  const { cancelledBy = 'Customer' } = req.body || {};
  try {
    const db = await getDb();
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    order.items = JSON.parse(order.items || '[]');

    // createdAt is stored as Unix milliseconds (INTEGER) — timezone-safe
    // Date.now() is also Unix ms — direct numeric comparison
    const ageMs = Date.now() - (order.createdAt || 0);

    if (ageMs > CANCEL_WINDOW_MS) {
      return res.status(400).json({
        error: 'Cancellation window has expired',
        canCancel: false,
        message: `Order can only be cancelled within 2 minutes of placement. It is now ${Math.floor(ageMs / 60000)} minutes old.`,
      });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({ error: 'Order is already cancelled' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({
        error: `Order cannot be cancelled — status is '${order.status}', not 'pending'`,
        canCancel: false,
        message: 'Only pending orders can be cancelled. Once preparing, the kitchen has already started.',
      });
    }

    // Update status
    run(db, 'UPDATE orders SET status=?, updatedAt=CURRENT_TIMESTAMP WHERE id=?', ['cancelled', req.params.id]);

    // Print cancellation tickets to BOTH kitchen AND cashier printers
    printCancellation(order, cancelledBy).catch(err => {
      console.error('[Print] Cancellation ticket failed:', err.message);
    });

    res.json({ success: true, orderId: order.id, status: 'cancelled', canCancel: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = {
  getOrders,
  createOrder,
  updateStatus,
  updateOrder,
  reprintReceipt,
  reprintKitchen,
  cancelOrder,
};