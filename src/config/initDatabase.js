const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, '../../database.sqlite');
const db = new sqlite3.Database(dbPath);

const initDatabase = () => {
  db.serialize(() => {
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Admin Users Table
    db.run(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Coffee Beans Table
    db.run(`
      CREATE TABLE IF NOT EXISTS coffee_beans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        image_url TEXT,
        description TEXT,
        origin TEXT,
        notes TEXT,
        roast TEXT CHECK(roast IN ('light medium', 'medium dark', 'dark')),
        grind_size TEXT CHECK(grind_size IN ('whole bean', 'espresso', 'aeropress', 'cold brew', 'drip machine', 'moka pot', 'french press', 'pour over v60')),
        price_250g REAL NOT NULL,
        price_500g REAL NOT NULL,
        stock_number INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Accessories Table
    db.run(`
      CREATE TABLE IF NOT EXISTS accessories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        image_url TEXT,
        description TEXT,
        warranty TEXT,
        has_options BOOLEAN DEFAULT 0,
        stock_number INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Accessory Options Table
    db.run(`
      CREATE TABLE IF NOT EXISTS accessory_options (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        accessory_id INTEGER NOT NULL,
        option_name TEXT NOT NULL,
        price REAL NOT NULL,
        FOREIGN KEY (accessory_id) REFERENCES accessories(id) ON DELETE CASCADE
      )
    `);

    // Barista Tools Table
    db.run(`
      CREATE TABLE IF NOT EXISTS barista_tools (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        stock_number INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Barista Tool Colors Table
    db.run(`
      CREATE TABLE IF NOT EXISTS barista_tool_colors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tool_id INTEGER NOT NULL,
        color_name TEXT NOT NULL,
        image_url TEXT NOT NULL,
        FOREIGN KEY (tool_id) REFERENCES barista_tools(id) ON DELETE CASCADE
      )
    `);

    // Coffee Machines Table
    db.run(`
      CREATE TABLE IF NOT EXISTS coffee_machines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        warranty TEXT,
        stock_number INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Coffee Machine Colors Table
    db.run(`
      CREATE TABLE IF NOT EXISTS coffee_machine_colors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        machine_id INTEGER NOT NULL,
        color_name TEXT NOT NULL,
        image_url TEXT NOT NULL,
        FOREIGN KEY (machine_id) REFERENCES coffee_machines(id) ON DELETE CASCADE
      )
    `);

    // Coffee Grinders Table
    db.run(`
      CREATE TABLE IF NOT EXISTS coffee_grinders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        warranty TEXT,
        stock_number INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Coffee Grinder Colors Table
    db.run(`
      CREATE TABLE IF NOT EXISTS coffee_grinder_colors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        grinder_id INTEGER NOT NULL,
        color_name TEXT NOT NULL,
        image_url TEXT NOT NULL,
        FOREIGN KEY (grinder_id) REFERENCES coffee_grinders(id) ON DELETE CASCADE
      )
    `);

    // Orders Table
    db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        city TEXT NOT NULL,
        postal_code TEXT,
        total_amount REAL NOT NULL,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
        payment_method TEXT DEFAULT 'cash_on_delivery',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Order Items Table
    db.run(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_type TEXT NOT NULL CHECK(product_type IN ('coffee_bean', 'accessory', 'barista_tool')),
        product_id INTEGER NOT NULL,
        product_name TEXT NOT NULL,
        variant_info TEXT,
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        subtotal REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      )
    `, (err) => {
      if (err) {
        console.error('Error creating tables:', err.message);
      } else {
        console.log('All tables created successfully');
        
        // Create default admin user
        const defaultEmail = 'admin@coffee.com';
        const defaultPassword = 'admin123';
        const defaultUsername = 'admin';

        db.get('SELECT * FROM admin_users WHERE email = ?', [defaultEmail], (err, row) => {
          if (!row) {
            bcrypt.hash(defaultPassword, 10, (err, hash) => {
              if (err) {
                console.error('Error hashing password:', err);
                return;
              }

              db.run(
                'INSERT INTO admin_users (username, email, password_hash) VALUES (?, ?, ?)',
                [defaultUsername, defaultEmail, hash],
                (err) => {
                  if (err) {
                    console.error('Error creating default admin:', err);
                  } else {
                    console.log('\n=================================');
                    console.log('Default admin user created:');
                    console.log('Email:', defaultEmail);
                    console.log('Password:', defaultPassword);
                    console.log('=================================\n');
                  }
                  db.close();
                }
              );
            });
          } else {
            console.log('Database initialized. Admin user already exists.');
            db.close();
          }
        });
      }
    });
  });
};

initDatabase();
