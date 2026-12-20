const errorMiddleware = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error)
    }

    console.error(`[Error] ${req.method} ${req.originalUrl}:`, error)

    const statusCode = error.statusCode || error.status || 500
    const isExposed = Boolean(error.statusCode || error.status)

    return res.status(statusCode).json({
        success: false,
        message: isExposed ? error.message : 'Internal server error'
    })
}

module.exports = {
    errorMiddleware
}
