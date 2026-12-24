const { body } = require('express-validator');

const createOrderValidator = [
  body('customer.full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required'),
  body('customer.phone').trim().matches(/^[0-9+\-\s]{7,20}$/).withMessage('Valid phone number required'),
  body('customer.country').trim().isLength({ min: 2, max: 60 }),
  body('customer.city').trim().isLength({ min: 2, max: 80 }),
  body('customer.address').trim().isLength({ min: 5, max: 400 }),
  body('customer.notes').optional().isString().isLength({ max: 500 }),
  body('market').trim().isIn(['PK','SA','AE']).withMessage('Invalid market'),
  body('payment_method').trim().isIn(['cod','bank']).withMessage('Invalid payment method'),
  body('items').isArray({ min: 1 }),
  body('items.*.product_id').isString().notEmpty(),
  body('items.*.quantity').isInt({ min: 1, max: 100 }),
  body('payment_proof_path').optional().isString(),
];

module.exports = { createOrderValidator };