const pool = require('../config/db');

exports.getCart = async (req, res, next) => {
  try {
    const [carts] = await pool.query('SELECT id, store_id FROM carts WHERE user_id = ?', [req.user.id]);
    if (!carts.length) {
      return res.json({ success: true, cart: { store_id: null, items: [], subtotal: 0 } });
    }
    const cart = carts[0];
    const [items] = await pool.query(
      `SELECT ci.id, ci.store_product_id, ci.quantity,
              sp.price, sp.discount_price, sp.stock_quantity, sp.store_id,
              p.id AS product_id, p.name, p.unit, p.image_url,
              gs.name AS store_name
       FROM cart_items ci
       JOIN store_products sp ON ci.store_product_id = sp.id
       JOIN products p ON sp.product_id = p.id
       JOIN grocery_stores gs ON sp.store_id = gs.id
       WHERE ci.cart_id = ?`,
      [cart.id]
    );

    const subtotal = items.reduce((sum, item) => {
      const unitPrice = Number(item.discount_price ?? item.price);
      return sum + unitPrice * item.quantity;
    }, 0);

    res.json({ success: true, cart: { id: cart.id, store_id: cart.store_id, items, subtotal } });
  } catch (err) {
    next(err);
  }
};

exports.addToCart = async (req, res, next) => {
  const { store_product_id, quantity = 1 } = req.body;
  if (!store_product_id || quantity < 1) {
    return res.status(400).json({ success: false, message: 'Valid store_product_id and quantity required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [spRows] = await conn.query(
      'SELECT id, store_id, stock_quantity, is_available FROM store_products WHERE id = ?',
      [store_product_id]
    );
    if (!spRows.length || !spRows[0].is_available) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Product not available' });
    }
    const sp = spRows[0];
    if (sp.stock_quantity < quantity) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Insufficient stock' });
    }

    let [carts] = await conn.query('SELECT id, store_id FROM carts WHERE user_id = ?', [req.user.id]);
    let cartId;
    if (!carts.length) {
      const [resCart] = await conn.query('INSERT INTO carts (user_id, store_id) VALUES (?, ?)', [
        req.user.id,
        sp.store_id,
      ]);
      cartId = resCart.insertId;
    } else {
      cartId = carts[0].id;
      if (carts[0].store_id && carts[0].store_id !== sp.store_id) {
        // Clear previous store items when switching stores (one store per order)
        await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
      }
      await conn.query('UPDATE carts SET store_id = ? WHERE id = ?', [sp.store_id, cartId]);
    }

    await conn.query(
      `INSERT INTO cart_items (cart_id, store_product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), ?)`,
      [cartId, store_product_id, quantity, sp.stock_quantity]
    );

    await conn.commit();
    res.json({ success: true, message: 'Item added to cart' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

exports.updateCartItem = async (req, res, next) => {
  const { quantity } = req.body;
  const { itemId } = req.params;
  try {
    if (quantity <= 0) {
      await pool.query(
        'DELETE ci FROM cart_items ci JOIN carts c ON ci.cart_id = c.id WHERE ci.id = ? AND c.user_id = ?',
        [itemId, req.user.id]
      );
      return res.json({ success: true, message: 'Item removed from cart' });
    }
    await pool.query(
      'UPDATE cart_items ci JOIN carts c ON ci.cart_id = c.id SET ci.quantity = ? WHERE ci.id = ? AND c.user_id = ?',
      [quantity, itemId, req.user.id]
    );
    res.json({ success: true, message: 'Cart updated' });
  } catch (err) {
    next(err);
  }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    await pool.query(
      'DELETE ci FROM cart_items ci JOIN carts c ON ci.cart_id = c.id WHERE ci.id = ? AND c.user_id = ?',
      [req.params.itemId, req.user.id]
    );
    res.json({ success: true, message: 'Item removed' });
  } catch (err) {
    next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    await pool.query(
      'DELETE ci FROM cart_items ci JOIN carts c ON ci.cart_id = c.id WHERE c.user_id = ?',
      [req.user.id]
    );
    await pool.query('UPDATE carts SET store_id = NULL WHERE user_id = ?', [req.user.id]);
    res.json({ success: true, message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
};
