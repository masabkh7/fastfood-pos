const http = require('http');

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:3001${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
    }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    req.on('error', reject); req.write(data); req.end();
  });
}

// Add debug logging by monkey-patching the require
const origRequire = require;
const db = require('./db/database');

function getOrder(id) {
  return new Promise((resolve, reject) => {
    // Use the db module directly
    const { get } = require('./db/database');
    // Can't call async getDb here easily, let's use raw sqlite
  });
}

(async () => {
  // Create order
  const r = await post('/api/orders', {
    customerName: 'DebugTest', type: 'pickup',
    items: [{ name: 'Burger', price: 5.99, quantity: 1 }],
    subtotal: 5.99, tax: 0.60, discount: 0, total: 6.59,
    paymentMethod: 'cash', splitCount: 1,
  });

  console.log('=== Response from POST ===');
  console.log('createdAt in response:', JSON.stringify(r.data.createdAt));
  console.log('all keys in response:', Object.keys(r.data));

  // Now directly query the DB using sql.js
  const { getDb, get } = require('./db/database');
  const database = await getDb();
  const dbOrder = get(database, 'SELECT id, createdAt FROM orders WHERE id = ?', [r.data.id]);
  console.log('\n=== Direct DB Query ===');
  console.log('createdAt from DB:', JSON.stringify(dbOrder));
  console.log('typeof createdAt:', typeof dbOrder?.createdAt);

  if (dbOrder?.createdAt) {
    const d = new Date(dbOrder.createdAt);
    const now = new Date();
    console.log('Date object:', d);
    console.log('now:', now);
    console.log('age (ms):', now - d);
    console.log('age (mins):', (now - d) / 60000);
  }
})().catch(console.error);
