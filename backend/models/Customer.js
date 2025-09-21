const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  region: {
    type: String,
    required: true,
    enum: ['North', 'South', 'East', 'West', 'Central']
  },
  type: {
    type: String,
    required: true,
    enum: ['Individual', 'Business', 'Enterprise']
  },
  registrationDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

customerSchema.index({ region: 1, type: 1 });
customerSchema.index({ registrationDate: 1 });

module.exports = mongoose.model('Customer', customerSchema);