const Product  = require('../models/sql/Product');
const Category = require('../models/sql/Category');
const Supplier = require('../models/sql/Supplier');
const AuditLog = require('../models/mongo/AuditLog.model');

async function getProducts(req, res, next) {
  try {
    const page     = parseInt(req.query.page)  || 1;
    const limit    = parseInt(req.query.limit) || 10;
    const offset   = (page - 1) * limit;
    const category = req.query.category || null;

    const whereClause = {};

    if (category) {
      const cat = await Category.findOne({ where: { name: category } });
      if (cat) whereClause.category_id = cat.category_id;
    }

    const { count, rows } = await Product.findAndCountAll({
      where: whereClause,
      include: [
        { model: Category, as: 'category', attributes: ['name'] },
        { model: Supplier, as: 'supplier', attributes: ['name', 'contact_info'] },
      ],
      limit,
      offset,
      order: [['product_id', 'ASC']],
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

async function getProductById(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category, as: 'category', attributes: ['name', 'description'] },
        { model: Supplier, as: 'supplier', attributes: ['name', 'contact_info'] },
      ],
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with id ${req.params.id} not found.`,
      });
    }

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const { sku, name, unit_price, stock_quantity, category_id, supplier_id } = req.body;

    const existing = await Product.findOne({ where: { sku } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A product with SKU '${sku}' already exists.`,
      });
    }

    const category = await Category.findByPk(category_id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: `Category with id ${category_id} not found.`,
      });
    }

    const supplier = await Supplier.findByPk(supplier_id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: `Supplier with id ${supplier_id} not found.`,
      });
    }

    const product = await Product.create({
      sku,
      name,
      unit_price,
      stock_quantity: stock_quantity || 0,
      category_id,
      supplier_id,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with id ${req.params.id} not found.`,
      });
    }

    const { name, unit_price, stock_quantity, category_id, supplier_id } = req.body;

    if (category_id) {
      const category = await Category.findByPk(category_id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: `Category with id ${category_id} not found.`,
        });
      }
    }

    if (supplier_id) {
      const supplier = await Supplier.findByPk(supplier_id);
      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: `Supplier with id ${supplier_id} not found.`,
        });
      }
    }

    await product.update({
      ...(name            && { name }),
      ...(unit_price      && { unit_price }),
      ...(stock_quantity  !== undefined && { stock_quantity }),
      ...(category_id     && { category_id }),
      ...(supplier_id     && { supplier_id }),
    });

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category, as: 'category', attributes: ['name'] },
        { model: Supplier, as: 'supplier', attributes: ['name'] },
      ],
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with id ${req.params.id} not found.`,
      });
    }

    const snapshot = product.toJSON();

    await product.destroy();

    await AuditLog.create({
      entity_type:  'product',
      action:       'DELETE',
      entity_id:    snapshot.product_id,
      snapshot,
      performed_by: req.headers['x-user'] || 'system',
      ip_address:   req.ip,
      reason:       req.body.reason || null,
    });

    res.status(200).json({
      success: true,
      message: `Product '${snapshot.name}' deleted successfully.`,
      data: snapshot,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};