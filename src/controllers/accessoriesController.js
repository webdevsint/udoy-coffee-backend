const db = require('../config/database');

// Get all accessories (public)
const getAllAccessories = (req, res) => {
  const isActive = req.query.is_active !== undefined ? req.query.is_active : '1';
  
  const query = isActive !== 'all' 
    ? 'SELECT * FROM accessories WHERE is_active = ? ORDER BY created_at DESC'
    : 'SELECT * FROM accessories ORDER BY created_at DESC';
  
  const params = isActive !== 'all' ? [isActive] : [];

  db.all(query, params, (err, accessories) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    // Get options for each accessory
    const accessoriesWithOptions = [];
    let processed = 0;

    if (accessories.length === 0) {
      return res.json({ success: true, data: [] });
    }

    accessories.forEach(accessory => {
      db.all(
        'SELECT id, option_name, price FROM accessory_options WHERE accessory_id = ?',
        [accessory.id],
        (err, options) => {
          if (!err) {
            accessoriesWithOptions.push({ ...accessory, options: options || [] });
          }
          processed++;
          
          if (processed === accessories.length) {
            res.json({ success: true, data: accessoriesWithOptions });
          }
        }
      );
    });
  });
};

// Get single accessory
const getAccessory = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM accessories WHERE id = ?', [id], (err, accessory) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!accessory) {
      return res.status(404).json({ success: false, error: 'Accessory not found' });
    }

    db.all(
      'SELECT id, option_name, price FROM accessory_options WHERE accessory_id = ?',
      [id],
      (err, options) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.json({ success: true, data: { ...accessory, options: options || [] } });
      }
    );
  });
};

// Create accessory (admin)
const createAccessory = (req, res) => {
  const {
    sku, name, image_url, description, warranty,
    has_options, stock_number, options
  } = req.body;

  if (!sku || !name) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  const query = `
    INSERT INTO accessories 
    (sku, name, image_url, description, warranty, has_options, stock_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    query,
    [sku, name, image_url, description, warranty, has_options ? 1 : 0, stock_number || 0],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ success: false, error: 'SKU already exists' });
        }
        return res.status(500).json({ success: false, error: 'Database error' });
      }

      const accessoryId = this.lastID;

      // Insert options if provided
      if (has_options && options && options.length > 0) {
        const optionQuery = 'INSERT INTO accessory_options (accessory_id, option_name, price) VALUES (?, ?, ?)';
        let inserted = 0;

        options.forEach(option => {
          db.run(optionQuery, [accessoryId, option.option_name, option.price], (err) => {
            if (err) console.error('Error inserting option:', err);
            inserted++;

            if (inserted === options.length) {
              // Return complete accessory with options
              getAccessory({ params: { id: accessoryId } }, res);
            }
          });
        });
      } else {
        db.get('SELECT * FROM accessories WHERE id = ?', [accessoryId], (err, row) => {
          if (err) {
            return res.status(500).json({ success: false, error: 'Database error' });
          }
          res.status(201).json({ success: true, data: { ...row, options: [] } });
        });
      }
    }
  );
};

// Update accessory (admin)
const updateAccessory = (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['sku', 'name', 'image_url', 'description', 'warranty', 'has_options', 'stock_number', 'is_active'];
  const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fields.length === 0 && !updates.options) {
    return res.status(400).json({ success: false, error: 'No valid fields to update' });
  }

  const updateAccessoryFields = () => {
    if (fields.length === 0) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const setClause = fields.map(field => `${field} = ?`).join(', ');
      const values = fields.map(field => updates[field]);
      values.push(id);

      const query = `UPDATE accessories SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  const updateOptions = () => {
    if (!updates.options) return Promise.resolve();

    return new Promise((resolve, reject) => {
      // Delete existing options
      db.run('DELETE FROM accessory_options WHERE accessory_id = ?', [id], (err) => {
        if (err) return reject(err);

        // Insert new options
        if (updates.options.length === 0) return resolve();

        let inserted = 0;
        updates.options.forEach(option => {
          db.run(
            'INSERT INTO accessory_options (accessory_id, option_name, price) VALUES (?, ?, ?)',
            [id, option.option_name, option.price],
            (err) => {
              if (err) return reject(err);
              inserted++;
              if (inserted === updates.options.length) resolve();
            }
          );
        });
      });
    });
  };

  updateAccessoryFields()
    .then(() => updateOptions())
    .then(() => {
      getAccessory({ params: { id } }, res);
    })
    .catch(err => {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      res.status(500).json({ success: false, error: 'Database error' });
    });
};

// Delete accessory (admin)
const deleteAccessory = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM accessories WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Accessory not found' });
    }
    res.json({ success: true, message: 'Accessory deleted successfully' });
  });
};

module.exports = {
  getAllAccessories,
  getAccessory,
  createAccessory,
  updateAccessory,
  deleteAccessory
};
