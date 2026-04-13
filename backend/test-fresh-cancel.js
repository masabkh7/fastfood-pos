const http = require('http');

const BASE = 'http://127.0.0.1:3001';

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`${BASE}${path}`, {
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

function msToAge(str) {
  // Parse the createdAt string
  const createdAt = new Date(str);
  const now = new Date();
  const diff = now - createdAt;
  return { ms: diff, mins: Math.floor(diff / 60000), secs: Math.floor((diff % 60000) / 1000) };
}

(async () => {
  // Create a fresh order
  const r = await post('/api/orders', {
    customerName: 'FreshCancelTest', type: 'pickup',
    items: [{ name: 'Burger', price: 5.99, quantity: 1 }],
    subtotal: 5.99, tax: 0.60, discount: 0, total: 6.59,
    paymentMethod: 'cash', splitCount: 1,
  });

  const order = r.data;
  console.log('=== Fresh Cancel Test ===');
  console.log('Order ID:', order.id);
  console.log('createdAt string:', order.createdAt || order.createdAt === '' ? '(empty)' : '(missing)');
  console.log('createdAt type:', typeof order.createdAt);

  if (order.createdAt) {
    const age = msToAge(order.createdAt);
    console.log('Age (ms):', age.ms);
    console.log('Age (mins:secs):', `${age.mins}:${age.secs.toString().padStart(2, '0')}`);
    console.log('Cancel window: 120000ms');
    console.log('Within window:', age.ms < 120000 ? 'YES ✅' : 'NO ❌');
  }

  // Now try cancel immediately
  const cancel = await post(`/api/orders/${order.id}/cancel`, { cancelledBy: 'QA' });
  console.log('\nCancel result:', cancel.status, cancel.data);
})().catch(console.error);
