const { Router } = require('express');
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplier.controller');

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
  validateQuery({ page: 'integer', limit: 'integer' }),
  getSuppliers
);

router.get(
  '/:id',
  validateParamId('id'),
  getSupplierById
);

router.post(
  '/',
  validateBodyNotEmpty,
  validateBody(['name']),
  validateTypes({
    name:         'string',
    contact_info: 'string',
  }),
  createSupplier
);

router.put(
  '/:id',
  validateParamId('id'),
  validateBodyNotEmpty,
  validateTypes({
    name:         'string',
    contact_info: 'string',
  }),
  updateSupplier
);

router.delete(
  '/:id',
  validateParamId('id'),
  deleteSupplier
);

module.exports = router;