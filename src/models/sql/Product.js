const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.sql');

const Product = sequelize.define(
  'Product',
  {
    product_id: {
      type:          DataTypes.INTEGER,
      primaryKey:    true,
      autoIncrement: true,
    },
    sku: {
      type:      DataTypes.STRING(100),
      allowNull: false,
      unique:    { msg: 'SKU already exists.' },
      validate: {
        notEmpty: { msg: 'sku cannot be empty.' },
      },
    },
    name: {
      type:      DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'name cannot be empty.' },
      },
    },
    unit_price: {
      type:      DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: 'unit_price must be a decimal number.' },
        min: { args: [0], msg: 'unit_price cannot be negative.' },
      },
    },
    stock_quantity: {
      type:         DataTypes.INTEGER,
      allowNull:    false,
      defaultValue: 0,
      validate: {
        isInt: { msg: 'stock_quantity must be an integer.' },
        min:   { args: [0], msg: 'stock_quantity cannot be negative.' },
      },
    },
    category_id: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'categories',
        key:   'category_id',
      },
    },
    supplier_id: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'suppliers',
        key:   'supplier_id',
      },
    },
    created_at: {
      type:         DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName:  'products',
    timestamps: false,
  }
);

module.exports = Product;