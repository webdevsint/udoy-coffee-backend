const express = require('express');
const router = express.Router();
const {
  getAllAccessories,
  getAccessory,
  createAccessory,
  updateAccessory,
  deleteAccessory
} = require('../controllers/accessoriesController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/', getAllAccessories);
router.get('/:id', getAccessory);

// Admin routes
router.post('/', authenticateToken, createAccessory);
router.put('/:id', authenticateToken, updateAccessory);
router.delete('/:id', authenticateToken, deleteAccessory);

module.exports = router;
