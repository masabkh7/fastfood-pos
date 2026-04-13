const http = require('http');

const BASE = 'http://127.0.0.1:3001';

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE}${path}`, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, data }); }
      });
    }).on('error', reject);
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function put(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`${BASE}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function run() {
  console.log('=== FastFood POS QA ===\n');

  // 1. Pages
  for (const page of ['/', '/pos', '/staff', '/admin']) {
    const r = await get(page);
    console.log(`[${r.status}] ${page} → ${r.status === 200 ? '✅' : '❌'}`);
  }

  // 2. Menu
  const menu = await get('/api/menu');
  console.log(`[${menu.status}] /api/menu → ${menu.status === 200 ? '✅' : '❌'} (${Array.isArray(menu.data) ? menu.data.length : 0} items)`);

  // 3. Place order
  const newOrder = await post('/api/orders', {
    customerName: 'QA Test',
    type: 'pickup',
    items: [{ name: 'Classic Beef Burger', price: 5.99, quantity: 2 }],
    subtotal: 11.98, tax: 1.20, discount: 0, total: 13.18,
    paymentMethod: 'cash', splitCount: 1,
  });
  console.log(`[${newOrder.status}] POST /api/orders → ${newOrder.status === 201 ? '✅' : '❌'} | ID: ${newOrder.data.id}`);

  // 4. Update status
  const updated = await put(`/api/orders/${newOrder.data.id}/status`, { status: 'preparing' });
  console.log(`[${updated.status}] PUT /api/orders/:id/status → ${updated.status === 200 ? '✅' : '❌'} | Status: ${updated.data.status}`);

  // 5. Check DB state
  const orders = await get('/api/orders');
  const justOrdered = Array.isArray(orders.data) ? orders.data.find(o => o.id === newOrder.data.id) : null;
  console.log(`[DB] Order ${newOrder.data.id} status in DB: ${justOrdered ? justOrdered.status : 'NOT FOUND'}`);

  // 6. Test cancel - fresh order
  const freshOrder = await post('/api/orders', {
    customerName: 'Cancel QA', type: 'pickup',
    items: [{ name: 'Pepperoni Pizza', price: 11.99, quantity: 1 }],
    subtotal: 11.99, tax: 1.20, discount: 0, total: 13.19,
    paymentMethod: 'cash', splitCount: 1,
  });
  const cancelResult = await post(`/api/orders/${freshOrder.data.id}/cancel`, { cancelledBy: 'QA Tester' });
  console.log(`[${cancelResult.status}] POST /api/orders/:id/cancel (fresh) → canCancel: ${cancelResult.data.canCancel} | status: ${cancelResult.data.status} | ✅ ${cancelResult.data.success ? 'CANCELLED' : 'FAILED'}`);

  // 7. Try cancel same order again
  const cancelAgain = await post(`/api/orders/${freshOrder.data.id}/cancel`, { cancelledBy: 'QA Again' });
  console.log(`[${cancelAgain.status}] POST /api/orders/:id/cancel (again) → ${cancelAgain.status === 400 ? '✅ BLOCKED (400)' : '❌ unexpected'}`);
  console.log(`  Error: ${cancelAgain.data.error || cancelAgain.data.message}`);

  // 8. Cancel window expired - try to cancel old order
  const oldOrder = (Array.isArray(orders.data) ? orders.data : []).find(o => o.status === 'pending' || o.status === 'preparing');
  if (oldOrder) {
    const expiredCancel = await post(`/api/orders/${oldOrder.id}/cancel`, { cancelledBy: 'QA Expired' });
    console.log(`[${expiredCancel.status}] POST /api/orders/:id/cancel (expired) → ${expiredCancel.status === 400 ? '✅ BLOCKED (400)' : '❌'} | canCancel: ${expiredCancel.data.canCancel}`);
    console.log(`  Message: ${expiredCancel.data.message}`);
  }

  // 9. Reprint endpoint
  const reprintR = await post(`/api/orders/${freshOrder.data.id}/reprint`, {});
  console.log(`[${reprintR.status}] POST /api/orders/:id/reprint → ${reprintR.status === 200 ? '✅' : '❌'}`);

  console.log('\n=== QA Complete ===');
}

run().catch(console.error);
