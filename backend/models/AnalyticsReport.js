const mongoose = require('mongoose');

const analyticsReportSchema = new mongoose.Schema({
  reportDate: {
    type: Date,
    required: true
  },
  dateRange: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  metrics: {
    totalRevenue: {
      type: Number,
      default: 0
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    avgOrderValue: {
      type: Number,
      default: 0
    },
    totalCustomers: {
      type: Number,
      default: 0
    }
  },
  topProducts: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    },
    productName: String,
    totalSales: Number,
    revenue: Number
  }],
  topCustomers: [{
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer'
    },
    customerName: String,
    totalOrders: Number,
    totalRevenue: Number
  }],
  regionStats: [{
    region: String,
    totalRevenue: Number,
    totalOrders: Number,
    customerCount: Number
  }],
  categoryStats: [{
    category: String,
    totalRevenue: Number,
    totalOrders: Number,
    averagePrice: Number
  }]
}, {
  timestamps: true
});

analyticsReportSchema.index({ reportDate: 1 });
analyticsReportSchema.index({ 'dateRange.startDate': 1, 'dateRange.endDate': 1 });

module.exports = mongoose.model('AnalyticsReport', analyticsReportSchema);