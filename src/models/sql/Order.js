const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.sql');

const Order = sequelize.define(
  'Order',
  {
    order_id: {
      type:          DataTypes.INTEGER,
      primaryKey:    true,
      autoIncrement: true,
    },
    customer_id: {
      type:      DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key:   'customer_id',
      },
    },
    transaction_ref: {
      type:      DataTypes.STRING(100),
      allowNull: true,
      unique:    { msg: 'transaction_ref already exists.' },
    },
    order_date: {
      type:      DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'order_date must be a valid date.' },
      },
    },
    status: {
      type:         DataTypes.ENUM('pending', 'completed', 'cancelled'),
      allowNull:    false,
      defaultValue: 'pending',
      validate: {
        isIn: {
          args:    [['pending', 'completed', 'cancelled']],
          msg:     'status must be pending, completed or cancelled.',
        },
      },
    },
  },
  {
    tableName:  'orders',
    timestamps: false,
  }
);

module.exports = Order;