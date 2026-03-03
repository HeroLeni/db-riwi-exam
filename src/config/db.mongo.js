const mongoose = require('mongoose');
const env = require('./env');

async function connectMongo() {
    try {
        await mongoose.connect(env.mongoo.uri)

        mongoose.connection.on('error', (err) => {
            console.error("Mongo DB Connection Error:", err.message);
        });

        mongoose.connection.on('disconnected', () => {
            console.warn("Mongo is disconnected");
        });
    } catch (error) {
        console.error("mongodb initial connection failed:", error.message);
        throw error;
    }
}

module.exports = connectMongo;