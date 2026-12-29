const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { simulateDemoUpi } = require('../controllers/paymentController');

const router = express.Router();

router.post('/demo-upi', protect, authorize('customer'), simulateDemoUpi);

module.exports = router;
