const express = require('express');
const router = express.Router();
const {
  getAllCoffeeGrinders,
  getCoffeeGrinder,
  createCoffeeGrinder,
  updateCoffeeGrinder,
  deleteCoffeeGrinder
} = require('../controllers/coffeeGrindersController');
const { authenticateToken } = require('../middleware/auth');

// Public routes (display only, not for ecommerce)
router.get('/', getAllCoffeeGrinders);
router.get('/:id', getCoffeeGrinder);

// Admin routes
router.post('/', authenticateToken, createCoffeeGrinder);
router.put('/:id', authenticateToken, updateCoffeeGrinder);
router.delete('/:id', authenticateToken, deleteCoffeeGrinder);

module.exports = router;
