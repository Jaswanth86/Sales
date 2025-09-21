const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');

// Get all sales with pagination
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, startDate, endDate, customerId, productId } = req.query;
    
    const filter = {};
    
    if (startDate && endDate) {
      filter.reportDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (customerId) filter.customerId = customerId;
    if (productId) filter.productId = productId;

    const sales = await Sale.find(filter)
      .populate('customerId', 'name email region')
      .populate('productId', 'name category price')
      .sort({ reportDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Sale.countDocuments(filter);

    res.json({
      sales,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
});

// Get sale by ID
router.get('/:id', async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('customerId', 'name email region')
      .populate('productId', 'name category price');
      
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json(sale);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sale' });
  }
});

// Create new sale
router.post('/', async (req, res) => {
  try {
    const sale = new Sale(req.body);
    await sale.save();
    
    // Populate the saved sale for response
    await sale.populate('customerId', 'name email region');
    await sale.populate('productId', 'name category price');
    
    res.status(201).json(sale);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;