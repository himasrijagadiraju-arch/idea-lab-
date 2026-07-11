const express = require('express');
const router = express.Router();
const { getAllMaterials, addMaterial, updateMaterial, deleteMaterial } = require('../controllers/materialController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/', getAllMaterials); // Public
router.post('/', protect, requireRole('lab_incharge'), addMaterial);
router.put('/:id', protect, requireRole('lab_incharge'), updateMaterial);
router.delete('/:id', protect, requireRole('lab_incharge'), deleteMaterial);

module.exports = router;
