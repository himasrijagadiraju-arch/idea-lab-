const mongoose = require('../db/localMongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['info', 'success', 'warning', 'error'], 
    default: 'info' 
  },
  action: { type: String }, // e.g., 'REQUEST_CREATED', 'APPROVED_BY_COORD', 'ISSUED', 'RETURNED'
  sender: { type: String }, // Name of the person who did the action
  recipientRole: { type: String }, // Who should see this (e.g., 'coordinator', 'incharge', 'student')
  relatedId: { type: mongoose.Schema.Types.ObjectId, refPath: 'relatedModel' },
  relatedModel: { type: String, enum: ['MaterialRequest', 'Material'] },
  isRead: { type: Boolean, default: false },
  metadata: { type: Object } // Any extra data like quantity changed, etc.
}, { timestamps: true });

// We'll use a collection name that sounds like a general log
module.exports = mongoose.model('Notification', notificationSchema, 'activities');
