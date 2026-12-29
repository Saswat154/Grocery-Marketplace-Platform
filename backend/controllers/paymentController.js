const pool = require('../config/db');

// Simulated Demo UPI checkout (never stores UPI PINs, card numbers, or CVVs)
exports.simulateDemoUpi = async (req, res, next) => {
  const { order_id, upi_id, outcome = 'success' } = req.body;
  if (!order_id || !upi_id) {
    return res.status(400).json({ success: false, message: 'order_id and upi_id are required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orders] = await conn.query('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [
      order_id,
      req.user.id,
    ]);
    if (!orders.length) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orders[0];

    const isSuccess = outcome === 'success';
    const txRef = `SIM-UPI-${Date.now()}`;
    const paymentStatus = isSuccess ? 'paid' : 'failed';
    const gatewayStatus = isSuccess ? 'success' : 'failed';

    await conn.query(
      `UPDATE payments
       SET status = ?, transaction_ref = ?, gateway_response = ?, is_simulation = 1
       WHERE order_id = ?`,
      [
        gatewayStatus,
        txRef,
        JSON.stringify({
          mode: 'DEMO_UPI_SIMULATION',
          upi_id,
          outcome,
          note: 'Simulated payment only. No real money transferred.',
        }),
        order.id,
      ]
    );

    await conn.query('UPDATE orders SET payment_status = ? WHERE id = ?', [paymentStatus, order.id]);

    if (isSuccess) {
      await conn.query(
        'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        [
          req.user.id,
          order.id,
          'Demo UPI Payment Successful',
          `Simulated payment for order ${order.order_number} succeeded (Ref: ${txRef}).`,
          'payment',
        ]
      );
    }

    await conn.commit();

    const io = req.app.get('io');
    if (io && isSuccess) {
      io.to(`user_${req.user.id}`).emit('notification', {
        orderId: order.id,
        title: 'Demo UPI Payment Successful',
        message: `Simulated payment for ${order.order_number} succeeded.`,
      });
    }

    res.json({
      success: isSuccess,
      is_simulation: true,
      transaction_ref: txRef,
      payment_status: paymentStatus,
      message: isSuccess
        ? 'Demo UPI payment simulated successfully (no real money transferred).'
        : 'Demo UPI payment simulation failed.',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};
