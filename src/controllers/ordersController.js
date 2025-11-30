const db = require('../config/database');
const generateOrderNumber = require('../utils/generateOrderNumber');

// Create order (public)
const createOrder = (req, res) => {
  const {
    customer_name,
    customer_email,
    customer_phone,
    shipping_address,
    city,
    postal_code,
    items,
    notes
  } = req.body;

  if (!customer_name || !customer_email || !customer_phone || !shipping_address || !city || !items || items.length === 0) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  // Calculate total amount
  const total_amount = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
  const order_number = generateOrderNumber();

  const orderQuery = `
    INSERT INTO orders 
    (order_number, customer_name, customer_email, customer_phone, shipping_address, city, postal_code, total_amount, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    orderQuery,
    [order_number, customer_name, customer_email, customer_phone, shipping_address, city, postal_code, total_amount, notes],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, error: 'Database error' });
      }

      const orderId = this.lastID;

      // Insert order items
      const itemQuery = `
        INSERT INTO order_items 
        (order_id, product_type, product_id, product_name, variant_info, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;

      let inserted = 0;
      items.forEach(item => {
        const subtotal = item.unit_price * item.quantity;
        db.run(
          itemQuery,
          [orderId, item.product_type, item.product_id, item.product_name, item.variant_info, item.quantity, item.unit_price, subtotal],
          (err) => {
            if (err) console.error('Error inserting order item:', err);
            inserted++;

            if (inserted === items.length) {
              res.status(201).json({
                success: true,
                order_number,
                order_id: orderId,
                message: 'Order created successfully'
              });
            }
          }
        );
      });
    }
  );
};

// Get all orders (admin)
const getAllOrders = (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM orders';
  let countQuery = 'SELECT COUNT(*) as total FROM orders';
  const params = [];
  const countParams = [];

  if (status) {
    query += ' WHERE status = ?';
    countQuery += ' WHERE status = ?';
    params.push(status);
    countParams.push(status);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  db.get(countQuery, countParams, (err, countRow) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    db.all(query, params, (err, orders) => {
      if (err) {
        return res.status(500).json({ success: false, error: 'Database error' });
      }

      res.json({
        success: true,
        data: orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countRow.total,
          totalPages: Math.ceil(countRow.total / limit)
        }
      });
    });
  });
};

// Get single order (admin)
const getOrder = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM orders WHERE id = ?', [id], (err, order) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    db.all('SELECT * FROM order_items WHERE order_id = ?', [id], (err, items) => {
      if (err) {
        return res.status(500).json({ success: false, error: 'Database error' });
      }
      res.json({ success: true, data: { ...order, items } });
    });
  });
};

// Update order status (admin)
const updateOrderStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid status' });
  }

  db.run(
    'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, id],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      db.get('SELECT * FROM orders WHERE id = ?', [id], (err, order) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.json({ success: true, data: order });
      });
    }
  );
};

// Get order statistics (admin dashboard)
const getOrderStats = (req, res) => {
  const queries = {
    totalOrders: 'SELECT COUNT(*) as count FROM orders',
    pendingOrders: "SELECT COUNT(*) as count FROM orders WHERE status = 'pending'",
    totalRevenue: 'SELECT SUM(total_amount) as total FROM orders WHERE status != \'cancelled\'',
    recentOrders: 'SELECT * FROM orders ORDER BY created_at DESC LIMIT 10'
  };

  const stats = {};

  db.get(queries.totalOrders, (err, row) => {
    if (err) return res.status(500).json({ success: false, error: 'Database error' });
    stats.total_orders = row.count;

    db.get(queries.pendingOrders, (err, row) => {
      if (err) return res.status(500).json({ success: false, error: 'Database error' });
      stats.pending_orders = row.count;

      db.get(queries.totalRevenue, (err, row) => {
        if (err) return res.status(500).json({ success: false, error: 'Database error' });
        stats.total_revenue = row.total || 0;

        db.all(queries.recentOrders, (err, rows) => {
          if (err) return res.status(500).json({ success: false, error: 'Database error' });
          stats.recent_orders = rows;

          res.json({ success: true, data: stats });
        });
      });
    });
  });
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrder,
  updateOrderStatus,
  getOrderStats
};
