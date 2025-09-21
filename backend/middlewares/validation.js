// middlewares/validation.js
const Joi = require('joi');

const validateDateRange = (req, res, next) => {
  const schema = Joi.object({
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    interval: Joi.string().valid('daily', 'weekly', 'monthly').optional()
  });

  const { error } = schema.validate(req.query);
  if (error) {
    return res.status(400).json({ 
      error: 'Invalid date range parameters',
      details: error.details[0].message 
    });
  }

  next();
};

const validateCustomer = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    region: Joi.string().valid('North', 'South', 'East', 'West', 'Central').required(),
    type: Joi.string().valid('Individual', 'Business', 'Enterprise').required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ 
      error: 'Invalid customer data',
      details: error.details[0].message 
    });
  }

  next();
};

const validateProduct = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    category: Joi.string().valid('Electronics', 'Clothing', 'Books', 'Sports', 'Home', 'Beauty', 'Toys').required(),
    price: Joi.number().min(0).required(),
    cost: Joi.number().min(0).required(),
    description: Joi.string().max(500).optional(),
    isActive: Joi.boolean().optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ 
      error: 'Invalid product data',
      details: error.details[0].message 
    });
  }

  next();
};

const validateSale = (req, res, next) => {
  const schema = Joi.object({
    customerId: Joi.string().required(),
    productId: Joi.string().required(),
    quantity: Joi.number().min(1).required(),
    unitPrice: Joi.number().min(0).required(),
    discountAmount: Joi.number().min(0).optional(),
    reportDate: Joi.date().iso().required(),
    orderStatus: Joi.string().valid('Pending', 'Completed', 'Cancelled', 'Refunded').optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ 
      error: 'Invalid sale data',
      details: error.details[0].message 
    });
  }

  next();
};

module.exports = {
  validateDateRange,
  validateCustomer,
  validateProduct,
  validateSale
};