const db = require('../config/database');

// Get all coffee beans (public)
const getAllCoffeeBeans = (req, res) => {
  const isActive = req.query.is_active !== undefined ? req.query.is_active : '1';
  
  const query = isActive !== 'all' 
    ? 'SELECT * FROM coffee_beans WHERE is_active = ? ORDER BY created_at DESC'
    : 'SELECT * FROM coffee_beans ORDER BY created_at DESC';
  
  const params = isActive !== 'all' ? [isActive] : [];

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    res.json({ success: true, data: rows });
  });
};

// Get single coffee bean
const getCoffeeBean = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM coffee_beans WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!row) {
      return res.status(404).json({ success: false, error: 'Coffee bean not found' });
    }
    res.json({ success: true, data: row });
  });
};

// Create coffee bean (admin)
const createCoffeeBean = (req, res) => {
  const {
    sku, name, image_url, description, origin, notes,
    roast, grind_size, price_250g, price_500g, stock_number
  } = req.body;

  if (!sku || !name || !price_250g || !price_500g) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  const query = `
    INSERT INTO coffee_beans 
    (sku, name, image_url, description, origin, notes, roast, grind_size, price_250g, price_500g, stock_number)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    query,
    [sku, name, image_url, description, origin, notes, roast, grind_size, price_250g, price_500g, stock_number || 0],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ success: false, error: 'SKU already exists' });
        }
        return res.status(500).json({ success: false, error: 'Database error' });
      }

      db.get('SELECT * FROM coffee_beans WHERE id = ?', [this.lastID], (err, row) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.status(201).json({ success: true, data: row });
      });
    }
  );
};

// Update coffee bean (admin)
const updateCoffeeBean = (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = [
    'sku', 'name', 'image_url', 'description', 'origin', 'notes',
    'roast', 'grind_size', 'price_250g', 'price_500g', 'stock_number', 'is_active'
  ];

  const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fields.length === 0) {
    return res.status(400).json({ success: false, error: 'No valid fields to update' });
  }

  const setClause = fields.map(field => `${field} = ?`).join(', ');
  const values = fields.map(field => updates[field]);
  values.push(id);

  const query = `UPDATE coffee_beans SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

  db.run(query, values, function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Coffee bean not found' });
    }

    db.get('SELECT * FROM coffee_beans WHERE id = ?', [id], (err, row) => {
      if (err) {
        return res.status(500).json({ success: false, error: 'Database error' });
      }
      res.json({ success: true, data: row });
    });
  });
};

// Delete coffee bean (admin)
const deleteCoffeeBean = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM coffee_beans WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Coffee bean not found' });
    }
    res.json({ success: true, message: 'Coffee bean deleted successfully' });
  });
};

module.exports = {
  getAllCoffeeBeans,
  getCoffeeBean,
  createCoffeeBean,
  updateCoffeeBean,
  deleteCoffeeBean
};
