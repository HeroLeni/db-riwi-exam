const app = require('./src/app');
const sequelize = require('./src/config/db.sql');
const connectMongo = require('./src/config/db.mongo');
const env = require('./src/config/env');

const PORT = env.server.port || 3000;

async function startServer() {
  try {
    console.log('Connecting to SQL database...');
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log('SQL database connected & synced.');

    console.log('Connecting to MongoDB...');
    await connectMongo();
    console.log('MongoDB connected.');

    app.listen(PORT, () => {
      console.log('');
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${env.server.env}`);
      console.log(`URL: http://localhost:${PORT}`);
      console.log('');
      console.log('Available endpoints:');
      console.log(`   GET    http://localhost:${PORT}/api/products`);
      console.log(`   POST   http://localhost:${PORT}/api/products`);
      console.log(`   PUT    http://localhost:${PORT}/api/products/:id`);
      console.log(`   DELETE http://localhost:${PORT}/api/products/:id`);
      console.log(`   GET    http://localhost:${PORT}/api/orders`);
      console.log(`   GET    http://localhost:${PORT}/api/suppliers`);
      console.log(`   GET    http://localhost:${PORT}/api/analytics/suppliers`);
      console.log(`   GET    http://localhost:${PORT}/api/analytics/customer/:id`);
      console.log(`   GET    http://localhost:${PORT}/api/analytics/top-products`);
      console.log(`   POST   http://localhost:${PORT}/api/migrate`);
      console.log('');
    });

  } catch (error) {
    console.error('Failed to start server:');
    console.error(error.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error.message);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  await sequelize.close();
  console.log('SQL connection closed.');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received. Shutting down gracefully...');
  await sequelize.close();
  console.log('SQL connection closed.');
  process.exit(0);
});

startServer();