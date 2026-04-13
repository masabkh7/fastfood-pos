/**
 * printerService.js — LAN Thermal Printer Service (ESC/POS)
 * 80mm thermal printer: 48 chars/line, standard font A
 * Fire-and-forget TCP printing with retry logic
 */

const net = require('net');
const fs = require('fs');
const path = require('path');
const { C, divider, center, priceLine, buildCancellationTicket } = require('./escpos');

const W = 48; // 80mm thermal — 48 chars per line

// ─── Config ──────────────────────────────────────────────────────────────────
const cfg = {
  KITCHEN_PRINTER_HOST: '192.168.0.101',
  KITCHEN_PRINTER_PORT: 9100,
  BILL_PRINTER_HOST:    '192.168.0.102',
  BILL_PRINTER_PORT:    9100,
  PRINT_TIMEOUT_MS:     8000,
  MAX_RETRIES:          2,
};

function loadConfig() {
  try {
    const envPath = path.join(__dirname, '../config/printers.env');
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, 'utf8').split('\n');
      lines.forEach(line => {
        const t = line.trim();
        if (t && !t.startsWith('#')) {
          const eq = t.indexOf('=');
          if (eq > -1) {
            const key = t.slice(0, eq).trim();
            const val = t.slice(eq + 1).trim();
            cfg[key] = isNaN(val) ? val : parseInt(val, 10);
          }
        }
      });
    }
  } catch {}
  cfg.KITCHEN_PRINTER_PORT = parseInt(cfg.KITCHEN_PRINTER_PORT, 10);
  cfg.BILL_PRINTER_PORT    = parseInt(cfg.BILL_PRINTER_PORT, 10);
  cfg.PRINT_TIMEOUT_MS    = parseInt(cfg.PRINT_TIMEOUT_MS, 10);
  cfg.MAX_RETRIES         = parseInt(cfg.MAX_RETRIES, 10);
}

loadConfig();

// ─── TCP Print Helper ────────────────────────────────────────────────────────
// Fire-and-forget: write data, wait for printer to process, then close cleanly.
// No CUT command sent — let the printer auto-feed and cut or tear manually.
function printToPrinter(host, port, data, retries = 0) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let settled = false;

    const done = (err, result) => {
      if (settled) return;
      settled = true;
      client.destroy();
      if (err) reject(err);
      else resolve(result);
    };

    client.setTimeout(cfg.PRINT_TIMEOUT_MS);
    client.connect(port, host, () => {
      // Write all data, then give printer time to fully process before disconnect
      client.write(data, () => {
        setTimeout(() => done(null, { success: true, host, port }), 1200);
      });
    });
    client.on('timeout', () => done(new Error(`Timeout — ${host}:${port}`)));
    client.on('error', (err) => {
      if (retries < cfg.MAX_RETRIES) {
        setTimeout(() => {
          printToPrinter(host, port, data, retries + 1)
            .then(done.bind(null, null))
            .catch(done);
        }, 600);
      } else {
        done(new Error(`Cannot reach ${host}:${port} — ${err.message}`));
      }
    });
  });
}

