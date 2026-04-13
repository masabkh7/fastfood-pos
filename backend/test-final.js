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

function put(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:3001${path}`, {
      method: 'PUT',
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

(async () => {
  console.log('=== Fresh Order + Cancel QA ===\n');

  // 1. Create order
  const create = await post('/api/orders', {
    customerName: 'CancelWindowTest', type: 'pickup',
    items: [{ name: 'Burger', price: 5.99, quantity: 1 }],
    subtotal: 5.99, tax: 0.60, discount: 0, total: 6.59,
    paymentMethod: 'cash', splitCount: 1,
  });
  console.log('[CREATE]', create.status, '| ID:', create.data.id);
  console.log('  createdAt in response:', JSON.stringify(create.data.createdAt));

  // 2. Immediately cancel
  const cancel = await post(`/api/orders/${create.data.id}/cancel`, { cancelledBy: 'QA' });
  console.log(`\n[CANCEL] ${cancel.status} | canCancel: ${cancel.data.canCancel} | status: ${cancel.data.status}`);
  console.log('  Result:', cancel.data.success ? '✅ SUCCESS' : '❌ FAILED');

  if (!cancel.data.success) {
    console.log('  Error:', cancel.data.error || cancel.data.message);
  }

  // 3. Try cancel again (should fail)
  const cancel2 = await post(`/api/orders/${create.data.id}/cancel`, { cancelledBy: 'QA Again' });
  console.log(`\n[CANCEL AGAIN] ${cancel2.status} | Expected 400 | ${cancel2.status === 400 ? '✅ BLOCKED' : '❌ UNEXPECTED'}`);

  // 4. Update status test
  const create2 = await post('/api/orders', {
    customerName: 'StatusTest', type: 'dine_in',
    items: [{ name: 'Pizza', price: 11.99, quantity: 2 }],
    subtotal: 23.98, tax: 2.40, discount: 0, total: 26.38,
    paymentMethod: 'card', splitCount: 1,
  });
  const update = await put(`/api/orders/${create2.data.id}/status`, { status: 'preparing' });
  console.log(`\n[STATUS UPDATE] ${update.status} | order status: ${update.data.status} | ${update.data.status === 'preparing' ? '✅' : '❌'}`);

  // 5. Cancel after time window (simulate by trying a very old order)
  // Since we can't easily manipulate time, we test that the block works for non-pending
  const cancel3 = await post(`/api/orders/${create2.data.id}/cancel`, { cancelledBy: 'QA' });
  console.log(`\n[CANCEL COMPLETED ORDER] ${cancel3.status} | ${cancel3.status === 400 ? '✅ BLOCKED (400)' : '❌'}`);

  console.log('\n=== All Tests Complete ===');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
