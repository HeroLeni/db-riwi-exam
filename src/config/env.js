require('dotenv').config();

const REQUIRE_VARS = [
    'DB_SQL_HOST',
    'DB_SQL_NAME',
    'DB_SQL_USER',
    'DB_SQL_PASS',
    'DB_MONGO_URI',
];

const missing = REQUIRE_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
    console.error('there are missing enviroment variables:')
    missing.forEach((key) => console.error(` - ${key}`));
    console.error('copy the .env.example file and the .env and fill the values.');
    process.exit(1);
}

module.exports = {
    sql: {
        host: process.env.DB_SQL_HOST,
        port: parseInt(process.env.DB_SQL_PORT) || 3307,
        name: process.env.DB_SQL_NAME,
        user: process.env.DB_SQL_USER,
        pass: process.env.DB_SQL_PASS,
        dialect: process.env.DB_SQL_DIALECT || 'mysql',
    },

    mongo: {
        uri: process.env.DB_MONGO_URI,
    },

    server: {
        port: parseInt(process.env.PORT) || 3000,
        env: process.env.NODE_ENV || 'development'
    },
};


