const express = require('express');
const router = express.Router();
const {
  getAllBaristaTools,
  getBaristaTool,
  createBaristaTool,
  updateBaristaTool,
  deleteBaristaTool
} = require('../controllers/baristaToolsController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/', getAllBaristaTools);
router.get('/:id', getBaristaTool);

// Admin routes
router.post('/', authenticateToken, createBaristaTool);
router.put('/:id', authenticateToken, updateBaristaTool);
router.delete('/:id', authenticateToken, deleteBaristaTool);

module.exports = router;
