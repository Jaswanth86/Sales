// controllers/analyticsController.js
const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const AnalyticsReport = require('../models/AnalyticsReport');
const moment = require('moment');

const analyticsController = {
  // Generate comprehensive analytics report
  generateReport: async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Start date and end date are required' });
      }

      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (start > end) {
        return res.status(400).json({ error: 'Start date cannot be after end date' });
      }

      // Aggregate total revenue and orders
      const revenueStats = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalRevenue' },
            totalOrders: { $sum: 1 },
            avgOrderValue: { $avg: '$totalRevenue' }
          }
        }
      ]);

      // Get unique customers count
      const customerCount = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        { $group: { _id: '$customerId' } },
        { $count: 'totalCustomers' }
      ]);

      // Top products by sales volume
      const topProducts = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $group: {
            _id: '$productId',
            totalSales: { $sum: '$quantity' },
            revenue: { $sum: '$totalRevenue' }
          }
        },
        { $sort: { totalSales: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'products',
            localField: '_id',
            foreignField: '_id',
            as: 'product'
          }
        },
        {
          $project: {
            productId: '$_id',
            productName: { $arrayElemAt: ['$product.name', 0] },
            totalSales: 1,
            revenue: 1
          }
        }
      ]);

      // Top customers by revenue
      const topCustomers = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $group: {
            _id: '$customerId',
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$totalRevenue' }
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'customers',
            localField: '_id',
            foreignField: '_id',
            as: 'customer'
          }
        },
        {
          $project: {
            customerId: '$_id',
            customerName: { $arrayElemAt: ['$customer.name', 0] },
            totalOrders: 1,
            totalRevenue: 1
          }
        }
      ]);

      // Region-wise statistics
      const regionStats = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $lookup: {
            from: 'customers',
            localField: 'customerId',
            foreignField: '_id',
            as: 'customer'
          }
        },
        {
          $group: {
            _id: { $arrayElemAt: ['$customer.region', 0] },
            totalRevenue: { $sum: '$totalRevenue' },
            totalOrders: { $sum: 1 },
            customers: { $addToSet: '$customerId' }
          }
        },
        {
          $project: {
            region: '$_id',
            totalRevenue: 1,
            totalOrders: 1,
            customerCount: { $size: '$customers' }
          }
        },
        { $sort: { totalRevenue: -1 } }
      ]);

      // Category-wise statistics
      const categoryStats = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $lookup: {
            from: 'products',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        {
          $group: {
            _id: { $arrayElemAt: ['$product.category', 0] },
            totalRevenue: { $sum: '$totalRevenue' },
            totalOrders: { $sum: 1 },
            averagePrice: { $avg: '$unitPrice' }
          }
        },
        {
          $project: {
            category: '$_id',
            totalRevenue: 1,
            totalOrders: 1,
            averagePrice: 1
          }
        },
        { $sort: { totalRevenue: -1 } }
      ]);

      const analytics = {
        metrics: {
          totalRevenue: revenueStats[0]?.totalRevenue || 0,
          totalOrders: revenueStats[0]?.totalOrders || 0,
          avgOrderValue: revenueStats[0]?.avgOrderValue || 0,
          totalCustomers: customerCount[0]?.totalCustomers || 0
        },
        topProducts,
        topCustomers,
        regionStats,
        categoryStats,
        dateRange: { startDate: start, endDate: end }
      };

      // Save report to database
      const report = new AnalyticsReport({
        reportDate: new Date(),
        dateRange: { startDate: start, endDate: end },
        ...analytics
      });
      
      await report.save();

      // Emit real-time update
      req.io.emit('analytics-update', analytics);

      res.json(analytics);
    } catch (error) {
      console.error('Generate report error:', error);
      res.status(500).json({ error: 'Failed to generate analytics report' });
    }
  },

  // Get revenue trends over time
  getRevenueTrends: async (req, res) => {
    try {
      const { startDate, endDate, interval = 'daily' } = req.query;
      
      const start = new Date(startDate);
      const end = new Date(endDate);

      let groupFormat;
      switch (interval) {
        case 'monthly':
          groupFormat = { year: { $year: '$reportDate' }, month: { $month: '$reportDate' } };
          break;
        case 'weekly':
          groupFormat = { year: { $year: '$reportDate' }, week: { $week: '$reportDate' } };
          break;
        default:
          groupFormat = {
            year: { $year: '$reportDate' },
            month: { $month: '$reportDate' },
            day: { $dayOfMonth: '$reportDate' }
          };
      }

      const trends = await Sale.aggregate([
        { $match: { reportDate: { $gte: start, $lte: end }, orderStatus: 'Completed' } },
        {
          $group: {
            _id: groupFormat,
            revenue: { $sum: '$totalRevenue' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      res.json(trends);
    } catch (error) {
      console.error('Revenue trends error:', error);
      res.status(500).json({ error: 'Failed to fetch revenue trends' });
    }
  },

  // Get saved reports history
  getReportsHistory: async (req, res) => {
    try {
      const { page = 1, limit = 10 } = req.query;
      
      const reports = await AnalyticsReport.find()
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('reportDate dateRange metrics createdAt');

      const total = await AnalyticsReport.countDocuments();

      res.json({
        reports,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      });
    } catch (error) {
      console.error('Reports history error:', error);
      res.status(500).json({ error: 'Failed to fetch reports history' });
    }
  },

  // Get dashboard summary
  getDashboardSummary: async (req, res) => {
    try {
      const thirtyDaysAgo = moment().subtract(30, 'days').toDate();
      const today = new Date();

      const summary = await Sale.aggregate([
        { $match: { reportDate: { $gte: thirtyDaysAgo, $lte: today }, orderStatus: 'Completed' } },
        {
          $facet: {
            currentMonth: [
              { $match: { reportDate: { $gte: moment().startOf('month').toDate() } } },
              { $group: { _id: null, revenue: { $sum: '$totalRevenue' }, orders: { $sum: 1 } } }
            ],
            previousMonth: [
              {
                $match: {
                  reportDate: {
                    $gte: moment().subtract(1, 'month').startOf('month').toDate(),
                    $lte: moment().subtract(1, 'month').endOf('month').toDate()
                  }
                }
              },
              { $group: { _id: null, revenue: { $sum: '$totalRevenue' }, orders: { $sum: 1 } } }
            ],
            totalCustomers: [
              { $match: { reportDate: { $gte: thirtyDaysAgo, $lte: today }, orderStatus: 'Completed' } },
              { $group: { _id: '$customerId' } },
              { $count: 'count' }
            ],
            recentSales: [
              { $match: { reportDate: { $gte: thirtyDaysAgo, $lte: today }, orderStatus: 'Completed' } },
              { $sort: { reportDate: -1 } },
              { $limit: 5 },
              {
                $lookup: {
                  from: 'customers',
                  localField: 'customerId',
                  foreignField: '_id',
                  as: 'customer'
                }
              },
              {
                $lookup: {
                  from: 'products',
                  localField: 'productId',
                  foreignField: '_id',
                  as: 'product'
                }
              }
            ]
          }
        }
      ]);

      const currentMonth = summary[0].currentMonth[0] || { revenue: 0, orders: 0 };
      const previousMonth = summary[0].previousMonth[0] || { revenue: 0, orders: 0 };
      const totalCustomers = summary[0].totalCustomers[0]?.count || 0;
      const recentSales = summary[0].recentSales;

      const revenueGrowth = previousMonth.revenue > 0 
        ? ((currentMonth.revenue - previousMonth.revenue) / previousMonth.revenue) * 100 
        : 0;

      res.json({
        currentMonth,
        previousMonth,
        totalCustomers,
        recentSales,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100
      });
    } catch (error) {
      console.error('Dashboard summary error:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard summary' });
    }
  }
};

module.exports = analyticsController;