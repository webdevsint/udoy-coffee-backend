const express = require('express');
const router = express.Router();
const { login, register, verify } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.post('/login', login);

// Protected routes
router.post('/register', authenticateToken, register);
router.get('/verify', authenticateToken, verify);

module.exports = router;
