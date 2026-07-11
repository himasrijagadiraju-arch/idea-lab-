const mongoose = require('../db/localMongoose');

const materialSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  unit: { type: String, default: 'pcs', trim: true },
  totalQuantity: { type: Number, required: true, min: 0 },
  availableQuantity: { type: Number, required: true, min: 0 },
  threshold: { type: Number, default: 5 }, // Low stock alert threshold
  description: { type: String, trim: true }
}, { timestamps: true });

// Virtual: isLowStock
materialSchema.virtual('isLowStock').get(function () {
  return this.availableQuantity <= this.threshold;
});

materialSchema.set('toJSON', { virtuals: true });
materialSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Material', materialSchema);
