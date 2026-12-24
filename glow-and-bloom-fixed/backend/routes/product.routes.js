const router = require('express').Router();
const ctrl = require('../controllers/product.controller');
const { listProductsValidator } = require('../validators/product.validator');
const validate = require('../middleware/validate');

router.get('/', listProductsValidator, validate, ctrl.list);
router.get('/featured', ctrl.featured);
router.get('/search', ctrl.search);
router.get('/category/:category', ctrl.byCategory);
router.get('/:id', ctrl.getOne);

module.exports = router;