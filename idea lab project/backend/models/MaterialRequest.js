const mongoose = require('../db/localMongoose');

const requestedMaterialSchema = new mongoose.Schema({
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
  materialName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  isCustom: { type: Boolean, default: false }
}, { _id: false });

const materialRequestSchema = new mongoose.Schema({
  studentName: { type: String, required: true, trim: true },
  rollNumber: { type: String, required: true, trim: true },
  branch: { type: String, required: true, trim: true },
  projectTitle: { type: String, required: true, trim: true },
  projectDescription: { type: String, required: true, trim: true },
  materials: { type: [requestedMaterialSchema], required: true },
  expectedReturnDate: { type: Date, required: true },
  status: {
    type: String,
    enum: [
      'pending_coordinator',
      'approved_by_coordinator',
      'approved',
      'rejected_by_coordinator',
      'rejected',
      'returned'
    ],
    default: 'pending_coordinator'
  },
  coordinatorMessage: { type: String, trim: true },
  inchargeMessage: { type: String, trim: true },
  issueDate: { type: Date },
  returnDate: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('MaterialRequest', materialRequestSchema);
