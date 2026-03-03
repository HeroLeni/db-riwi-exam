const { Router }  = require('express');
const multer      = require('multer');
const path        = require('path');
const fs          = require('fs');
const csv         = require('csv-parser');

const sequelize   = require('../config/db.sql');
const connectMongo = require('../config/db.mongo');

const { Category, Customer, Supplier, Product, Order, OrderItem } = require('../models/sql/index');
const OrderMongo  = require('../models/mongo/Order.model');

const router = Router();

const uploadDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const unique = `${Date.now()}-${file.originalname}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== '.csv') {
      return cb(new Error('Only .csv files are allowed.'));
    }
    cb(null, true);
  },
  limits: { fileSize: 10 * 1024 * 1024 }, 
});

function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end',  () => resolve(rows))
      .on('error', reject);
  });
}

function parseNumber(val) {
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

router.post('/', upload.single('file'), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded. Send a CSV as form-data field "file".' });
  }

  const filePath = req.file.path;
  const stats = {
    customers:   { created: 0, skipped: 0 },
    categories:  { created: 0, skipped: 0 },
    suppliers:   { created: 0, skipped: 0 },
    products:    { created: 0, skipped: 0 },
    orders:      { created: 0, skipped: 0 },
    orderItems:  { created: 0 },
    mongoOrders: { created: 0, skipped: 0 },
  };

  try {
    const rows = await readCSV(filePath);

    if (!rows.length) {
      return res.status(400).json({ success: false, message: 'CSV file is empty.' });
    }

    for (const row of rows) {
      const email        = String(row['Email Cliente']         || row['email_cliente']        || '').trim().toLowerCase();
      const fullName     = String(row['Nombre Cliente']        || row['nombre_cliente']       || '').trim();
      const address      = String(row['Dirección']             || row['Direccion']            || '').trim();
      const categoryName = String(row['Categoría Producto']    || row['Categoria_Producto']   || row['categoria_producto'] || '').trim();
      const supplierName = String(row['Nombre Proveedor']      || row['nombre_proveedor']     || '').trim();
      const supplierContact = String(row['Contacto Proveedor'] || row['contacto_proveedor']   || '').trim();

      if (email) {
        const [, c] = await Customer.findOrCreate({ where: { email }, defaults: { full_name: fullName, address } });
        c ? stats.customers.created++ : stats.customers.skipped++;
      }

      if (categoryName) {
        const [, c] = await Category.findOrCreate({ where: { name: categoryName }, defaults: { description: null } });
        c ? stats.categories.created++ : stats.categories.skipped++;
      }

      if (supplierName) {
        const [, c] = await Supplier.findOrCreate({ where: { name: supplierName }, defaults: { contact_info: supplierContact } });
        c ? stats.suppliers.created++ : stats.suppliers.skipped++;
      }
    }

    for (const row of rows) {
      const sku          = String(row['SKU']              || row['sku']              || '').trim();
      const productName  = String(row['Nombre Producto']  || row['nombre_producto']  || '').trim();
      const unitPrice    = parseNumber(row['Precio Unitario'] || row['precio_unitario']);
      const categoryName = String(row['Categoría Producto'] || row['Categoria_Producto'] || row['categoria_producto'] || '').trim();
      const supplierName = String(row['Nombre Proveedor']  || row['nombre_proveedor'] || '').trim();

      if (!sku) continue;

      const category = await Category.findOne({ where: { name: categoryName } });
      const supplier = await Supplier.findOne({ where: { name: supplierName } });

      const [, c] = await Product.findOrCreate({
        where: { sku },
        defaults: {
          name: productName,
          unit_price: unitPrice,
          category_id: category?.category_id || null,
          supplier_id: supplier?.supplier_id || null,
          stock_quantity: 0,
        },
      });
      c ? stats.products.created++ : stats.products.skipped++;
    }

    for (const row of rows) {
      const transactionRef = String(row['ID Transacción'] || row['ID_Transaccion'] || row['id_transaccion'] || '').trim();
      const email          = String(row['Email Cliente']  || row['email_cliente']  || '').trim().toLowerCase();
      const sku            = String(row['SKU']            || row['sku']            || '').trim();
      const quantity       = parseInteger(row['Cantidad'] || row['cantidad']);
      const unitPrice      = parseNumber(row['Precio Unitario'] || row['precio_unitario']);
      const orderDate      = parseDate(row['Fecha'] || row['fecha']);

      if (!transactionRef || !email || !sku) continue;

      const customer = await Customer.findOne({ where: { email } });
      const product  = await Product.findOne({ where: { sku } });
      if (!customer || !product) continue;

      const [order, createdO] = await Order.findOrCreate({
        where: { transaction_ref: transactionRef },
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
    }

    const ordersMap = {};

    for (const row of rows) {
      const transactionRef = String(row['ID Transacción'] || row['ID_Transaccion'] || row['id_transaccion'] || '').trim();
      const email          = String(row['Email Cliente']  || row['email_cliente']  || '').trim().toLowerCase();
      const fullName       = String(row['Nombre Cliente'] || row['nombre_cliente'] || '').trim();
      const sku            = String(row['SKU']            || row['sku']            || '').trim();
      const productName    = String(row['Nombre Producto']|| row['nombre_producto']|| '').trim();
      const categoryName   = String(row['Categoría Producto'] || row['Categoria_Producto'] || row['categoria_producto'] || '').trim();
      const quantity       = parseInteger(row['Cantidad'] || row['cantidad']);
      const unitPrice      = parseNumber(row['Precio Unitario'] || row['precio_unitario']);
      const orderDate      = parseDate(row['Fecha'] || row['fecha']);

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
        sku, product_name: productName, category: categoryName,
        quantity, unit_price: unitPrice, subtotal,
      });
      ordersMap[transactionRef].total_amount += subtotal;
    }

    for (const orderData of Object.values(ordersMap)) {
      const exists = await OrderMongo.findOne({ transaction_ref: orderData.transaction_ref });
      if (!exists) {
        await OrderMongo.create(orderData);
        stats.mongoOrders.created++;
      } else {
        stats.mongoOrders.skipped++;
      }
    }

    fs.unlinkSync(filePath);

    return res.status(200).json({
      success: true,
      message: 'Migration completed successfully.',
      stats,
    });

  } catch (error) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    next(error);
  }
});

module.exports = router;