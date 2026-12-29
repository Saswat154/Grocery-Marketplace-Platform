const pool = require('../config/db');

exports.getStoreDashboard = async (req, res, next) => {
  try {
    const storeId = req.user.store_id;
    if (!storeId) {
      return res.status(403).json({ success: false, message: 'No store assigned to this manager' });
    }
    const [[store]] = await pool.query('SELECT * FROM grocery_stores WHERE id = ?', [storeId]);
    const [[stats]] = await pool.query(
      `SELECT COUNT(*) AS total_orders,
              COALESCE(SUM(CASE WHEN order_status != 'Cancelled' THEN total_amount ELSE 0 END), 0) AS total_sales
       FROM orders WHERE store_id = ?`,
      [storeId]
    );
    const [lowStock] = await pool.query(
      `SELECT sp.id, sp.stock_quantity, sp.low_stock_threshold, p.name
       FROM store_products sp
       JOIN products p ON sp.product_id = p.id
       WHERE sp.store_id = ? AND sp.stock_quantity <= sp.low_stock_threshold`,
      [storeId]
    );
    res.json({ success: true, store, stats, low_stock: lowStock });
  } catch (err) {
    next(err);
  }
};

exports.getStoreProducts = async (req, res, next) => {
  try {
    const storeId = req.user.store_id;
    const [products] = await pool.query(
      `SELECT sp.*, p.name, p.unit, p.image_url, c.name AS category_name
       FROM store_products sp
       JOIN products p ON sp.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       WHERE sp.store_id = ?
       ORDER BY sp.id DESC`,
      [storeId]
    );
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
};

exports.updateStoreProduct = async (req, res, next) => {
  const { price, discount_price, stock_quantity, is_available } = req.body;
  try {
    await pool.query(
      `UPDATE store_products
       SET price = COALESCE(?, price),
           discount_price = ?,
           stock_quantity = COALESCE(?, stock_quantity),
           is_available = COALESCE(?, is_available)
       WHERE id = ? AND store_id = ?`,
      [price, discount_price ?? null, stock_quantity, is_available, req.params.id, req.user.store_id]
    );
    res.json({ success: true, message: 'Product updated' });
  } catch (err) {
    next(err);
  }
};

exports.getStoreOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.phone AS customer_phone
       FROM orders o
       JOIN users u ON o.customer_id = u.id
       WHERE o.store_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.store_id]
    );
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

exports.updateStoreOrderStatus = async (req, res, next) => {
  const { order_status } = req.body;
  const allowed = ['Order Confirmed', 'Preparing', 'Ready for Pickup', 'Cancelled'];
  if (!allowed.includes(order_status)) {
    return res.status(400).json({ success: false, message: 'Invalid status for store manager' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE orders SET order_status = ? WHERE id = ? AND store_id = ?',
      [order_status, req.params.id, req.user.store_id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Order not found for your store' });
    }

    const [[order]] = await pool.query('SELECT customer_id, order_number FROM orders WHERE id = ?', [
      req.params.id,
    ]);
    const io = req.app.get('io');
    if (order) {
      await pool.query(
        'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        [
          order.customer_id,
          req.params.id,
          order_status,
          `Your order ${order.order_number} is now: ${order_status}.`,
          'order_update',
        ]
      );
      if (io) {
        io.to(`order_${req.params.id}`).emit('order_status_updated', {
          orderId: Number(req.params.id),
          order_status,
        });
        io.to(`user_${order.customer_id}`).emit('notification', {
          orderId: Number(req.params.id),
          title: order_status,
          message: `Order ${order.order_number} is now ${order_status}.`,
        });
      }
    }

    res.json({ success: true, message: `Order updated to ${order_status}` });
  } catch (err) {
    next(err);
  }
};
