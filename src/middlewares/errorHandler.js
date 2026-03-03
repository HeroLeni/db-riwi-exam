function errorHandler(err, req, res, next) {
    const statusCode = err.statusCode || err.status || 500;

    console.error(`[ERROR] ${req_method} ${req.originalUrl}`, err.message);

    res.status(statusCode).json({
        success: false,
        message: err.message || 'internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
}

module.exports = errorHandler;