const express = require('express');
const router = express.Router();
const {
  getAllCoffeeBeans,
  getCoffeeBean,
  createCoffeeBean,
  updateCoffeeBean,
  deleteCoffeeBean
} = require('../controllers/coffeeBeansController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/', getAllCoffeeBeans);
router.get('/:id', getCoffeeBean);

// Admin routes
router.post('/', authenticateToken, createCoffeeBean);
router.put('/:id', authenticateToken, updateCoffeeBean);
router.delete('/:id', authenticateToken, deleteCoffeeBean);

module.exports = router;
