const express = require('express');
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getOrder,
  updateOrderStatus,
  getOrderStats
} = require('../controllers/ordersController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.post('/', createOrder);

// Admin routes
router.get('/', authenticateToken, getAllOrders);
router.get('/stats', authenticateToken, getOrderStats);
router.get('/:id', authenticateToken, getOrder);
router.patch('/:id/status', authenticateToken, updateOrderStatus);

module.exports = router;
