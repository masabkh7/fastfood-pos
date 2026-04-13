const { getDb, get, all } = require('./db/database');

(async () => {
  const db = await getDb();

  // Test CURRENT_TIMESTAMP
  const r1 = all(db, "SELECT CURRENT_TIMESTAMP as ts, datetime('now') as now, datetime('now','localtime') as local, strftime('%Y-%m-%d %H:%M:%S','now','localtime') as strftime_local");
  console.log('CURRENT_TIMESTAMP:', r1[0].CURRENT_TIMESTAMP);
  console.log("datetime('now'):", r1[0].now);
  console.log("datetime('now','localtime'):", r1[0].local);
  console.log("strftime localtime:", r1[0].strftime_local);

  // Insert a test order and immediately read it back
  const testId = 'QA-TEST-' + Date.now();
  db.run("INSERT INTO orders (id, customerName, type, status, items, subtotal, tax, discount, total, paymentMethod, splitCount, notes, tableNumber, cashierName) VALUES (?, 'Debug', 'pickup', 'pending', '[{\"name\":\"test\"}]', 1, 0.1, 0, 1.1, 'cash', 1, '', '', '')", [testId]);

  const saved = get(db, "SELECT id, createdAt, strftime('%Y-%m-%d %H:%M:%S', createdAt) as createdAt_strftime FROM orders WHERE id = ?", [testId]);
  console.log('\nInserted order:');
  console.log('  id:', saved.id);
  console.log('  createdAt raw:', JSON.stringify(saved.createdAt));
  console.log('  createdAt_strftime:', saved.createdAt_strftime);
  console.log('  typeof createdAt:', typeof saved.createdAt);

  const d = new Date(saved.createdAt);
  console.log('  new Date(createdAt):', d);
  console.log('  Date.now():', new Date(Date.now()));
  console.log('  age (ms):', Date.now() - d);
  console.log('  age (mins):', (Date.now() - d) / 60000);
  console.log('  within 2min:', Date.now() - d < 120000 ? 'YES' : 'NO');

  // Clean up
  db.run("DELETE FROM orders WHERE id = ?", [testId]);
  console.log('\nCleanup done');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
