const express = require('express');
const router = express.Router();
const {
  getOrders, createOrder, updateStatus, updateOrder,
  reprintReceipt, reprintKitchen, cancelOrder
} = require('../controllers/ordersController');

router.get('/', getOrders);
router.post('/', createOrder);
router.put('/:id/status', updateStatus);
router.put('/:id', updateOrder);
router.post('/:id/reprint', reprintReceipt);
router.post('/:id/reprint-kitchen', reprintKitchen);
router.post('/:id/cancel', cancelOrder);

module.exports = router;