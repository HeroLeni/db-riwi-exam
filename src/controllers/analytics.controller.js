const { QueryTypes } = require('sequelize');
const sequelize = require('../config/db.sql');
const OrderMongo = require('../models/mongo/Order.model');

async function getSupplierStats(req, res, next) {
  try {
    const results = await sequelize.query(
      `SELECT
         s.supplier_id,
         s.name                            AS supplier_name,
         s.contact_info,
         COUNT(DISTINCT p.product_id)      AS total_products,
         SUM(oi.quantity)                  AS total_items_sold,
         SUM(oi.quantity * oi.unit_price_at_sale) AS total_revenue,
         SUM(p.stock_quantity * p.unit_price)     AS inventory_value
       FROM suppliers s
       LEFT JOIN products   p  ON p.supplier_id  = s.supplier_id
       LEFT JOIN order_items oi ON oi.product_id = p.product_id
       GROUP BY s.supplier_id, s.name, s.contact_info
       ORDER BY total_items_sold DESC`,
      { type: QueryTypes.SELECT }
    );

    res.status(200).json({
      success: true,
      data: results,
    });
  } catch (error) {
    next(error);
  }
}

async function getCustomerHistory(req, res, next) {
  try {
    const customerId = parseInt(req.params.id);

    const results = await sequelize.query(
      `SELECT
         o.order_id,
         o.transaction_ref,
         o.order_date,
         o.status,
         p.sku,
         p.name                             AS product_name,
         c.name                             AS category,
         oi.quantity,
         oi.unit_price_at_sale,
         oi.subtotal
       FROM orders o
       JOIN order_items oi ON oi.order_id  = o.order_id
       JOIN products    p  ON p.product_id = oi.product_id
       JOIN categories  c  ON c.category_id = p.category_id
       WHERE o.customer_id = :customerId
       ORDER BY o.order_date DESC`,
      {
        replacements: { customerId },
        type: QueryTypes.SELECT,
      }
    );

    if (!results.length) {
      return res.status(404).json({
        success: false,
        message: `No purchase history found for customer id ${customerId}.`,
      });
    }

    const ordersMap = {};
    let totalSpent = 0;

    for (const row of results) {
      if (!ordersMap[row.order_id]) {
        ordersMap[row.order_id] = {
          order_id:        row.order_id,
          transaction_ref: row.transaction_ref,
          order_date:      row.order_date,
          status:          row.status,
          items:           [],
          order_total:     0,
        };
      }
      ordersMap[row.order_id].items.push({
        sku:                row.sku,
        product_name:       row.product_name,
        category:           row.category,
        quantity:           row.quantity,
        unit_price_at_sale: row.unit_price_at_sale,
        subtotal:           row.subtotal,
      });
      ordersMap[row.order_id].order_total += parseFloat(row.subtotal || 0);
      totalSpent += parseFloat(row.subtotal || 0);
    }

    res.status(200).json({
      success:      true,
      customer_id:  customerId,
      total_spent:  totalSpent.toFixed(2),
      total_orders: Object.keys(ordersMap).length,
      data:         Object.values(ordersMap),
    });
  } catch (error) {
    next(error);
  }
}

async function getTopProducts(req, res, next) {
  try {
    const category = req.query.category || null;
    const limit    = parseInt(req.query.limit) || 10;

    const results = await sequelize.query(
      `SELECT
         p.product_id,
         p.sku,
         p.name                             AS product_name,
         c.name                             AS category,
         SUM(oi.quantity)                   AS total_units_sold,
         SUM(oi.subtotal)                   AS total_revenue,
         AVG(oi.unit_price_at_sale)         AS avg_sale_price
       FROM products    p
       JOIN categories  c  ON c.category_id = p.category_id
       JOIN order_items oi ON oi.product_id = p.product_id
       ${category ? 'WHERE c.name = :category' : ''}
       GROUP BY p.product_id, p.sku, p.name, c.name
       ORDER BY total_revenue DESC
       LIMIT :limit`,
      {
        replacements: { category, limit },
        type: QueryTypes.SELECT,
      }
    );

    if (!results.length) {
      return res.status(404).json({
        success: false,
        message: category
          ? `No products found for category '${category}'.`
          : 'No product data found.',
      });
    }

    res.status(200).json({
      success:  true,
      category: category || 'all',
      data:     results,
    });
  } catch (error) {
    next(error);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const entity = req.query.entity || null;
    const limit  = parseInt(req.query.limit) || 20;

    const filter = {};
    if (entity) filter.entity_type = entity;

    const logs = await OrderMongo.db
      .collection('audit_logs')
      .find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();

    res.status(200).json({
      success: true,
      total:   logs.length,
      data:    logs,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSupplierStats,
  getCustomerHistory,
  getTopProducts,
  getAuditLogs,
};