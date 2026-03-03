const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.sql');

const Supplier = sequelize.define(
  'Supplier',
  {
    supplier_id: {
      type:          DataTypes.INTEGER,
      primaryKey:    true,
      autoIncrement: true,
    },
    name: {
      type:      DataTypes.STRING(255),
      allowNull: false,
      unique:    { msg: 'Supplier name already exists.' },
      validate: {
        notEmpty: { msg: 'name cannot be empty.' },
        len: { args: [2, 255], msg: 'name must be between 2 and 255 characters.' },
      },
    },
    contact_info: {
      type:      DataTypes.STRING(255),
      allowNull: true,
      defaultValue: null,
    },
    created_at: {
      type:         DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName:  'suppliers',
    timestamps: false,
  }
);

module.exports = Supplier;