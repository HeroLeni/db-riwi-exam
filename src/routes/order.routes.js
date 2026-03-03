const { Router } = require('express');
const {
  getOrders,
  getOrderById,
  getOrdersByCustomer,
} = require('../controllers/order.controller');

const {
  validateParamId,
  validateQuery,
} = require('../middlewares/validateRequest');

const router = Router();

router.get(
  '/',
  validateQuery({ page: 'integer', limit: 'integer' }),
  getOrders
);

router.get(
  '/customer/:customerId',
  validateParamId('customerId'),
  getOrdersByCustomer
);

router.get(
  '/:id',
  validateParamId('id'),
  getOrderById
);

module.exports = router;