const router = require('express').Router();
const ctrl = require('../controllers/settings.controller');

router.get('/markets', ctrl.markets);
router.get('/bank', ctrl.bank);
router.get('/tracking', ctrl.tracking);
router.get('/health', ctrl.health);

module.exports = router;