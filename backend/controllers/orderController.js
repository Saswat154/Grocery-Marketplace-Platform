const pool = require('../config/db');

const createNotification = async (conn, userId, orderId, title, message, io) => {
  await conn.query(
    'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
    [userId, orderId, title, message, 'order_update']
  );
  if (io) {
    io.to(`user_${userId}`).emit('notification', { orderId, title, message, createdAt: new Date() });
  }
};

exports.placeOrder = async (req, res, next) => {
  const { address_id, payment_method = 'cod', coupon_code, delivery_notes } = req.body;
  if (!address_id) {
    return res.status(400).json({ success: false, message: 'Delivery address is required' });
  }
  if (!['cod', 'demo_upi'].includes(payment_method)) {
    return res.status(400).json({ success: false, message: 'Invalid payment method' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Verify address belongs to user
    const [addrRows] = await conn.query('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [
      address_id,
      req.user.id,
    ]);
    if (!addrRows.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    // Fetch cart & lock items
    const [carts] = await conn.query('SELECT * FROM carts WHERE user_id = ?', [req.user.id]);
    if (!carts.length || !carts[0].store_id) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }
    const cart = carts[0];

    const [items] = await conn.query(
      `SELECT ci.id, ci.store_product_id, ci.quantity,
              sp.price, sp.discount_price, sp.stock_quantity, sp.store_id,
              p.name AS product_name
       FROM cart_items ci
       JOIN store_products sp ON ci.store_product_id = sp.id
       JOIN products p ON sp.product_id = p.id
       WHERE ci.cart_id = ?
       FOR UPDATE`,
      [cart.id]
    );

    if (!items.length) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    let subtotal = 0;
    for (const item of items) {
      if (item.stock_quantity < item.quantity) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.product_name}`,
        });
      }
      const unitPrice = Number(item.discount_price ?? item.price);
      subtotal += unitPrice * item.quantity;
    }

    // Coupon calculation
    let couponId = null;
    let discountAmount = 0;
    if (coupon_code) {
      const [coupons] = await conn.query(
        'SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND (expires_at IS NULL OR expires_at > NOW())',
        [coupon_code.trim().toUpperCase()]
      );
      if (coupons.length && subtotal >= Number(coupons[0].min_order_amount)) {
        const c = coupons[0];
        couponId = c.id;
        discountAmount =
          c.discount_type === 'percentage'
            ? (subtotal * Number(c.discount_value)) / 100
            : Number(c.discount_value);
        if (c.max_discount_amount) {
          discountAmount = Math.min(discountAmount, Number(c.max_discount_amount));
        }
      }
    }

    const deliveryFee = subtotal >= 499 ? 0 : 25;
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);
    const orderNumber = `FM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const [orderRes] = await conn.query(
      `INSERT INTO orders (
        order_number, customer_id, store_id, address_id, coupon_id,
        subtotal, discount_amount, delivery_fee, total_amount,
        payment_method, payment_status, order_status, delivery_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'Order Placed', ?)`,
      [
        orderNumber,
        req.user.id,
        cart.store_id,
        address_id,
        couponId,
        subtotal.toFixed(2),
        discountAmount.toFixed(2),
        deliveryFee.toFixed(2),
        totalAmount.toFixed(2),
        payment_method,
        delivery_notes || null,
      ]
    );
    const orderId = orderRes.insertId;

    // Insert order items & decrement stock
    for (const item of items) {
      const unitPrice = Number(item.discount_price ?? item.price);
      await conn.query(
        `INSERT INTO order_items (order_id, store_product_id, product_name, unit_price, quantity, total_price)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.store_product_id, item.product_name, unitPrice, item.quantity, unitPrice * item.quantity]
      );
      await conn.query('UPDATE store_products SET stock_quantity = stock_quantity - ? WHERE id = ?', [
        item.quantity,
        item.store_product_id,
      ]);
    }

    // Create initial payment record
    await conn.query(
      `INSERT INTO payments (order_id, user_id, payment_method, amount, status, is_simulation)
       VALUES (?, ?, ?, ?, 'pending', 1)`,
      [orderId, req.user.id, payment_method, totalAmount.toFixed(2)]
    );

    // Clear cart
    await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
    await conn.query('UPDATE carts SET store_id = NULL WHERE id = ?', [cart.id]);

    const io = req.app.get('io');
    await createNotification(
      conn,
      req.user.id,
      orderId,
      'Order Placed',
      `Your order ${orderNumber} has been placed successfully.`,
      io
    );

    await conn.commit();

    if (io) {
      io.to('admin_room').emit('order_created', { orderId, orderNumber, storeId: cart.store_id });
      io.to(`store_${cart.store_id}`).emit('order_created', { orderId, orderNumber });
    }

    res.status(201).json({
      success: true,
      order: {
        id: orderId,
        order_number: orderNumber,
        total_amount: totalAmount,
        payment_method,
        payment_status: 'pending',
        order_status: 'Order Placed',
      },
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, gs.name AS store_name, gs.address AS store_address,
              a.address_line1, a.city, a.pincode
       FROM orders o
       JOIN grocery_stores gs ON o.store_id = gs.id
       JOIN addresses a ON o.address_id = a.id
       WHERE o.customer_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, gs.name AS store_name, gs.address AS store_address, gs.latitude AS store_lat, gs.longitude AS store_lng,
              a.full_name AS customer_name, a.phone AS customer_phone, a.address_line1, a.city, a.pincode,
              a.latitude AS dest_lat, a.longitude AS dest_lng
       FROM orders o
       JOIN grocery_stores gs ON o.store_id = gs.id
       JOIN addresses a ON o.address_id = a.id
       WHERE o.id = ?`,
      [req.params.id]
    );
    if (!orders.length) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orders[0];
    if (req.user.role === 'customer' && order.customer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    const [assignments] = await pool.query(
      `SELECT da.*, u.name AS partner_name, u.phone AS partner_phone, dp.vehicle_type, dp.vehicle_number,
              dp.current_latitude, dp.current_longitude
       FROM delivery_assignments da
       JOIN delivery_partners dp ON da.delivery_partner_id = dp.id
       JOIN users u ON dp.user_id = u.id
       WHERE da.order_id = ?`,
      [order.id]
    );

    res.json({
      success: true,
      order,
      items,
      delivery_assignment: assignments.length ? assignments[0] : null,
    });
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  const { reason } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [orders] = await conn.query('SELECT * FROM orders WHERE id = ? AND customer_id = ? FOR UPDATE', [
      req.params.id,
      req.user.id,
    ]);
    if (!orders.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orders[0];
    if (!['Order Placed', 'Order Confirmed'].includes(order.order_status)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled at this stage' });
    }

    await conn.query(
      "UPDATE orders SET order_status = 'Cancelled', cancellation_reason = ? WHERE id = ?",
      [reason || 'Cancelled by customer', order.id]
    );

    // Restore stock
    const [items] = await conn.query('SELECT store_product_id, quantity FROM order_items WHERE order_id = ?', [
      order.id,
    ]);
    for (const item of items) {
      await conn.query('UPDATE store_products SET stock_quantity = stock_quantity + ? WHERE id = ?', [
        item.quantity,
        item.store_product_id,
      ]);
    }

    const io = req.app.get('io');
    await createNotification(
      conn,
      req.user.id,
      order.id,
      'Order Cancelled',
      `Order ${order.order_number} has been cancelled.`,
      io
    );
    await conn.commit();

    if (io) {
      io.to(`order_${order.id}`).emit('order_status_updated', {
        orderId: order.id,
        order_status: 'Cancelled',
      });
    }

    res.json({ success: true, message: 'Order cancelled' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};
