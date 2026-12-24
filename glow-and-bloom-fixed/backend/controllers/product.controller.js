const asyncHandler = require('../utils/asyncHandler');
const productService = require('../services/product.service');

exports.list = asyncHandler(async (req, res) => {
  const { market = 'PK', category, search, sort, featured, best, isNew, limit } = req.query;
  const products = await productService.list({
    market, category, search, sort,
    featured: featured === 'true',
    best: best === 'true',
    isNew: isNew === 'true',
    limit: limit ? Number(limit) : undefined,
  });
  res.json({ success: true, count: products.length, data: products });
});

exports.getOne = asyncHandler(async (req, res) => {
  const market = req.query.market || 'PK';
  const p = await productService.getById(req.params.id, market);
  if (!p) return res.status(404).json({ success: false, error: 'Product not found' });
  res.json({ success: true, data: p });
});

exports.byCategory = asyncHandler(async (req, res) => {
  const market = req.query.market || 'PK';
  const products = await productService.list({ market, category: req.params.category });
  res.json({ success: true, count: products.length, data: products });
});

exports.search = asyncHandler(async (req, res) => {
  const market = req.query.market || 'PK';
  const q = (req.query.q || '').trim();
  const products = await productService.list({ market, search: q });
  res.json({ success: true, count: products.length, data: products });
});

exports.featured = asyncHandler(async (req, res) => {
  const market = req.query.market || 'PK';
  const products = await productService.list({ market, featured: true });
  res.json({ success: true, data: products });
});