const { body } = require('express-validator');

// Normalize browser form values before validation. Form controls can submit
// numeric IDs/quantities or whitespace-padded strings depending on the source.
const normalizeOrderPayload = (req, _res, next) => {
  const payload = req.body || {};
  const customer = payload.customer || {};
  for (const key of ['full_name', 'phone', 'country', 'city', 'address', 'notes']) {
    if (customer[key] !== undefined && customer[key] !== null) customer[key] = String(customer[key]).trim();
  }
  payload.customer = customer;
  if (Array.isArray(payload.items)) {
    payload.items = payload.items.map(item => ({
      ...item,
      product_id: item?.product_id ?? item?.id,
      quantity: item?.quantity ?? item?.qty
    })).map(item => ({
      ...item,
      product_id: item.product_id == null ? '' : String(item.product_id).trim(),
      quantity: Number(item.quantity)
    }));
  }
  if (payload.payment_method != null) payload.payment_method = String(payload.payment_method).trim().toLowerCase();
  if (payload.market != null) payload.market = String(payload.market).trim().toUpperCase();
  // COD checkout sends payment_proof_path as null; treat null/blank as omitted.
  if (payload.payment_proof_path == null || payload.payment_proof_path === '') delete payload.payment_proof_path;
  next();
};

const createOrderValidator = [
  normalizeOrderPayload,
  body('customer.full_name').isString().isLength({ min: 2, max: 100 }).withMessage('Please enter your full name'),
  body('customer.phone').isString().matches(/^[0-9+() .-]{7,25}$/).withMessage('Please enter a valid phone number'),
  body('customer.country').isString().isLength({ min: 2, max: 60 }).withMessage('Please select your country'),
  body('customer.city').isString().isLength({ min: 2, max: 80 }).withMessage('Please enter your city'),
  body('customer.address').isString().isLength({ min: 5, max: 400 }).withMessage('Please enter your complete delivery address'),
  body('customer.notes').optional().isString().isLength({ max: 500 }),
  body('market').optional().isIn(['PK','SA','AE']).withMessage('Please select a supported market'),
  body('payment_method').isIn(['cod','bank']).withMessage('Please select a valid payment method'),
  body('items').isArray({ min: 1 }).withMessage('Your cart is empty'),
  body('items.*.product_id').isString().notEmpty().withMessage('A cart item is missing its product ID'),
  body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('Product quantity must be between 1 and 100'),
  body('payment_proof_path').optional().isString(),
];

module.exports = { createOrderValidator };