// ─── Kitchen Order Ticket ─────────────────────────────────────────────────────
// Compact: no prices, just order info + items list
// No CUT — printer auto-feeds, staff tears off
function buildKitchenTicket(order) {
  const items = order.items || [];
  const table = order.tableNumber || order.tableNo || order.table_no || 'N/A';
  const now   = new Date();
  const time  = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const date  = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  let b = Buffer.concat([C.INIT, C.LF]);

  // Header — bold, double height, centered
  b = Buffer.concat([
    b,
    C.ALIGN_CENTER, C.BOLD_ON, C.DOUBLE_HEIGHT,
    Buffer.from(center('KITCHEN ORDER', W)), C.LF,
    C.NORMAL, C.BOLD_OFF,
    Buffer.from(divider('=', W)), C.LF,
  ]);

  // Order info
  b = Buffer.concat([
    b,
    C.ALIGN_LEFT, C.BOLD_ON,
    Buffer.from(`Order No : ${order.id || 'N/A'}`), C.LF,
    Buffer.from(`Table No : ${table}`), C.LF,
    Buffer.from(`Date     : ${date}`), C.LF,
    Buffer.from(`Time     : ${time}`), C.LF,
    Buffer.from(divider('=', W)), C.LF,
    C.BOLD_OFF,
  ]);

  // Items header
  b = Buffer.concat([
    b,
    C.BOLD_ON,
    Buffer.from('ITEMS:'), C.LF,
    Buffer.from(divider('-', W)), C.LF,
    C.BOLD_OFF,
  ]);

  // Each item: QTY x NAME
  items.forEach(item => {
    const qty  = item.quantity || 1;
    const name = item.name || 'Unknown';
    b = Buffer.concat([
      b,
      C.BOLD_ON,
      Buffer.from(`${qty}x ${name}`), C.LF,
      C.BOLD_OFF,
    ]);
    if (item.note || item.notes) {
      b = Buffer.concat([
        b,
        C.FONT_B,
        Buffer.from(`   NOTE: ${item.note || item.notes}`), C.LF,
        C.FONT_A,
      ]);
    }
  });

  // Special notes
  if (order.notes || order.specialNotes) {
    b = Buffer.concat([
      b,
      Buffer.from(divider('-', W)), C.LF,
      C.BOLD_ON, Buffer.from('Special:'), C.LF, C.BOLD_OFF,
      Buffer.from(`${order.notes || order.specialNotes}`), C.LF,
    ]);
  }

  // Footer — NO CUT, let printer auto-feed
  b = Buffer.concat([
    b,
    Buffer.from(divider('=', W)), C.LF,
    C.ALIGN_CENTER, C.BOLD_ON,
    Buffer.from(center('** KITCHEN COPY **', W)), C.LF,
    C.BOLD_OFF, C.LF, C.LF,
  ]);

  return b;
}

// ─── Customer Receipt ─────────────────────────────────────────────────────────
// Full receipt with prices and totals
// No CUT — printer auto-feeds, customer tears off
function buildCustomerReceipt(order) {
  const items = order.items || [];
  const table = order.tableNumber || order.tableNo || order.table_no || 'N/A';
  const now   = new Date();
  const time  = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const date  = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  const subtotal = (order.subtotal || 0).toFixed(2);
  const tax      = (order.tax || 0).toFixed(2);
  const discount = (order.discount || 0).toFixed(2);
  const total    = (order.total || 0).toFixed(2);

  let b = Buffer.concat([C.INIT, C.LF]);

  // Header — bold, double height, centered
  b = Buffer.concat([
    b,
    C.ALIGN_CENTER, C.BOLD_ON, C.DOUBLE_HEIGHT,
    Buffer.from(center('FASTFOOD POS', W)), C.LF,
    C.NORMAL, C.BOLD_OFF,
    Buffer.from(divider('=', W)), C.LF,
  ]);

  // Order info
  b = Buffer.concat([
    b,
    C.ALIGN_LEFT,
    Buffer.from(`Order No : ${order.id || 'N/A'}`), C.LF,
    Buffer.from(`Table No : ${table}`), C.LF,
    Buffer.from(`Date     : ${date}`), C.LF,
    Buffer.from(`Time     : ${time}`), C.LF,
    Buffer.from(`Cashier  : ${order.cashierName || order.customerName || 'POS'}`), C.LF,
    Buffer.from(divider('=', W)), C.LF,
  ]);

  // Column headers
  b = Buffer.concat([
    b,
    C.BOLD_ON,
    Buffer.from(priceLine('ITEM', 'PRICE', 36, 12)), C.LF,
    Buffer.from(divider('-', W)), C.LF,
    C.BOLD_OFF,
  ]);

  // Line items
  items.forEach(item => {
    const qty  = item.quantity || 1;
    const name = item.name || 'Unknown';
    const lineTotal = (item.price * qty).toFixed(2);
    const display = qty > 1 ? `${name} x${qty}` : name;
    b = Buffer.concat([b, Buffer.from(priceLine(display, lineTotal, 36, 12)), C.LF]);
  });

  // Totals
  b = Buffer.concat([
    b,
    Buffer.from(divider('=', W)), C.LF,
    Buffer.from(priceLine('Subtotal:', subtotal)), C.LF,
  ]);

  if (parseFloat(discount) > 0) {
    b = Buffer.concat([b, Buffer.from(priceLine('Discount:', `-${discount}`)), C.LF]);
  }

  b = Buffer.concat([
    b,
    Buffer.from(priceLine('Tax (10%):', tax)), C.LF,
    C.BOLD_ON,
    Buffer.from(priceLine('TOTAL:', total)), C.LF,
    C.BOLD_OFF,
  ]);

  // Payment
  b = Buffer.concat([
    b,
    Buffer.from(divider('=', W)), C.LF,
    Buffer.from(`Payment  : ${(order.paymentMethod || 'CASH').toUpperCase()}`), C.LF,
    Buffer.from(`Type     : ${(order.type || 'PICKUP').toUpperCase()}`), C.LF,
    Buffer.from(divider('=', W)), C.LF,
  ]);

  // Footer — NO CUT, printer auto-feeds
  b = Buffer.concat([
    b,
    C.ALIGN_CENTER, C.BOLD_ON,
    Buffer.from(center('Thank You!', W)), C.LF,
    C.BOLD_OFF,
    Buffer.from(center('Please visit again', W)), C.LF,
    Buffer.from(center('================', W)), C.LF,
    Buffer.from(center('** CUSTOMER COPY **', W)), C.LF,
    C.LF, C.LF,
  ]);

  return b;
}

