/**
 * ESC/POS Command Reference (80mm thermal printer)
 * ==============================================
 * Printer width: 48 chars per line at default font A
 */

const C = {
  // ── Initialization & Reset ──────────────────────────────
  INIT:          Buffer.from([0x1B, 0x40]),
  LF:            Buffer.from([0x0A]),
  CR:            Buffer.from([0x0D]),
  CUT:           Buffer.from([0x1D, 0x56, 0x00]),
  CUT_PARTIAL:   Buffer.from([0x1D, 0x56, 0x01]),

  // ── Text Formatting ────────────────────────────────────
  BOLD_ON:       Buffer.from([0x1B, 0x45, 0x01]),
  BOLD_OFF:      Buffer.from([0x1B, 0x45, 0x00]),
  UNDERLINE_ON:  Buffer.from([0x1B, 0x2D, 0x01]),
  UNDERLINE_OFF: Buffer.from([0x1B, 0x2D, 0x00]),
  DOUBLE_HEIGHT: Buffer.from([0x1B, 0x21, 0x10]),
  DOUBLE_WIDTH:  Buffer.from([0x1B, 0x21, 0x20]),
  DOUBLE_SIZE:   Buffer.from([0x1B, 0x21, 0x30]),
  NORMAL:        Buffer.from([0x1B, 0x21, 0x00]),
  FONT_A:        Buffer.from([0x1B, 0x4D, 0x00]),
  FONT_B:        Buffer.from([0x1B, 0x4D, 0x01]),

  // ── Alignment ───────────────────────────────────────────
  ALIGN_LEFT:    Buffer.from([0x1B, 0x61, 0x00]),
  ALIGN_CENTER:  Buffer.from([0x1B, 0x61, 0x01]),
  ALIGN_RIGHT:   Buffer.from([0x1B, 0x61, 0x02]),

  // ── Cash Drawer ─────────────────────────────────────────
  OPEN_DRAWER:   Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA]),
};

const WIDTH = 48; // 80mm thermal — 48 chars per line (font A)

function divider(char = '-', width = WIDTH) {
  return char.repeat(width);
}

function pad(text, width = WIDTH, align = 'left', char = ' ') {
  const str = String(text);
  const len = str.length;
  const padLen = Math.max(0, width - len);
  switch (align) {
    case 'right':  return char.repeat(padLen) + str;
    case 'center': return char.repeat(Math.floor(padLen / 2)) + str + char.repeat(Math.ceil(padLen / 2));
    default:       return str + char.repeat(padLen);
  }
}

function center(text, width = WIDTH) {
  return pad(text, width, 'center');
}

function right(text, width = WIDTH) {
  return pad(text, width, 'right');
}

function priceLine(item, amount, itemWidth = 36, priceWidth = 12) {
  const itemStr = String(item).substring(0, itemWidth);
  const amountStr = String(amount);
  const spaces = WIDTH - itemStr.length - amountStr.length;
  const padSpace = Math.max(1, spaces);
  return itemStr + ' '.repeat(padSpace) + amountStr;
}

function hr(char = '-') {
  return Buffer.concat([Buffer.from(divider(char, WIDTH)), C.LF]);
}

function blank(n = 1) {
  return Buffer.concat(Array(n).fill(C.LF));
}

function finalize() {
  return Buffer.concat([C.LF, C.LF, C.CUT]);
}

// ─── Cancellation Ticket ───────────────────────────────────────────────────────
function buildCancellationTicket(order, cancelledBy = 'Customer') {
  const now  = new Date();
  const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const date = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  let b = Buffer.concat([C.INIT, C.LF]);

  b = Buffer.concat([
    b,
    C.ALIGN_CENTER, C.BOLD_ON, C.DOUBLE_HEIGHT,
    Buffer.from(center('ORDER CANCELLED', WIDTH)), C.LF,
    C.NORMAL, C.BOLD_OFF,
    Buffer.from(divider('=', WIDTH)), C.LF,
  ]);

  b = Buffer.concat([
    b,
    C.ALIGN_CENTER,
    Buffer.from(center('DO NOT PREPARE THIS ORDER', WIDTH)), C.LF,
    Buffer.from(divider('=', WIDTH)), C.LF,
  ]);

  b = Buffer.concat([
    b,
    C.ALIGN_LEFT, C.BOLD_ON,
    Buffer.from(`Order No : ${order.id || 'N/A'}`), C.LF,
    Buffer.from(`Cancelled: ${date} ${time}`), C.LF,
    Buffer.from(`By       : ${cancelledBy}`), C.LF,
    Buffer.from(divider('=', WIDTH)), C.LF,
    C.BOLD_OFF,
  ]);

  b = Buffer.concat([
    b,
    C.BOLD_ON, Buffer.from('CANCELLED ITEMS (DO NOT MAKE):'), C.LF,
    Buffer.from(divider('-', WIDTH)), C.LF, C.BOLD_OFF,
  ]);

  (order.items || []).forEach(item => {
    b = Buffer.concat([
      b,
      C.BOLD_ON,
      Buffer.from(`  ${item.quantity || 1} x ${item.name || 'Unknown'}`),
      C.LF, C.BOLD_OFF,
    ]);
  });

  b = Buffer.concat([
    b,
    Buffer.from(divider('=', WIDTH)), C.LF,
    C.ALIGN_CENTER,
    Buffer.from(center('SHOW TO MANAGER IF NEEDED', WIDTH)), C.LF,
    C.LF, C.LF, C.CUT,
  ]);

  return b;
}

module.exports = {
  C, WIDTH, divider, pad, center, right, priceLine,
  hr, blank, finalize, buildCancellationTicket,
};
