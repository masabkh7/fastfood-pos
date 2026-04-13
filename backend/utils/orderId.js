const db = require('../db/database');

function generateOrderId() {
  const row = db.prepare('SELECT currentValue FROM order_sequence WHERE id = 1').get();
  const next = (row.currentValue || 0) + 1;
  db.prepare('UPDATE order_sequence SET currentValue = ? WHERE id = 1').run(next);
  return `ORD-${next.toString().padStart(4, '0')}`;
}

module.exports = { generateOrderId };
