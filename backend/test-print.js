const ps = require('./services/printerService');
console.log('=== ESC/POS Build Test ===');
const order = {
  id: 'ORD-20260407-TEST',
  tableNumber: '05',
  items: [
    { name: 'Classic Beef Burger', quantity: 2, price: 5.99 },
    { name: 'Loaded Cheese Fries', quantity: 1, price: 4.49 },
    { name: 'Coca Cola', quantity: 3, price: 1.99, note: 'No ice' }
  ],
  subtotal: 22.44, tax: 2.24, discount: 0, total: 24.68,
  paymentMethod: 'cash', type: 'dine_in', cashierName: 'John'
};
const kot = ps.buildKitchenTicket(order);
const receipt = ps.buildCustomerReceipt(order);
console.log('KOT buffer:', kot.length, 'bytes');
console.log('Receipt buffer:', receipt.length, 'bytes');
console.log('Last 6 bytes (KOT):', kot.slice(-6).toString('hex'));
console.log('Last 6 bytes (Receipt):', receipt.slice(-6).toString('hex'));
console.log('Config:', ps.config);
console.log('\n=== Print Test ===');
ps.printKitchenOrder(order).then(r => console.log('Kitchen:', r)).catch(e => console.error('Kitchen err:', e.message));
ps.printCustomerReceipt(order).then(r => console.log('Receipt:', r)).catch(e => console.error('Receipt err:', e.message));
setTimeout(() => console.log('\nDone (check above for errors)'), 3000);
