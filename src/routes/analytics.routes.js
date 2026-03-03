const { Router } = require('express');
const {
  getSupplierStats,
  getCustomerHistory,
  getTopProducts,
  getAuditLogs,
} = require('../controllers/analytics.controller');

const {
  validateParamId,
  validateQuery,
} = require('../middlewares/validateRequest');

const router = Router();

router.get('/suppliers', getSupplierStats);

router.get(
  '/customer/:id',
  validateParamId('id'),
  getCustomerHistory
);

router.get(
  '/top-products',
  validateQuery({ limit: 'integer', category: 'string' }),
  getTopProducts
);

router.get(
  '/audit-logs',
  validateQuery({ limit: 'integer', entity: 'string' }),
  getAuditLogs
);

module.exports = router;