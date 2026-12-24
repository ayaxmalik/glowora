const router = require('express').Router();
const ctrl = require('../controllers/order.controller');
const { createOrderValidator } = require('../validators/order.validator');
const validate = require('../middleware/validate');
const { orderLimiter, uploadLimiter } = require('../middleware/rateLimit');
const { upload } = require('../middleware/upload');

router.post('/upload-proof', uploadLimiter, upload.single('proof'), ctrl.uploadProof);
router.post('/', orderLimiter, createOrderValidator, validate, ctrl.create);
router.get('/', ctrl.list);
router.get('/:orderNumber', ctrl.track);
router.patch('/:orderNumber/status', ctrl.updateStatus);

module.exports = router;