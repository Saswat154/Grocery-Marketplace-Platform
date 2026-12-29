const pool = require('../config/db');

exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const [[rev]] = await pool.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS total_revenue, COUNT(*) AS total_orders FROM orders WHERE order_status != 'Cancelled'"
    );
    const [[customers]] = await pool.query("SELECT COUNT(*) AS total_customers FROM users WHERE role = 'customer'");
    const [[stores]] = await pool.query('SELECT COUNT(*) AS total_stores FROM grocery_stores');
    const [[products]] = await pool.query('SELECT COUNT(*) AS total_products FROM products');
    const [[partners]] = await pool.query('SELECT COUNT(*) AS total_partners FROM delivery_partners');
    const [[pending]] = await pool.query(
      "SELECT COUNT(*) AS pending_orders FROM orders WHERE order_status NOT IN ('Delivered', 'Cancelled')"
    );
    const [[completed]] = await pool.query(
      "SELECT COUNT(*) AS completed_orders FROM orders WHERE order_status = 'Delivered'"
    );
    const [[cancelled]] = await pool.query(
      "SELECT COUNT(*) AS cancelled_orders FROM orders WHERE order_status = 'Cancelled'"
    );
    const [[lowStock]] = await pool.query(
      'SELECT COUNT(*) AS low_stock_count FROM store_products WHERE stock_quantity <= low_stock_threshold'
    );

    const [dailySales] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%b %d') AS date, SUM(total_amount) AS revenue, COUNT(*) AS orders
       FROM orders
       WHERE order_status != 'Cancelled'
       GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%b %d')
       ORDER BY DATE(created_at) DESC
       LIMIT 7`
    );

    res.json({
      success: true,
      analytics: {
        total_revenue: Number(rev.total_revenue),
        total_orders: rev.total_orders,
        total_customers: customers.total_customers,
        total_stores: stores.total_stores,
        total_products: products.total_products,
        total_delivery_partners: partners.total_partners,
        pending_orders: pending.pending_orders,
        completed_orders: completed.completed_orders,
        cancelled_orders: cancelled.cancelled_orders,
        low_stock_products: lowStock.low_stock_count,
        daily_sales: dailySales.reverse(),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, u.name AS customer_name, gs.name AS store_name,
              da.delivery_partner_id, dp_u.name AS partner_name
       FROM orders o
       JOIN users u ON o.customer_id = u.id
       JOIN grocery_stores gs ON o.store_id = gs.id
       LEFT JOIN delivery_assignments da ON o.id = da.order_id
       LEFT JOIN delivery_partners dp ON da.delivery_partner_id = dp.id
       LEFT JOIN users dp_u ON dp.user_id = dp_u.id
       ORDER BY o.created_at DESC
       LIMIT 100`
    );
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

exports.assignDeliveryPartner = async (req, res, next) => {
  const { delivery_partner_id } = req.body;
  const orderId = req.params.id;
  if (!delivery_partner_id) {
    return res.status(400).json({ success: false, message: 'delivery_partner_id is required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO delivery_assignments (order_id, delivery_partner_id, status)
       VALUES (?, ?, 'assigned')
       ON DUPLICATE KEY UPDATE delivery_partner_id = VALUES(delivery_partner_id), status = 'assigned'`,
      [orderId, delivery_partner_id]
    );

    await conn.query("UPDATE orders SET order_status = 'Delivery Partner Assigned' WHERE id = ?", [orderId]);

    const [[order]] = await conn.query('SELECT customer_id, order_number FROM orders WHERE id = ?', [orderId]);
    if (order) {
      await conn.query(
        'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        [
          order.customer_id,
          orderId,
          'Delivery Partner Assigned',
          `A delivery partner has been assigned to your order ${order.order_number}.`,
          'order_update',
        ]
      );
    }

    await conn.commit();

    const io = req.app.get('io');
    if (io && order) {
      io.to(`order_${orderId}`).emit('order_status_updated', {
        orderId,
        order_status: 'Delivery Partner Assigned',
      });
      io.to(`user_${order.customer_id}`).emit('notification', {
        orderId,
        title: 'Delivery Partner Assigned',
        message: `A delivery partner has been assigned to ${order.order_number}.`,
      });
    }

    res.json({ success: true, message: 'Delivery partner assigned' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getAllStores = async (req, res, next) => {
  try {
    const [stores] = await pool.query('SELECT * FROM grocery_stores ORDER BY created_at DESC');
    res.json({ success: true, stores });
  } catch (err) {
    next(err);
  }
};

exports.updateStoreApproval = async (req, res, next) => {
  const { approval_status } = req.body;
  try {
    await pool.query('UPDATE grocery_stores SET approval_status = ? WHERE id = ?', [
      approval_status,
      req.params.id,
    ]);
    res.json({ success: true, message: `Store ${approval_status}` });
  } catch (err) {
    next(err);
  }
};

exports.getAllDeliveryPartners = async (req, res, next) => {
  try {
    const [partners] = await pool.query(
      `SELECT dp.*, u.name, u.email, u.phone
       FROM delivery_partners dp
       JOIN users u ON dp.user_id = u.id
       ORDER BY dp.created_at DESC`
    );
    res.json({ success: true, partners });
  } catch (err) {
    next(err);
  }
};

exports.updatePartnerApproval = async (req, res, next) => {
  const { approval_status } = req.body;
  try {
    await pool.query('UPDATE delivery_partners SET approval_status = ? WHERE id = ?', [
      approval_status,
      req.params.id,
    ]);
    res.json({ success: true, message: `Delivery partner ${approval_status}` });
  } catch (err) {
    next(err);
  }
};

exports.getCoupons = async (req, res, next) => {
  try {
    const [coupons] = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json({ success: true, coupons });
  } catch (err) {
    next(err);
  }
};

exports.createCoupon = async (req, res, next) => {
  const { code, description, discount_type, discount_value, min_order_amount, max_discount_amount } = req.body;
  try {
    await pool.query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        code.trim().toUpperCase(),
        description || '',
        discount_type || 'percentage',
        discount_value,
        min_order_amount || 0,
        max_discount_amount || null,
      ]
    );
    res.status(201).json({ success: true, message: 'Coupon created' });
  } catch (err) {
    next(err);
  }
};
