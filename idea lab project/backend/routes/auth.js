const express = require('express');
const router = express.Router();
const { login, getMe, getUsers, createUser, deleteUser } = require('../controllers/authController');
const { protect, requireRole } = require('../middleware/auth');

router.post('/login', login);
router.get('/me', protect, getMe);

// User management — coordinator only
router.get('/users', protect, requireRole('coordinator'), getUsers);
router.post('/users', protect, requireRole('coordinator'), createUser);
router.delete('/users/:id', protect, requireRole('coordinator'), deleteUser);

module.exports = router;
