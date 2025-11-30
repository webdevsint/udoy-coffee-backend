require('dotenv').config();
const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const coffeeBeansRoutes = require('./routes/coffeeBeans');
const accessoriesRoutes = require('./routes/accessories');
const baristaToolsRoutes = require('./routes/baristaTools');
const coffeeMachinesRoutes = require('./routes/coffeeMachines');
const coffeeGrindersRoutes = require('./routes/coffeeGrinders');
const ordersRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/coffee-beans', coffeeBeansRoutes);
app.use('/api/accessories', accessoriesRoutes);
app.use('/api/barista-tools', baristaToolsRoutes);
app.use('/api/coffee-machines', coffeeMachinesRoutes);
app.use('/api/coffee-grinders', coffeeGrindersRoutes);
app.use('/api/orders', ordersRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running' });
});

// Error handler
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════╗
║   E-Commerce API Server                    ║
║   Server running on port ${PORT}              ║
║   Environment: ${process.env.NODE_ENV || 'development'}                 ║
╚════════════════════════════════════════════╝

API Base URL: http://localhost:${PORT}/api

Available Endpoints:
- POST   /api/auth/login
- POST   /api/auth/register (Admin)
- GET    /api/auth/verify (Admin)
- GET    /api/coffee-beans
- GET    /api/accessories
- GET    /api/barista-tools
- GET    /api/coffee-machines
- GET    /api/coffee-grinders
- POST   /api/orders
- GET    /api/orders (Admin)
- GET    /api/orders/stats (Admin)

Admin Panel: http://localhost:3000/admin
  `);
});

module.exports = app;