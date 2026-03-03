const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db.sql');

const Category = sequelize.define(
    'Category',
    {
        category_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: { msg: 'Category name already exists.' },
            validate: {
            notEmpty: { msg: 'name cannot be empty.' },
            len: { args: [2, 100], msg: 'name must be between 2 and 100 characters.' },
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
        },
    },
    {
        tableName: 'categories',
        timestamps: false
    }
);

module.exports = Category;