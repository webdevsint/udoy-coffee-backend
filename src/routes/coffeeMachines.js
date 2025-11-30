const express = require('express');
const router = express.Router();
const {
  getAllCoffeeMachines,
  getCoffeeMachine,
  createCoffeeMachine,
  updateCoffeeMachine,
  deleteCoffeeMachine
} = require('../controllers/coffeeMachinesController');
const { authenticateToken } = require('../middleware/auth');

// Public routes (display only, not for ecommerce)
router.get('/', getAllCoffeeMachines);
router.get('/:id', getCoffeeMachine);

// Admin routes
router.post('/', authenticateToken, createCoffeeMachine);
router.put('/:id', authenticateToken, updateCoffeeMachine);
router.delete('/:id', authenticateToken, deleteCoffeeMachine);

module.exports = router;
