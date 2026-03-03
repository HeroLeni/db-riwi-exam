const { Op }     = require('sequelize');
const { Product, Category, Supplier } = require('../models/sql/index');
const auditService = require('./audit.service');

async function getAll({ page = 1, limit = 10, category = null, search = null } = {}) {
  const offset = (page - 1) * limit;
  const where  = {};

  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { sku:  { [Op.like]: `%${search}%` } },
    ];
  }

  let categoryFilter = {};
  if (category) {
    const cat = await Category.findOne({ where: { name: category } });
    if (cat) where.category_id = cat.category_id;
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
      { model: Category, as: 'category', attributes: ['category_id', 'name'] },
      { model: Supplier, as: 'supplier', attributes: ['supplier_id', 'name', 'contact_info'] },
    ],
    limit,
    offset,
    order: [['product_id', 'ASC']],
  });

  return {
    data: rows,
    pagination: {
      total:       count,
      page,
      limit,
      total_pages: Math.ceil(count / limit),
    },
  };
}

async function getById(id) {
  const product = await Product.findByPk(id, {
    include: [
      { model: Category, as: 'category' },
      { model: Supplier, as: 'supplier' },
    ],
  });

  if (!product) {
    const err = new Error(`Product with id ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }

  return product;
}

async function create(data, req = {}) {
  const { sku, name, unit_price, stock_quantity = 0, category_id, supplier_id } = data;

  const existing = await Product.findOne({ where: { sku } });
  if (existing) {
    const err = new Error(`A product with SKU '${sku}' already exists.`);
    err.statusCode = 409;
    throw err;
  }

  const category = await Category.findByPk(category_id);
  if (!category) {
    const err = new Error(`Category with id ${category_id} not found.`);
    err.statusCode = 404;
    throw err;
  }

  const supplier = await Supplier.findByPk(supplier_id);
  if (!supplier) {
    const err = new Error(`Supplier with id ${supplier_id} not found.`);
    err.statusCode = 404;
    throw err;
  }

  const product = await Product.create({ sku, name, unit_price, stock_quantity, category_id, supplier_id });

  await auditService.logAction({
    entityType: 'product',
    action:     'CREATE',
    entityId:   product.product_id,
    snapshot:   product.toJSON(),
    req,
  });

  return product;
}

async function update(id, data, req = {}) {
  const product = await getById(id);

  const before = product.toJSON();

  const { name, unit_price, stock_quantity, category_id, supplier_id } = data;

  if (category_id) {
    const category = await Category.findByPk(category_id);
    if (!category) {
      const err = new Error(`Category with id ${category_id} not found.`);
      err.statusCode = 404;
      throw err;
    }
  }

  if (supplier_id) {
    const supplier = await Supplier.findByPk(supplier_id);
    if (!supplier) {
      const err = new Error(`Supplier with id ${supplier_id} not found.`);
      err.statusCode = 404;
      throw err;
    }
  }

  await product.update({
    ...(name           !== undefined && { name }),
    ...(unit_price     !== undefined && { unit_price }),
    ...(stock_quantity !== undefined && { stock_quantity }),
    ...(category_id    !== undefined && { category_id }),
    ...(supplier_id    !== undefined && { supplier_id }),
  });

  await auditService.logAction({
    entityType: 'product',
    action:     'UPDATE',
    entityId:   id,
    snapshot:   { before, after: product.toJSON() },
    req,
  });

  return product;
}

async function remove(id, req = {}) {
  const product  = await getById(id);
  const snapshot = product.toJSON();

  await product.destroy();

  await auditService.logAction({
    entityType: 'product',
    action:     'DELETE',
    entityId:   id,
    snapshot,
    req,
  });

  return snapshot;
}

async function updateStock(id, quantity) {
  const product = await getById(id);

  const newStock = product.stock_quantity + quantity;
  if (newStock < 0) {
    const err = new Error(`Insufficient stock. Current: ${product.stock_quantity}, requested: ${Math.abs(quantity)}.`);
    err.statusCode = 400;
    throw err;
  }

  await product.update({ stock_quantity: newStock });
  return product;
}

module.exports = { getAll, getById, create, update, remove, updateStock };