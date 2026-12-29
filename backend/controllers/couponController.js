const pool = require('../config/db');

exports.validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }
    const [rows] = await pool.query(
      'SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND (expires_at IS NULL OR expires_at > NOW())',
      [code.trim().toUpperCase()]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Invalid or expired coupon' });
    }
    const coupon = rows[0];
    if (Number(subtotal) < Number(coupon.min_order_amount)) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount of Rs. ${coupon.min_order_amount} required`,
      });
    }

    let discount = 0;
    if (coupon.discount_type === 'percentage') {
      discount = (Number(subtotal) * Number(coupon.discount_value)) / 100;
      if (coupon.max_discount_amount) {
        discount = Math.min(discount, Number(coupon.max_discount_amount));
      }
    } else {
      discount = Number(coupon.discount_value);
    }

    res.json({
      success: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        description: coupon.description,
        discount_amount: Number(discount.toFixed(2)),
      },
    });
  } catch (err) {
    next(err);
  }
};