// ─── Public API ──────────────────────────────────────────────────────────────

async function printKitchenOrder(order) {
  try {
    const data = buildKitchenTicket(order);
    await printToPrinter(cfg.KITCHEN_PRINTER_HOST, cfg.KITCHEN_PRINTER_PORT, data);
    console.log(`[Printer] Kitchen OK — ${order.id} → ${cfg.KITCHEN_PRINTER_HOST}:${cfg.KITCHEN_PRINTER_PORT}`);
    return { success: true, printer: 'kitchen', orderId: order.id };
  } catch (err) {
    console.error(`[Printer] Kitchen FAILED — ${order.id}: ${err.message}`);
    return { success: false, printer: 'kitchen', orderId: order.id, error: err.message };
  }
}

async function printCustomerReceipt(order) {
  try {
    const data = buildCustomerReceipt(order);
    await printToPrinter(cfg.BILL_PRINTER_HOST, cfg.BILL_PRINTER_PORT, data);
    console.log(`[Printer] Receipt OK — ${order.id} → ${cfg.BILL_PRINTER_HOST}:${cfg.BILL_PRINTER_PORT}`);
    return { success: true, printer: 'bill', orderId: order.id };
  } catch (err) {
    console.error(`[Printer] Receipt FAILED — ${order.id}: ${err.message}`);
    return { success: false, printer: 'bill', orderId: order.id, error: err.message };
  }
}

async function printBoth(order) {
  const [kitchen, customer] = await Promise.all([
    printKitchenOrder(order),
    printCustomerReceipt(order),
  ]);
  return { kitchen, customer };
}

async function printCancellation(order, cancelledBy = 'Customer') {
  const data = buildCancellationTicket(order, cancelledBy);
  const results = await Promise.all([
    printToPrinter(cfg.KITCHEN_PRINTER_HOST, cfg.KITCHEN_PRINTER_PORT, data),
    printToPrinter(cfg.BILL_PRINTER_HOST, cfg.BILL_PRINTER_PORT, data),
  ]);
  return {
    kitchen:  { success: results[0]?.success || false, printer: 'kitchen', orderId: order.id },
    customer: { success: results[1]?.success || false, printer: 'bill', orderId: order.id },
  };
}

function reloadConfig() {
  loadConfig();
  console.log('[Printer] Config reloaded:', cfg);
}

module.exports = {
  printKitchenOrder,
  printCustomerReceipt,
  printBoth,
  printCancellation,
  buildKitchenTicket,
  buildCustomerReceipt,
  reloadConfig,
  get config() { return { ...cfg }; },
};
