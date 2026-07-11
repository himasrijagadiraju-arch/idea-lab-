const express = require('express');
const router = express.Router();
const {
  createRequest, getRequests, coordinatorAction,
  inchargeAction, returnMaterial, getStats
} = require('../controllers/requestController');
const { protect, requireRole } = require('../middleware/auth');

router.post('/', createRequest);  // Public — student submission
router.get('/', protect, getRequests);
router.get('/stats', protect, getStats);
router.put('/:id/coordinator-action', protect, requireRole('coordinator'), coordinatorAction);
router.put('/:id/incharge-action', protect, requireRole('lab_incharge'), inchargeAction);
router.put('/:id/return', protect, requireRole('lab_incharge'), returnMaterial);

module.exports = router;
