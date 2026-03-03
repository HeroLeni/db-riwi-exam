const express = require('express');
const cors = require('cors');

const productRoutes = require("./routes/product.routes");
const orderRoutes = require("./routes/order.routes");
const supplierRoutes = require("./routes/supplier.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const migrateRoutes = require("./routes/migration.routes");
const errorHandler = require("./routes/errorHandler")

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}))

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        enviroment: process.env.NODE_ENV
    });
});

app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/products', errorHandler);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`
    });
});

app.use(errorHandler);

module.exports = app;