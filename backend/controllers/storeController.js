const pool = require('../config/db');

exports.getStores = async (req, res, next) => {
  try {
    const { city, search } = req.query;
    let sql = `
      SELECT id, name, slug, description, logo_url, banner_url, address, city, state, pincode,
             latitude, longitude, phone, is_open, rating, total_reviews, delivery_time_mins, min_order_amount
      FROM grocery_stores
      WHERE approval_status = 'approved'
    `;
    const params = [];
    if (city) {
      sql += ' AND city = ?';
      params.push(city);
    }
    if (search) {
      sql += ' AND (name LIKE ? OR address LIKE ? OR city LIKE ?)';
      const q = `%${search}%`;
      params.push(q, q, q);
    }
    sql += ' ORDER BY rating DESC, id ASC';
    const [stores] = await pool.query(sql, params);
    res.json({ success: true, stores });
  } catch (err) {
    next(err);
  }
};

exports.getStoreById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM grocery_stores WHERE id = ? AND approval_status = ?',
      [req.params.id, 'approved']
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }
    res.json({ success: true, store: rows[0] });
  } catch (err) {
    next(err);
  }
};
