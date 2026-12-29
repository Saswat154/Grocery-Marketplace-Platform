const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const pool = require('../config/db');

const signToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET || 'freshmart_dev_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

exports.register = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, email, phone, password, role = 'customer', vehicle_type, vehicle_number, license_number } = req.body;
  const allowedRoles = ['customer', 'delivery_partner'];
  const targetRole = allowedRoles.includes(role) ? role : 'customer';

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, phone, passwordHash, targetRole]
    );
    const userId = userResult.insertId;

    if (targetRole === 'customer') {
      await conn.query('INSERT INTO customers (user_id) VALUES (?)', [userId]);
    } else if (targetRole === 'delivery_partner') {
      await conn.query(
        'INSERT INTO delivery_partners (user_id, vehicle_type, vehicle_number, license_number, approval_status) VALUES (?, ?, ?, ?, ?)',
        [userId, vehicle_type || 'motorcycle', vehicle_number || 'PENDING', license_number || 'PENDING', 'pending']
      );
    }

    await conn.commit();

    const token = signToken({ id: userId, role: targetRole });
    res.status(201).json({
      success: true,
      token,
      user: { id: userId, name, email, phone, role: targetRole },
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.login = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, password_hash, role, avatar_url, is_active FROM users WHERE email = ?',
      [email]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    let extra = {};
    if (user.role === 'store_manager') {
      const [sm] = await pool.query('SELECT store_id FROM store_managers WHERE user_id = ?', [user.id]);
      extra.store_id = sm.length ? sm[0].store_id : null;
    } else if (user.role === 'delivery_partner') {
      const [dp] = await pool.query('SELECT id, approval_status, is_online FROM delivery_partners WHERE user_id = ?', [user.id]);
      extra.delivery_partner = dp.length ? dp[0] : null;
    }

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar_url: user.avatar_url,
        ...extra,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};
