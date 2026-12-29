const pool = require('../config/db');

exports.getProducts = async (req, res, next) => {
  try {
    const {
      store_id,
      category_id,
      search,
      min_price,
      max_price,
      featured,
      trending,
      sort = 'popular',
      page = 1,
      limit = 20,
    } = req.query;

    const offset = (Math.max(1, Number(page)) - 1) * Math.min(50, Number(limit));
    const pageSize = Math.min(50, Number(limit));

    let sql = `
      SELECT sp.id AS store_product_id, sp.store_id, sp.price, sp.discount_price,
             sp.stock_quantity, sp.is_available,
             p.id AS product_id, p.name, p.slug, p.description, p.unit, p.image_url,
             p.is_featured, p.is_trending, p.rating, p.total_reviews,
             c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
             gs.name AS store_name, gs.delivery_time_mins
      FROM store_products sp
      JOIN products p ON sp.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      JOIN grocery_stores gs ON sp.store_id = gs.id
      WHERE gs.approval_status = 'approved' AND sp.is_available = 1
    `;
    const params = [];

    if (store_id) {
      sql += ' AND sp.store_id = ?';
      params.push(Number(store_id));
    }
    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(Number(category_id));
    }
    if (search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)';
      const q = `%${search}%`;
      params.push(q, q, q);
    }
    if (min_price) {
      sql += ' AND COALESCE(sp.discount_price, sp.price) >= ?';
      params.push(Number(min_price));
    }
    if (max_price) {
      sql += ' AND COALESCE(sp.discount_price, sp.price) <= ?';
      params.push(Number(max_price));
    }
    if (featured === '1' || featured === 'true') {
      sql += ' AND p.is_featured = 1';
    }
    if (trending === '1' || trending === 'true') {
      sql += ' AND p.is_trending = 1';
    }

    if (sort === 'price_asc') {
      sql += ' ORDER BY COALESCE(sp.discount_price, sp.price) ASC';
    } else if (sort === 'price_desc') {
      sql += ' ORDER BY COALESCE(sp.discount_price, sp.price) DESC';
    } else if (sort === 'rating') {
      sql += ' ORDER BY p.rating DESC';
    } else {
      sql += ' ORDER BY p.is_featured DESC, p.rating DESC, sp.id ASC';
    }

    sql += ' LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    const [products] = await pool.query(sql, params);
    res.json({ success: true, products, page: Number(page), limit: pageSize });
  } catch (err) {
    next(err);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT sp.id AS store_product_id, sp.store_id, sp.price, sp.discount_price,
              sp.stock_quantity, sp.is_available,
              p.id AS product_id, p.name, p.slug, p.description, p.unit, p.image_url, p.gallery_urls,
              p.rating, p.total_reviews,
              c.id AS category_id, c.name AS category_name,
              gs.name AS store_name, gs.address AS store_address, gs.delivery_time_mins
       FROM store_products sp
       JOIN products p ON sp.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       JOIN grocery_stores gs ON sp.store_id = gs.id
       WHERE sp.id = ? OR p.id = ?
       LIMIT 1`,
      [req.params.id, req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [rows[0].product_id]
    );
    res.json({ success: true, product: rows[0], reviews });
  } catch (err) {
    next(err);
  }
};
