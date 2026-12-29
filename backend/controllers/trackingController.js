const pool = require('../config/db');

exports.updateLocation = async (req, res, next) => {
  const { order_id, latitude, longitude, speed_kmh } = req.body;
  const dpId = req.user.delivery_partner_id;

  if (!order_id || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ success: false, message: 'order_id, latitude, and longitude are required' });
  }

  try {
    // Verify this delivery partner is assigned to this order
    const [da] = await pool.query(
      'SELECT id FROM delivery_assignments WHERE order_id = ? AND delivery_partner_id = ?',
      [order_id, dpId]
    );
    if (!da.length) {
      return res.status(403).json({ success: false, message: 'Not assigned to this order' });
    }

    await pool.query(
      'INSERT INTO delivery_locations (order_id, delivery_partner_id, latitude, longitude, speed_kmh) VALUES (?, ?, ?, ?, ?)',
      [order_id, dpId, latitude, longitude, speed_kmh || null]
    );
    await pool.query(
      'UPDATE delivery_partners SET current_latitude = ?, current_longitude = ? WHERE id = ?',
      [latitude, longitude, dpId]
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order_id}`).emit('location_update', {
        orderId: Number(order_id),
        latitude: Number(latitude),
        longitude: Number(longitude),
        speed_kmh: speed_kmh ? Number(speed_kmh) : null,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({ success: true, message: 'Location updated' });
  } catch (err) {
    next(err);
  }
};

exports.getOrderTracking = async (req, res, next) => {
  const orderId = req.params.orderId;
  try {
    const [orders] = await pool.query(
      `SELECT o.id, o.order_number, o.customer_id, o.order_status,
              gs.name AS store_name, gs.latitude AS store_lat, gs.longitude AS store_lng,
              a.address_line1, a.latitude AS dest_lat, a.longitude AS dest_lng
       FROM orders o
       JOIN grocery_stores gs ON o.store_id = gs.id
       JOIN addresses a ON o.address_id = a.id
       WHERE o.id = ?`,
      [orderId]
    );
    if (!orders.length) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orders[0];

    if (req.user.role === 'customer' && order.customer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized to track this order' });
    }

    const [latest] = await pool.query(
      'SELECT latitude, longitude, speed_kmh, recorded_at FROM delivery_locations WHERE order_id = ? ORDER BY recorded_at DESC LIMIT 1',
      [orderId]
    );

    res.json({
      success: true,
      order,
      current_location: latest.length ? latest[0] : null,
    });
  } catch (err) {
    next(err);
  }
};
