const router = require('express').Router();
const { requireAdmin } = require('../middleware/adminAuth');

const adminCtrl = require('../controllers/admin.controller');
const productCtrl = require('../controllers/adminProduct.controller');
const categoryCtrl = require('../controllers/adminCategory.controller');
const orderCtrl = require('../controllers/adminOrder.controller');

// Everything below requires admin
router.use(requireAdmin);

// --- Dashboard & settings ---
router.get('/me', adminCtrl.me);
router.get('/dashboard/stats', adminCtrl.stats);
router.get('/store-settings', adminCtrl.getStoreSettings);
router.put('/store-settings', adminCtrl.updateStoreSettings);
router.get('/bank-settings', adminCtrl.getBankSettings);
router.put('/bank-settings', adminCtrl.updateBankSettings);

// --- Orders ---
router.get('/orders', orderCtrl.list);
router.get('/orders/export.csv', orderCtrl.exportCsv);
router.get('/orders/:orderNumber', orderCtrl.getOne);
router.get('/orders/:orderNumber/invoice', orderCtrl.invoice);
router.patch('/orders/:orderNumber/status', orderCtrl.updateStatus);
router.patch('/orders/:orderNumber/payment', orderCtrl.updatePaymentStatus);
router.get('/orders/:orderNumber/proof', orderCtrl.getProofSignedUrl);

// --- Products ---
router.get('/products', productCtrl.list);
router.post('/products', productCtrl.create);
router.put('/products/:id', productCtrl.update);
router.delete('/products/:id', productCtrl.remove);

// --- Categories ---
router.get('/categories', categoryCtrl.list);
router.post('/categories', categoryCtrl.create);
router.put('/categories/:id', categoryCtrl.update);
router.delete('/categories/:id', categoryCtrl.remove);

// --- Markets & currencies ---
router.get('/markets', adminCtrl.listMarkets);
router.post('/markets', adminCtrl.createMarket);
router.put('/markets/:code', adminCtrl.updateMarket);

// --- Notifications ---
router.get('/notifications', adminCtrl.listNotifications);
router.post('/notifications/:id/retry', adminCtrl.retryNotification);

module.exports = router;