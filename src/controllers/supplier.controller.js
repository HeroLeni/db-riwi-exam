const Supplier = require('../models/sql/Supplier');
const Product  = require('../models/sql/Product');
const AuditLog = require('../models/mongo/AuditLog.model');

async function getSuppliers(req, res, next) {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await Supplier.findAndCountAll({
      limit,
      offset,
      order: [['name', 'ASC']],
    });

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total:       count,
        page,
        limit,
        total_pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getSupplierById(req, res, next) {
  try {
    const supplier = await Supplier.findByPk(req.params.id, {
      include: [{ model: Product, as: 'products', attributes: ['sku', 'name', 'unit_price', 'stock_quantity'] }],
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: `Supplier with id ${req.params.id} not found.`,
      });
    }

    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
}

async function createSupplier(req, res, next) {
  try {
    const { name, contact_info } = req.body;

    const existing = await Supplier.findOne({ where: { name } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Supplier '${name}' already exists.`,
      });
    }

    const supplier = await Supplier.create({ name, contact_info });

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully.',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
}

async function updateSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByPk(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: `Supplier with id ${req.params.id} not found.`,
      });
    }

    const { name, contact_info } = req.body;

    await supplier.update({
      ...(name         && { name }),
      ...(contact_info && { contact_info }),
    });

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully.',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByPk(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: `Supplier with id ${req.params.id} not found.`,
      });
    }

    const snapshot = supplier.toJSON();

    await supplier.destroy();

    await AuditLog.create({
      entity_type:  'supplier',
      action:       'DELETE',
      entity_id:    snapshot.supplier_id,
      snapshot,
      performed_by: req.headers['x-user'] || 'system',
      ip_address:   req.ip,
      reason:       req.body.reason || null,
    });

    res.status(200).json({
      success: true,
      message: `Supplier '${snapshot.name}' deleted successfully.`,
      data: snapshot,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};