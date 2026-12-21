const jwt = require('jsonwebtoken')

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET
    if (!secret) {
        const error = new Error('JWT_SECRET is required')
        error.statusCode = 500
        throw error
    }
    return secret
}

const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null

    if (!token) {
        const error = new Error('Authentication required')
        error.statusCode = 401
        return next(error)
    }

    try {
        const payload = jwt.verify(token, getJwtSecret())
        req.user = {
            id: payload.sub,
            email: payload.email,
            name: payload.name,
            isDemo: Boolean(payload.isDemo)
        }
        return next()
    } catch {
        const error = new Error('Invalid or expired token')
        error.statusCode = 401
        return next(error)
    }
}

module.exports = {
    getJwtSecret,
    requireAuth
}
