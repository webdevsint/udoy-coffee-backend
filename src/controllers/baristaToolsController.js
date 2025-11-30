const db = require('../config/database');

// Get all barista tools (public)
const getAllBaristaTools = (req, res) => {
  const isActive = req.query.is_active !== undefined ? req.query.is_active : '1';
  
  const query = isActive !== 'all' 
    ? 'SELECT * FROM barista_tools WHERE is_active = ? ORDER BY created_at DESC'
    : 'SELECT * FROM barista_tools ORDER BY created_at DESC';
  
  const params = isActive !== 'all' ? [isActive] : [];

  db.all(query, params, (err, tools) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    const toolsWithColors = [];
    let processed = 0;

    if (tools.length === 0) {
      return res.json({ success: true, data: [] });
    }

    tools.forEach(tool => {
      db.all(
        'SELECT id, color_name, image_url FROM barista_tool_colors WHERE tool_id = ?',
        [tool.id],
        (err, colors) => {
          if (!err) {
            toolsWithColors.push({ ...tool, colors: colors || [] });
          }
          processed++;
          
          if (processed === tools.length) {
            res.json({ success: true, data: toolsWithColors });
          }
        }
      );
    });
  });
};

// Get single barista tool
const getBaristaTool = (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM barista_tools WHERE id = ?', [id], (err, tool) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (!tool) {
      return res.status(404).json({ success: false, error: 'Barista tool not found' });
    }

    db.all(
      'SELECT id, color_name, image_url FROM barista_tool_colors WHERE tool_id = ?',
      [id],
      (err, colors) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.json({ success: true, data: { ...tool, colors: colors || [] } });
      }
    );
  });
};

// Create barista tool (admin)
const createBaristaTool = (req, res) => {
  const { sku, name, description, price, stock_number, colors } = req.body;

  if (!sku || !name || !price) {
    return res.status(400).json({ success: false, error: 'Required fields missing' });
  }

  const query = `
    INSERT INTO barista_tools 
    (sku, name, description, price, stock_number)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(query, [sku, name, description, price, stock_number || 0], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      return res.status(500).json({ success: false, error: 'Database error' });
    }

    const toolId = this.lastID;

    // Insert colors if provided
    if (colors && colors.length > 0) {
      const colorQuery = 'INSERT INTO barista_tool_colors (tool_id, color_name, image_url) VALUES (?, ?, ?)';
      let inserted = 0;

      colors.forEach(color => {
        db.run(colorQuery, [toolId, color.color_name, color.image_url], (err) => {
          if (err) console.error('Error inserting color:', err);
          inserted++;

          if (inserted === colors.length) {
            getBaristaTool({ params: { id: toolId } }, res);
          }
        });
      });
    } else {
      db.get('SELECT * FROM barista_tools WHERE id = ?', [toolId], (err, row) => {
        if (err) {
          return res.status(500).json({ success: false, error: 'Database error' });
        }
        res.status(201).json({ success: true, data: { ...row, colors: [] } });
      });
    }
  });
};

// Update barista tool (admin)
const updateBaristaTool = (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['sku', 'name', 'description', 'price', 'stock_number', 'is_active'];
  const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fields.length === 0 && !updates.colors) {
    return res.status(400).json({ success: false, error: 'No valid fields to update' });
  }

  const updateToolFields = () => {
    if (fields.length === 0) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const setClause = fields.map(field => `${field} = ?`).join(', ');
      const values = fields.map(field => updates[field]);
      values.push(id);

      const query = `UPDATE barista_tools SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  const updateColors = () => {
    if (!updates.colors) return Promise.resolve();

    return new Promise((resolve, reject) => {
      db.run('DELETE FROM barista_tool_colors WHERE tool_id = ?', [id], (err) => {
        if (err) return reject(err);

        if (updates.colors.length === 0) return resolve();

        let inserted = 0;
        updates.colors.forEach(color => {
          db.run(
            'INSERT INTO barista_tool_colors (tool_id, color_name, image_url) VALUES (?, ?, ?)',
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

  updateToolFields()
    .then(() => updateColors())
    .then(() => {
      getBaristaTool({ params: { id } }, res);
    })
    .catch(err => {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ success: false, error: 'SKU already exists' });
      }
      res.status(500).json({ success: false, error: 'Database error' });
    });
};

// Delete barista tool (admin)
const deleteBaristaTool = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM barista_tools WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Barista tool not found' });
    }
    res.json({ success: true, message: 'Barista tool deleted successfully' });
  });
};

module.exports = {
  getAllBaristaTools,
  getBaristaTool,
  createBaristaTool,
  updateBaristaTool,
  deleteBaristaTool
};
