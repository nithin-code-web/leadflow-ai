const dns = require('dns')
const net = require('net')
dns.setDefaultResultOrder('ipv4first')
net.setDefaultAutoSelectFamily(false)
const path = require('path')
require('dotenv').config({ quiet: true })
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.local'), quiet: true })
const cors = require('cors')
const helmet = require('helmet')
const express = require('express')

const authRouter = require('./routes/auth.routes')
const previewRouter = require('./routes/preview.routes')
const importRouter = require('./routes/import.routes')
const { apiLimiter, importLimiter } = require('./middlewares/rateLimit.middleware')
const { errorMiddleware } = require('./middlewares/error.middleware')
const { checkDbHealth } = require('./config/db')

const app = express()

app.set('trust proxy', 1)
app.use(helmet())

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no Origin header (e.g. curl, Postman, health checks)
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true)
        }
        const error = new Error('Not allowed by CORS')
        error.statusCode = 403
        return callback(error)
    }
}))

app.use(express.json())

app.use('/api/v1', apiLimiter)
app.use('/api/v1/preview', importLimiter)
app.use('/api/v1/import', importLimiter)
app.use('/api/v1', authRouter, previewRouter, importRouter)

app.get('/', async (req, res, next) => {
    try {
        await checkDbHealth()
        return res.status(200).json({
            success: true,
            message: 'LeadFlow AI Backend is running..',
            database: 'connected'
        })
    } catch (error) {
        error.statusCode = 503
        error.message = 'Database connection failed'
        return next(error)
    }
})

app.use(errorMiddleware)

module.exports = app
