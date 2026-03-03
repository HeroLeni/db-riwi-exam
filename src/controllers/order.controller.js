const Order = require('../models/sql/Order');
const OrderItem = require('../models/sql/OrderItem');
const Customer = require('../models/sql/Customer');
const Product = require('../models/sql/Product');

async function getOrders(req, res, next) {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await Order.findAndCountAll({
      include: [
        { model: Customer,  as: 'customer',  attributes: ['customer_id', 'full_name', 'email'] },
        {
          model: OrderItem, as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['sku', 'name', 'unit_price'] }],
        },
      ],
      limit,
      offset,
      order: [['order_date', 'DESC']],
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

async function getOrderById(req, res, next) {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: Customer,  as: 'customer' },
        {
          model: OrderItem, as: 'items',
          include: [{ model: Product, as: 'product' }],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order with id ${req.params.id} not found.`,
      });
    }

    const total = order.items.reduce((sum, item) => sum + parseFloat(item.subtotal || 0), 0);

    res.status(200).json({
      success: true,
      data: { ...order.toJSON(), total_amount: total.toFixed(2) },
    });
  } catch (error) {
    next(error);
  }
}

async function getOrdersByCustomer(req, res, next) {
  try {
    const customer = await Customer.findByPk(req.params.customerId);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: `Customer with id ${req.params.customerId} not found.`,
      });
    }

    const orders = await Order.findAll({
      where: { customer_id: req.params.customerId },
      include: [
        {
          model: OrderItem, as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['sku', 'name'] }],
        },
      ],
      order: [['order_date', 'DESC']],
    });

    const totalSpent = orders.reduce((sum, order) => {
      return sum + order.items.reduce((s, item) => s + parseFloat(item.subtotal || 0), 0);
    }, 0);

    res.status(200).json({
      success: true,
      data: {
        customer,
        total_orders: orders.length,
        total_spent:  totalSpent.toFixed(2),
        orders,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOrders,
  getOrderById,
  getOrdersByCustomer,
};