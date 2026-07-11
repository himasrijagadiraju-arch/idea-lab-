const Material = require('../models/Material');

// GET /api/materials — Public
exports.getAllMaterials = async (req, res) => {
  try {
    const materials = await Material.find().sort({ name: 1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/materials — Lab Incharge only
exports.addMaterial = async (req, res) => {
  const { name, unit, totalQuantity, threshold, description } = req.body;
  if (!name || totalQuantity === undefined)
    return res.status(400).json({ message: 'Name and total quantity are required' });

  try {
    const existing = await Material.findOne({ name: name.trim() });
    if (existing) return res.status(400).json({ message: 'Material already exists' });

    const material = await Material.create({
      name: name.trim(),
      unit: unit || 'pcs',
      totalQuantity,
      availableQuantity: totalQuantity,
      threshold: threshold || 5,
      description
    });
    res.status(201).json(material);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/materials/:id — Lab Incharge only
exports.updateMaterial = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ message: 'Material not found' });

    const { name, unit, totalQuantity, availableQuantity, threshold, description } = req.body;

    // Name collision check
    if (name !== undefined) {
      const trimmedName = name.trim();
      if (trimmedName !== material.name) {
        const existing = await Material.findOne({ name: trimmedName });
        if (existing) return res.status(400).json({ message: 'A material with this name already exists' });
        material.name = trimmedName;
      }
    }

    if (unit !== undefined) material.unit = unit;
    if (threshold !== undefined) material.threshold = Number(threshold);
    if (description !== undefined) material.description = description;

    // Synchronization logic
    if (totalQuantity !== undefined) {
      const newTotal = Number(totalQuantity);
      const diff = newTotal - material.totalQuantity;
      material.totalQuantity = newTotal;
      // Adjust available quantity by the same difference
      material.availableQuantity = Math.max(0, material.availableQuantity + diff);
    }

    // Manual override for available quantity (if provided)
    if (availableQuantity !== undefined) {
      const newAvailable = Number(availableQuantity);
      material.availableQuantity = Math.min(newAvailable, material.totalQuantity);
    }

    await material.save();
    res.json(material);
  } catch (err) {
    console.error('Update Error:', err);
    res.status(500).json({ message: 'Server error during update', error: err.message });
  }
};

// DELETE /api/materials/:id — Lab Incharge only
exports.deleteMaterial = async (req, res) => {
  try {
    const material = await Material.findByIdAndDelete(req.params.id);
    if (!material) return res.status(404).json({ message: 'Material not found' });
    res.json({ message: 'Material deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
