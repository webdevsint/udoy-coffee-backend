const db = require('../config/database');

// Get all coffee grinders (public)
const getAllCoffeeGrinders = (req, res) => {
  const isActive = req.query.is_active !== undefined ? req.query.is_active : '1';
  
  const query = isActive !== 'all' 
    ? 'SELECT * FROM coffee_grinders WHERE is_active = ? ORDER BY created_at DESC'
    : 'SELECT * FROM coffee_grinders ORDER BY created_at DESC';
  
  const params = isActive !== 'all' ? [isActive] : [];

  db.all(query, params, (err, grinders) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    const grindersWithColors = [];
    let processed = 0;

    if (grinders.length === 0) {
      return res.json({ success: true, data: [] });
    }

    grinders.forEach(grinder => {
      db.all(
        'SELECT id, color_name, image_url FROM coffee_grinder_colors WHERE grinder_id = ?',
        [grinder.id],
        (err, colors) => {
          if (!err) {
            grindersWithColors.push({ ...grinder, colors: colors || [] });
          }
          processed++;
          
          if (processed === grinders.length) {
            res.json({ success: true, data: grindersWithColors });
          }
        }
      );
    });
  });
};

// Get single coffee grinder
const getCoffeeGrinder = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM coffee_grinders WHERE id = ?', [id], (err, grinder) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!grinder) {
      return res.status(404).json({ success: false, error: 'Coffee grinder not found' });
    }

    db.all(
      'SELECT id, color_name, image_url FROM coffee_grinder_colors WHERE grinder_id = ?',
      [id],
      (err, colors) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.json({ success: true, data: { ...grinder, colors: colors || [] } });
      }
    );
  });
};

// Create coffee grinder (admin)
const createCoffeeGrinder = (req, res) => {
  const { sku, name, description, price, warranty, stock_number, colors } = req.body;

  if (!sku || !name || !price) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  const query = `
    INSERT INTO coffee_grinders 
    (sku, name, description, price, warranty, stock_number)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.run(query, [sku, name, description, price, warranty, stock_number || 0], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    const grinderId = this.lastID;

    if (colors && colors.length > 0) {
      const colorQuery = 'INSERT INTO coffee_grinder_colors (grinder_id, color_name, image_url) VALUES (?, ?, ?)';
      let inserted = 0;

      colors.forEach(color => {
        db.run(colorQuery, [grinderId, color.color_name, color.image_url], (err) => {
          if (err) console.error('Error inserting color:', err);
          inserted++;

          if (inserted === colors.length) {
            getCoffeeGrinder({ params: { id: grinderId } }, res);
          }
        });
      });
    } else {
      db.get('SELECT * FROM coffee_grinders WHERE id = ?', [grinderId], (err, row) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.status(201).json({ success: true, data: { ...row, colors: [] } });
      });
    }
  });
};

// Update coffee grinder (admin)
const updateCoffeeGrinder = (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['sku', 'name', 'description', 'price', 'warranty', 'stock_number', 'is_active'];
  const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fields.length === 0 && !updates.colors) {
    return res.status(400).json({ success: false, error: 'No valid fields to update' });
  }

  const updateGrinderFields = () => {
    if (fields.length === 0) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const setClause = fields.map(field => `${field} = ?`).join(', ');
      const values = fields.map(field => updates[field]);
      values.push(id);

      const query = `UPDATE coffee_grinders SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  const updateColors = () => {
    if (!updates.colors) return Promise.resolve();

    return new Promise((resolve, reject) => {
      db.run('DELETE FROM coffee_grinder_colors WHERE grinder_id = ?', [id], (err) => {
        if (err) return reject(err);

        if (updates.colors.length === 0) return resolve();

        let inserted = 0;
        updates.colors.forEach(color => {
          db.run(
            'INSERT INTO coffee_grinder_colors (grinder_id, color_name, image_url) VALUES (?, ?, ?)',
            [id, color.color_name, color.image_url],
            (err) => {
              if (err) return reject(err);
              inserted++;
              if (inserted === updates.colors.length) resolve();
            }
          );
        });
      });
    });
  };

  updateGrinderFields()
    .then(() => updateColors())
    .then(() => {
      getCoffeeGrinder({ params: { id } }, res);
    })
    .catch(err => {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      res.status(500).json({ success: false, error: 'Database error' });
    });
};

// Delete coffee grinder (admin)
const deleteCoffeeGrinder = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM coffee_grinders WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Coffee grinder not found' });
    }
    res.json({ success: true, message: 'Coffee grinder deleted successfully' });
  });
};

module.exports = {
  getAllCoffeeGrinders,
  getCoffeeGrinder,
  createCoffeeGrinder,
  updateCoffeeGrinder,
  deleteCoffeeGrinder
};
