const Category = require('./Category');
const Customer = require('./Customer');
const Supplier = require('./Supplier');
const Product = require('./Product');
const Order = require('./Order');
const OrderItem = require('./OrderItem');

category.hasMany(Product, {foreignkey: 'category_id', as: 'products'});
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

Supplier.hasMany(Product,  { foreignKey: 'supplier_id', as: 'products' });
Product.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

Customer.hasMany(Order,  { foreignKey: 'customer_id', as: 'orders' });
Order.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

Order.hasMany(OrderItem,     { foreignKey: 'order_id',   as: 'items' });
OrderItem.belongsTo(Order,   { foreignKey: 'order_id',   as: 'order' });

Product.hasMany(OrderItem,    { foreignKey: 'product_id', as: 'order_items' });
OrderItem.belongsTo(Product,  { foreignKey: 'product_id', as: 'product' });

module.exports = { Category, Customer, Supplier, Product, Order, OrderItem };