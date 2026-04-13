const { getDb, get, all, run } = require('./db/database');

(async () => {
  const db = await getDb();

  // Insert a test order
  const testId = 'QA-DBUG-' + Date.now();
  db.run(`INSERT INTO orders (id, customerName, type, status, items, subtotal, tax, discount, total, paymentMethod, splitCount, notes, tableNumber, cashierName)
    VALUES (?, 'Test', 'pickup', 'pending', '[{\"name\":\"test\"}]', 1, 0.1, 0, 1.1, 'cash', 1, '', '', '')`,
    [testId]);

  const saved = get(db, 'SELECT * FROM orders WHERE id=?', [testId]);
  console.log('saved object keys:', Object.keys(saved));
  console.log('saved.createdAt raw:', JSON.stringify(saved.createdAt));
  console.log('saved.createdAt === "":', saved.createdAt === '');
  console.log('typeof saved.createdAt:', typeof saved.createdAt);

  // Test with explicit insert
  const testId2 = 'QA-DBUG2-' + Date.now();
  db.run(`INSERT INTO orders (id, customerName, type, status, items, subtotal, tax, discount, total, paymentMethod, splitCount, notes, tableNumber, cashierName, createdAt)
    VALUES (?, 'Test2', 'pickup', 'pending', '[{\"name\":\"test2\"}]', 2, 0.2, 0, 2.2, 'cash', 1, '', '', '', datetime('now','localtime'))`,
    [testId2]);

  const saved2 = get(db, 'SELECT * FROM orders WHERE id=?', [testId2]);
  console.log('\nsaved2.createdAt raw:', JSON.stringify(saved2.createdAt));
  console.log('typeof saved2.createdAt:', typeof saved2.createdAt);

  const d1 = new Date(saved.createdAt);
  const d2 = new Date(saved2.createdAt);
  const now = new Date();
  console.log('\nDate1 (default):', d1, 'age:', now - d1, 'ms');
  console.log('Date2 (explicit):', d2, 'age:', now - d2, 'ms');
  console.log('Now:', now);
  console.log('within 2min (default):', (now - d1) < 120000);
  console.log('within 2min (explicit):', (now - d2) < 120000);

  // Clean up
  db.run("DELETE FROM orders WHERE id IN (?,?)", [testId, testId2]);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
