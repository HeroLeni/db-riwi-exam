const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.sql');

const OrderItem = sequelize.define(
  'OrderItem',
  {
    order_item_id: {
      type:          DataTypes.INTEGER,
      primaryKey:    true,
      autoIncrement: true,
    },
    order_id: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'orders',
        key:   'order_id',
      },
    },
    product_id: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key:   'product_id',
      },
    },
    quantity: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: 'quantity must be an integer.' },
        min:   { args: [1], msg: 'quantity must be at least 1.' },
      },
    },
    unit_price_at_sale: {
      type:      DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: 'unit_price_at_sale must be a decimal number.' },
        min:       { args: [0], msg: 'unit_price_at_sale cannot be negative.' },
      },
    },
    subtotal: {
      type:      DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName:  'order_items',
    timestamps: false,
    hooks: {
      beforeCreate: (item) => {
        item.subtotal = item.quantity * parseFloat(item.unit_price_at_sale);
      },
      beforeUpdate: (item) => {
        item.subtotal = item.quantity * parseFloat(item.unit_price_at_sale);
      },
    },
  }
);

module.exports = OrderItem;