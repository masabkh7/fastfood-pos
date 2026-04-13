const express = require('express');
const router = express.Router();
const { getDb, get } = require('../db/database');
const PDFDocument = require('pdfkit');

router.get('/:orderId', async (req, res) => {
  try {
    const db = await getDb();
    const order = get(db, 'SELECT * FROM orders WHERE id=?', [req.params.orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const items = JSON.parse(order.items || '[]');
    const doc = new PDFDocument({ size: 'A5', margin: 40 });
    const chunks = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Receipt-${order.id}.pdf"`,
        'Content-Length': pdfBuffer.length
      });
      res.end(pdfBuffer);
    });

    doc.fontSize(18).font('Helvetica-Bold').text('FASTFOOD POS', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text('123 Food Street, Flavor Town', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Receipt: ${order.id}`, { align: 'center' });
    doc.text(`Date: ${new Date(order.createdAt).toLocaleString()}`, { align: 'center' });
    doc.text(`Type: ${(order.type || 'pickup').toUpperCase()} | ${(order.paymentMethod || 'cash').toUpperCase()}`, { align: 'center' });
    if (order.customerName) doc.text(`Customer: ${order.customerName}`, { align: 'center' });
    doc.moveDown();
    doc.moveTo(40, doc.y).lineTo(310, doc.y).stroke();
    doc.moveDown();
    doc.font('Helvetica-Bold').text('QTY  ITEM                  PRICE    TOTAL', { lineGap: 4 });
    doc.moveTo(40, doc.y).lineTo(310, doc.y).stroke();
    doc.moveDown(2);
    doc.font('Helvetica');
    items.forEach(item => {
      const qty = item.quantity || 1;
      const name = (item.name || '').substring(0, 18).padEnd(18);
      const price = `$${(item.price || 0).toFixed(2)}`.padStart(8);
      const total = `$${((item.price || 0) * qty).toFixed(2)}`.padStart(10);
      doc.text(`${qty}   ${name}${price}${total}`, { lineGap: 2 });
    });
    doc.moveDown();
    doc.moveTo(40, doc.y).lineTo(310, doc.y).stroke();
    doc.moveDown();
    const printLine = (label, value) => doc.text(`${label.padEnd(25)}${value.padStart(12)}`, { lineGap: 2 });
    printLine('Subtotal:', `$${(order.subtotal || 0).toFixed(2)}`);
    printLine('Tax (10%):', `$${(order.tax || 0).toFixed(2)}`);
    if ((order.discount || 0) > 0) printLine('Discount:', `-$${(order.discount).toFixed(2)}`);
    doc.moveTo(40, doc.y).lineTo(310, doc.y).stroke();
    doc.moveDown(2);
    doc.font('Helvetica-Bold').fontSize(14);
    printLine('TOTAL:', `$${(order.total || 0).toFixed(2)}`);
    if ((order.splitCount || 1) > 1) {
      doc.fontSize(10).font('Helvetica');
      printLine(`Split (x${order.splitCount}):`, `$${(order.total / order.splitCount).toFixed(2)} each`);
    }
    doc.moveDown(2);
    doc.fontSize(9).font('Helvetica').text('Thank you for your order!', { align: 'center' });
    doc.text('FastFood POS -- Eat Fresh, Eat Fast!', { align: 'center' });
    doc.end();
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;