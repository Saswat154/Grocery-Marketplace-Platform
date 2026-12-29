const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  toggleOnline,
  getAssignedOrders,
  respondAssignment,
  startDelivery,
  completeDelivery,
} = require('../controllers/deliveryController');

const router = express.Router();

router.use(protect, authorize('delivery_partner'));

router.patch('/status', toggleOnline);
router.get('/assignments', getAssignedOrders);
router.post('/assignments/:orderId/respond', respondAssignment);
router.post('/assignments/:orderId/start', startDelivery);
router.post('/assignments/:orderId/complete', completeDelivery);

module.exports = router;
