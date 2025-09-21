const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { validateDateRange } = require('../middlewares/validation');

// Generate analytics report
router.get('/report', validateDateRange, analyticsController.generateReport);

// Get revenue trends
router.get('/trends', validateDateRange, analyticsController.getRevenueTrends);

// Get reports history
router.get('/history', analyticsController.getReportsHistory);

// Get dashboard summary
router.get('/dashboard', analyticsController.getDashboardSummary);

module.exports = router;