const pool = require('../config/db');

exports.getCategories = async (req, res, next) => {
  try {
    const [categories] = await pool.query(
      'SELECT id, name, slug, description, image_url FROM categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC'
    );
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};
