const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize(
    env.sql.name,
    env.sql.user,
    env.sql.pass,
    {
        host: env.sql.host,
        port: env.sql.port,
        dialect: 'mysql',
        logging: env.server.env === 'development'
        ? (msg) => console.log(`[SQL] ${msg}`)
        :false,

        pool: {
            max: 10,
            min: 0,
            acquire: 30000,
            idle: 10000
        },
    }
);

module.exports = sequelize