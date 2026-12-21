const { rateLimit } = require('express-rate-limit')

// General limit for all /api/v1 routes
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.'
    }
})

// Stricter limit for CSV upload & Gemini import routes
const importLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many import requests. Please wait a few minutes and try again.'
    }
})

module.exports = {
    apiLimiter,
    importLimiter
}
