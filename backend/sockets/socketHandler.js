const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const initSocket = (io) => {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication error: Token missing'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'freshmart_dev_secret');
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { id: userId, role } = socket.user;
    socket.join(`user_${userId}`);
    if (role === 'admin') {
      socket.join('admin_room');
    }

    socket.on('join_order_room', async (orderId) => {
      try {
        if (role === 'admin') {
          socket.join(`order_${orderId}`);
          return;
        }
        if (role === 'customer') {
          const [rows] = await pool.query('SELECT id FROM orders WHERE id = ? AND customer_id = ?', [
            orderId,
            userId,
          ]);
          if (rows.length) socket.join(`order_${orderId}`);
        } else if (role === 'delivery_partner') {
          const [rows] = await pool.query(
            `SELECT da.id FROM delivery_assignments da
             JOIN delivery_partners dp ON da.delivery_partner_id = dp.id
             WHERE da.order_id = ? AND dp.user_id = ?`,
            [orderId, userId]
          );
          if (rows.length) socket.join(`order_${orderId}`);
        }
      } catch (err) {
        console.error('Socket join_order_room error:', err.message);
      }
    });

    socket.on('leave_order_room', (orderId) => {
      socket.leave(`order_${orderId}`);
    });
  });
};

module.exports = initSocket;
