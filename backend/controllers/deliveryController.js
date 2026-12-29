const pool = require('../config/db');

exports.toggleOnline = async (req, res, next) => {
  const { is_online } = req.body;
  try {
    await pool.query('UPDATE delivery_partners SET is_online = ? WHERE user_id = ?', [
      is_online ? 1 : 0,
      req.user.id,
    ]);
    res.json({ success: true, is_online: Boolean(is_online) });
  } catch (err) {
    next(err);
  }
};

exports.getAssignedOrders = async (req, res, next) => {
  try {
    const dpId = req.user.delivery_partner_id;
    const [assignments] = await pool.query(
      `SELECT da.id AS assignment_id, da.status AS assignment_status, da.assigned_at,
              o.id AS order_id, o.order_number, o.total_amount, o.payment_method, o.payment_status, o.order_status,
              gs.name AS store_name, gs.address AS store_address, gs.latitude AS store_lat, gs.longitude AS store_lng,
              a.full_name AS customer_name, a.phone AS customer_phone, a.address_line1, a.city, a.pincode,
              a.latitude AS dest_lat, a.longitude AS dest_lng
       FROM delivery_assignments da
       JOIN orders o ON da.order_id = o.id
       JOIN grocery_stores gs ON o.store_id = gs.id
       JOIN addresses a ON o.address_id = a.id
       WHERE da.delivery_partner_id = ?
       ORDER BY da.assigned_at DESC`,
      [dpId]
    );
    res.json({ success: true, assignments });
  } catch (err) {
    next(err);
  }
};

exports.respondAssignment = async (req, res, next) => {
  const { action } = req.body; // 'accepted' or 'rejected'
  const orderId = req.params.orderId;
  const dpId = req.user.delivery_partner_id;
  if (!['accepted', 'rejected'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid action' });
  }

  try {
    await pool.query(
      `UPDATE delivery_assignments
       SET status = ?, accepted_at = CASE WHEN ? = 'accepted' THEN NOW() ELSE accepted_at END
       WHERE order_id = ? AND delivery_partner_id = ?`,
      [action, action, orderId, dpId]
    );
    res.json({ success: true, message: `Assignment ${action}` });
  } catch (err) {
    next(err);
  }
};

exports.startDelivery = async (req, res, next) => {
  const orderId = req.params.orderId;
  const dpId = req.user.delivery_partner_id;
  try {
    await pool.query(
      "UPDATE delivery_assignments SET status = 'picked_up', picked_up_at = NOW() WHERE order_id = ? AND delivery_partner_id = ?",
      [orderId, dpId]
    );
    await pool.query("UPDATE orders SET order_status = 'Out for Delivery' WHERE id = ?", [orderId]);

    const [[order]] = await pool.query('SELECT customer_id, order_number FROM orders WHERE id = ?', [orderId]);
    const io = req.app.get('io');
    if (order) {
      await pool.query(
        'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        [
          order.customer_id,
          orderId,
          'Out for Delivery',
          `Your order ${order.order_number} is out for delivery! Track live on the map.`,
          'order_update',
        ]
      );
      if (io) {
        io.to(`order_${orderId}`).emit('order_status_updated', {
          orderId: Number(orderId),
          order_status: 'Out for Delivery',
        });
        io.to(`user_${order.customer_id}`).emit('notification', {
          orderId: Number(orderId),
          title: 'Out for Delivery',
          message: `Order ${order.order_number} is out for delivery!`,
        });
      }
    }

    res.json({ success: true, message: 'Delivery started' });
  } catch (err) {
    next(err);
  }
};

exports.completeDelivery = async (req, res, next) => {
  const orderId = req.params.orderId;
  const dpId = req.user.delivery_partner_id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      "UPDATE delivery_assignments SET status = 'delivered', delivered_at = NOW() WHERE order_id = ? AND delivery_partner_id = ?",
      [orderId, dpId]
    );
    await conn.query(
      "UPDATE orders SET order_status = 'Delivered', payment_status = 'paid' WHERE id = ?",
      [orderId]
    );
    await conn.query(
      "UPDATE payments SET status = CASE WHEN payment_method = 'cod' THEN 'collected' ELSE status END WHERE order_id = ?",
      [orderId]
    );
    await conn.query(
      'UPDATE delivery_partners SET total_deliveries = total_deliveries + 1 WHERE id = ?',
      [dpId]
    );

    const [[order]] = await conn.query('SELECT customer_id, order_number FROM orders WHERE id = ?', [orderId]);
    if (order) {
      await conn.query(
        'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        [
          order.customer_id,
          orderId,
          'Order Delivered',
          `Your order ${order.order_number} has been delivered. Enjoy your fresh groceries!`,
          'order_update',
        ]
      );
    }

    await conn.commit();

    const io = req.app.get('io');
    if (io && order) {
      io.to(`order_${orderId}`).emit('order_status_updated', {
        orderId: Number(orderId),
        order_status: 'Delivered',
      });
      io.to(`order_${orderId}`).emit('delivery_completed', { orderId: Number(orderId) });
    }

    res.json({ success: true, message: 'Order delivered successfully' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};
