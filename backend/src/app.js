require('dotenv').config({ quiet: true })
const cors = require('cors')
const helmet = require('helmet')
const express = require('express')

const previewRouter = require('./routes/preview.routes')
const importRouter = require('./routes/import.routes')
const { apiLimiter, importLimiter } = require('./middlewares/rateLimit.middleware')
const { errorMiddleware } = require('./middlewares/error.middleware')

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
app.use('/api/v1', previewRouter, importRouter)

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'LeadFlow AI Backend is running..'
    })
})

app.use(errorMiddleware)

module.exports = app
