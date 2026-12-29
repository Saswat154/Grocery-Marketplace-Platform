const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getStoreDashboard,
  getStoreProducts,
  updateStoreProduct,
  getStoreOrders,
  updateStoreOrderStatus,
} = require('../controllers/storeManagerController');

const router = express.Router();

router.use(protect, authorize('store_manager'));

router.get('/dashboard', getStoreDashboard);
router.get('/products', getStoreProducts);
router.put('/products/:id', updateStoreProduct);
router.get('/orders', getStoreOrders);
router.patch('/orders/:id/status', updateStoreOrderStatus);

module.exports = router;
