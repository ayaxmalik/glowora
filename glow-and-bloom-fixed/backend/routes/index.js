const router = require('express').Router();
const productRoutes = require('./product.routes');
const categoryRoutes = require('./category.routes');
const orderRoutes = require('./order.routes');
const settingsRoutes = require('./settings.routes');
const adminRoutes = require('./admin.routes');
const authController = require('../controllers/auth.controller');
const asyncHandler = require('../utils/asyncHandler');

router.post('/auth/login', authController.login);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/orders', orderRoutes);
router.use('/settings', settingsRoutes);
router.use('/admin', adminRoutes);

module.exports = router;