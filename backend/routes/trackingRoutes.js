const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { updateLocation, getOrderTracking } = require('../controllers/trackingController');

const router = express.Router();

router.use(protect);

router.post('/location', authorize('delivery_partner'), updateLocation);
router.get('/order/:orderId', authorize('customer', 'admin', 'delivery_partner'), getOrderTracking);

module.exports = router;
