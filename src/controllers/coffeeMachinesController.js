const db = require('../config/database');

// Get all coffee machines (public)
const getAllCoffeeMachines = (req, res) => {
  const isActive = req.query.is_active !== undefined ? req.query.is_active : '1';
  
  const query = isActive !== 'all' 
    ? 'SELECT * FROM coffee_machines WHERE is_active = ? ORDER BY created_at DESC'
    : 'SELECT * FROM coffee_machines ORDER BY created_at DESC';
  
  const params = isActive !== 'all' ? [isActive] : [];

  db.all(query, params, (err, machines) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    const machinesWithColors = [];
    let processed = 0;

    if (machines.length === 0) {
      return res.json({ success: true, data: [] });
    }

    machines.forEach(machine => {
      db.all(
        'SELECT id, color_name, image_url FROM coffee_machine_colors WHERE machine_id = ?',
        [machine.id],
        (err, colors) => {
          if (!err) {
            machinesWithColors.push({ ...machine, colors: colors || [] });
          }
          processed++;
          
          if (processed === machines.length) {
            res.json({ success: true, data: machinesWithColors });
          }
        }
      );
    });
  });
};

// Get single coffee machine
const getCoffeeMachine = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM coffee_machines WHERE id = ?', [id], (err, machine) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!machine) {
      return res.status(404).json({ success: false, error: 'Coffee machine not found' });
    }

    db.all(
      'SELECT id, color_name, image_url FROM coffee_machine_colors WHERE machine_id = ?',
      [id],
      (err, colors) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.json({ success: true, data: { ...machine, colors: colors || [] } });
      }
    );
  });
};

// Create coffee machine (admin)
const createCoffeeMachine = (req, res) => {
  const { sku, name, description, price, warranty, stock_number, colors } = req.body;

  if (!sku || !name || !price) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  const query = `
    INSERT INTO coffee_machines 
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

    const machineId = this.lastID;

    if (colors && colors.length > 0) {
      const colorQuery = 'INSERT INTO coffee_machine_colors (machine_id, color_name, image_url) VALUES (?, ?, ?)';
      let inserted = 0;

      colors.forEach(color => {
        db.run(colorQuery, [machineId, color.color_name, color.image_url], (err) => {
          if (err) console.error('Error inserting color:', err);
          inserted++;

          if (inserted === colors.length) {
            getCoffeeMachine({ params: { id: machineId } }, res);
          }
        });
      });
    } else {
      db.get('SELECT * FROM coffee_machines WHERE id = ?', [machineId], (err, row) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.status(201).json({ success: true, data: { ...row, colors: [] } });
      });
    }
  });
};

// Update coffee machine (admin)
const updateCoffeeMachine = (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['sku', 'name', 'description', 'price', 'warranty', 'stock_number', 'is_active'];
  const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fields.length === 0 && !updates.colors) {
    return res.status(400).json({ success: false, error: 'No valid fields to update' });
  }

  const updateMachineFields = () => {
    if (fields.length === 0) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const setClause = fields.map(field => `${field} = ?`).join(', ');
      const values = fields.map(field => updates[field]);
      values.push(id);

      const query = `UPDATE coffee_machines SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  const updateColors = () => {
    if (!updates.colors) return Promise.resolve();

    return new Promise((resolve, reject) => {
      db.run('DELETE FROM coffee_machine_colors WHERE machine_id = ?', [id], (err) => {
        if (err) return reject(err);

        if (updates.colors.length === 0) return resolve();

        let inserted = 0;
        updates.colors.forEach(color => {
          db.run(
            'INSERT INTO coffee_machine_colors (machine_id, color_name, image_url) VALUES (?, ?, ?)',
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

  updateMachineFields()
    .then(() => updateColors())
    .then(() => {
      getCoffeeMachine({ params: { id } }, res);
    })
    .catch(err => {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      res.status(500).json({ success: false, error: 'Database error' });
    });
};

// Delete coffee machine (admin)
const deleteCoffeeMachine = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM coffee_machines WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Coffee machine not found' });
    }
    res.json({ success: true, message: 'Coffee machine deleted successfully' });
  });
};

module.exports = {
  getAllCoffeeMachines,
  getCoffeeMachine,
  createCoffeeMachine,
  updateCoffeeMachine,
  deleteCoffeeMachine
};
