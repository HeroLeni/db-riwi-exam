const { Router } = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/product.controller');

const {
  validateBody,
  validateParamId,
  validateTypes,
  validateBodyNotEmpty,
  validateQuery,
} = require('../middlewares/validateRequest');

const router = Router();

router.get(
  '/',
  validateQuery({ page: 'integer', limit: 'integer', category: 'string' }),
  getProducts
);

router.get(
  '/:id',
  validateParamId('id'),
  getProductById
);

router.post(
  '/',
  validateBodyNotEmpty,
  validateBody(['sku', 'name', 'unit_price', 'category_id', 'supplier_id']),
  validateTypes({
    sku:            'string',
    name:           'string',
    unit_price:     'number',
    stock_quantity: 'integer',
    category_id:    'integer',
    supplier_id:    'integer',
  }),
  createProduct
);

router.put(
  '/:id',
  validateParamId('id'),
  validateBodyNotEmpty,
  validateTypes({
    name:           'string',
    unit_price:     'number',
    stock_quantity: 'integer',
    category_id:    'integer',
    supplier_id:    'integer',
  }),
  updateProduct
);

router.delete(
  '/:id',
  validateParamId('id'),
  deleteProduct
);

module.exports = router;