const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getDashboardAnalytics,
  getAllOrders,
  assignDeliveryPartner,
  getAllStores,
  updateStoreApproval,
  getAllDeliveryPartners,
  updatePartnerApproval,
  getCoupons,
  createCoupon,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getDashboardAnalytics);
router.get('/orders', getAllOrders);
router.post('/orders/:id/assign', assignDeliveryPartner);
router.get('/stores', getAllStores);
router.patch('/stores/:id/approval', updateStoreApproval);
router.get('/delivery-partners', getAllDeliveryPartners);
router.patch('/delivery-partners/:id/approval', updatePartnerApproval);
router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);

module.exports = router;
