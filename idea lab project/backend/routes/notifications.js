const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

// All activity/notification routes
router.get('/', notificationController.getNotifications);
router.put('/:id/read', notificationController.markAsRead);

module.exports = router;
