const { query } = require('express-validator');

const listProductsValidator = [
  query('market').optional().isIn(['PK', 'SA', 'AE', 'US', 'ALL']),
  query('category').optional().isString(),
  query('search').optional().isString().isLength({ max: 100 }),
  query('sort').optional().isIn(['new', 'popular', 'low', 'high']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = { listProductsValidator };