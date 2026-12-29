const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized, token missing' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'freshmart_dev_secret');
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, avatar_url, is_active FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ success: false, message: 'User not found or inactive' });
    }

    req.user = rows[0];

    if (req.user.role === 'store_manager') {
      const [sm] = await pool.query('SELECT store_id FROM store_managers WHERE user_id = ?', [req.user.id]);
      req.user.store_id = sm.length ? sm[0].store_id : null;
    } else if (req.user.role === 'delivery_partner') {
      const [dp] = await pool.query(
        'SELECT id, approval_status, is_online FROM delivery_partners WHERE user_id = ?',
        [req.user.id]
      );
      req.user.delivery_partner_id = dp.length ? dp[0].id : null;
      req.user.approval_status = dp.length ? dp[0].approval_status : null;
    }

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied for role '${req.user ? req.user.role : 'guest'}'`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
