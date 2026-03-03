const fs  = require('fs');
const csv = require('csv-parser');
const { Customer, Category, Supplier, Product, Order, OrderItem } = require('../models/sql/index');
const OrderMongo = require('../models/mongo/Order.model');

function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data',  (row) => rows.push(row))
      .on('end',   ()    => resolve(rows))
      .on('error', reject);
  });
}

function parseNumber(val)  {
  const n = parseFloat(String(val || 0).replace(',', '.'));
  return isNaN(n) ? 0 : n;
}

function parseInteger(val) {
  const n = parseInt(String(val || 0));
  return isNaN(n) ? 0 : n;
}

function parseDate(val) {
  const d = new Date(val);
  return isNaN(d) ? new Date() : d;
}

function col(row, ...keys) {
  for (const key of keys) {
    if (row[key] !== undefined && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  return '';
}

async function runMigration(filePath) {
  const stats = {
    customers:   { created: 0, skipped: 0 },
    categories:  { created: 0, skipped: 0 },
    suppliers:   { created: 0, skipped: 0 },
    products:    { created: 0, skipped: 0 },
    orders:      { created: 0, skipped: 0 },
    orderItems:  { created: 0 },
    mongoOrders: { created: 0, skipped: 0 },
    errors:      [],
  };

  const rows = await readCSV(filePath);
  if (!rows.length) throw new Error('CSV file is empty.');

  for (const [i, row] of rows.entries()) {
    try {
      const email           = col(row, 'Email Cliente', 'email_cliente').toLowerCase();
      const fullName        = col(row, 'Nombre Cliente', 'nombre_cliente');
      const address         = col(row, 'Dirección', 'Direccion', 'address');
      const categoryName    = col(row, 'Categoría Producto', 'Categoria_Producto', 'categoria_producto');
      const supplierName    = col(row, 'Nombre Proveedor', 'nombre_proveedor');
      const supplierContact = col(row, 'Contacto Proveedor', 'contacto_proveedor');

      if (email) {
        const [, c] = await Customer.findOrCreate({
          where:    { email },
          defaults: { full_name: fullName, address },
        });
        c ? stats.customers.created++ : stats.customers.skipped++;
      }

      if (categoryName) {
        const [, c] = await Category.findOrCreate({
          where:    { name: categoryName },
          defaults: { description: null },
        });
        c ? stats.categories.created++ : stats.categories.skipped++;
      }

      if (supplierName) {
        const [, c] = await Supplier.findOrCreate({
          where:    { name: supplierName },
          defaults: { contact_info: supplierContact },
        });
        c ? stats.suppliers.created++ : stats.suppliers.skipped++;
      }
    } catch (err) {
      stats.errors.push({ row: i + 1, step: 'master_entities', message: err.message });
    }
  }

  for (const [i, row] of rows.entries()) {
    try {
      const sku          = col(row, 'SKU', 'sku');
      const productName  = col(row, 'Nombre Producto', 'nombre_producto');
      const unitPrice    = parseNumber(col(row, 'Precio Unitario', 'precio_unitario'));
      const categoryName = col(row, 'Categoría Producto', 'Categoria_Producto', 'categoria_producto');
      const supplierName = col(row, 'Nombre Proveedor', 'nombre_proveedor');

      if (!sku) continue;

      const category = await Category.findOne({ where: { name: categoryName } });
      const supplier = await Supplier.findOne({ where: { name: supplierName } });

      const [, c] = await Product.findOrCreate({
        where:    { sku },
        defaults: {
          name:           productName,
          unit_price:     unitPrice,
          category_id:    category?.category_id || null,
          supplier_id:    supplier?.supplier_id || null,
          stock_quantity: 0,
        },
      });
      c ? stats.products.created++ : stats.products.skipped++;
    } catch (err) {
      stats.errors.push({ row: i + 1, step: 'products', message: err.message });
    }
  }

  for (const [i, row] of rows.entries()) {
    try {
      const transactionRef = col(row, 'ID Transacción', 'ID_Transaccion', 'id_transaccion');
      const email          = col(row, 'Email Cliente', 'email_cliente').toLowerCase();
      const sku            = col(row, 'SKU', 'sku');
      const quantity       = parseInteger(col(row, 'Cantidad', 'cantidad'));
      const unitPrice      = parseNumber(col(row, 'Precio Unitario', 'precio_unitario'));
      const orderDate      = parseDate(col(row, 'Fecha', 'fecha'));

      if (!transactionRef || !email || !sku) continue;

      const customer = await Customer.findOne({ where: { email } });
      const product  = await Product.findOne({ where: { sku } });
      if (!customer || !product) continue;

      const [order, createdO] = await Order.findOrCreate({
        where:    { transaction_ref: transactionRef },
        defaults: { customer_id: customer.customer_id, order_date: orderDate, status: 'completed' },
      });
      createdO ? stats.orders.created++ : stats.orders.skipped++;

      const exists = await OrderItem.findOne({
        where: { order_id: order.order_id, product_id: product.product_id },
      });

      if (!exists) {
        await OrderItem.create({
          order_id:           order.order_id,
          product_id:         product.product_id,
          quantity,
          unit_price_at_sale: unitPrice,
          subtotal:           quantity * unitPrice,
        });
        stats.orderItems.created++;
      }
    } catch (err) {
      stats.errors.push({ row: i + 1, step: 'orders_sql', message: err.message });
    }
  }

  const ordersMap = {};

  for (const row of rows) {
    const transactionRef = col(row, 'ID Transacción', 'ID_Transaccion', 'id_transaccion');
    const email          = col(row, 'Email Cliente', 'email_cliente').toLowerCase();
    const fullName       = col(row, 'Nombre Cliente', 'nombre_cliente');
    const sku            = col(row, 'SKU', 'sku');
    const productName    = col(row, 'Nombre Producto', 'nombre_producto');
    const categoryName   = col(row, 'Categoría Producto', 'Categoria_Producto', 'categoria_producto');
    const quantity       = parseInteger(col(row, 'Cantidad', 'cantidad'));
    const unitPrice      = parseNumber(col(row, 'Precio Unitario', 'precio_unitario'));
    const orderDate      = parseDate(col(row, 'Fecha', 'fecha'));

    if (!transactionRef || !email || !sku) continue;

    const customer = await Customer.findOne({ where: { email } });

    if (!ordersMap[transactionRef]) {
      ordersMap[transactionRef] = {
        transaction_ref: transactionRef,
        order_date:      orderDate,
        status:          'completed',
        customer: {
          customer_id: customer?.customer_id || null,
          full_name:   fullName,
          email,
        },
        items:        [],
        total_amount: 0,
      };
    }

    const subtotal = quantity * unitPrice;
    ordersMap[transactionRef].items.push({
      sku,
      product_name: productName,
      category:     categoryName,
      quantity,
      unit_price:   unitPrice,
      subtotal,
    });
    ordersMap[transactionRef].total_amount += subtotal;
  }

  for (const orderData of Object.values(ordersMap)) {
    try {
      const exists = await OrderMongo.findOne({ transaction_ref: orderData.transaction_ref });
      if (!exists) {
        await OrderMongo.create(orderData);
        stats.mongoOrders.created++;
      } else {
        stats.mongoOrders.skipped++;
      }
    } catch (err) {
      stats.errors.push({ step: 'orders_mongo', transaction_ref: orderData.transaction_ref, message: err.message });
    }
  }

  return { rows_processed: rows.length, stats };
}

module.exports = { runMigration };