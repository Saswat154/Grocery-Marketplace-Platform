const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { placeOrder, getMyOrders, getOrderById, cancelOrder } = require('../controllers/orderController');

const router = express.Router();

router.use(protect);

router.post('/', authorize('customer'), placeOrder);
router.get('/my', authorize('customer'), getMyOrders);
router.get('/:id', getOrderById);
router.post('/:id/cancel', authorize('customer'), cancelOrder);

module.exports = router;
