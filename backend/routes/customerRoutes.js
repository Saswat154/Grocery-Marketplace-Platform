const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const { getAddresses, addAddress, deleteAddress } = require('../controllers/customerController');

const router = express.Router();

router.use(protect, authorize('customer'));

router.get('/addresses', getAddresses);
router.post('/addresses', addAddress);
router.delete('/addresses/:id', deleteAddress);

module.exports = router;
