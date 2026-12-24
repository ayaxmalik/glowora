const asyncHandler = require('../utils/asyncHandler');
const categoryService = require('../services/category.service');
const productService = require('../services/product.service');

exports.list = asyncHandler(async (_req, res) => {
  const data = await categoryService.list();
  res.json({ success: true, data });
});

exports.getOne = asyncHandler(async (req, res) => {
  const c = await categoryService.getBySlug(req.params.id);
  if (!c) return res.status(404).json({ success: false, error: 'Category not found' });
  const market = req.query.market || 'PK';
  const products = await productService.list({ market, category: c.slug });
  res.json({ success: true, data: { ...c, products } });
});