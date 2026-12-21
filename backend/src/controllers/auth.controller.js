const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { getPrisma } = require('../config/prisma')
const { getJwtSecret } = require('../middlewares/auth.middleware')

const DEMO_EMAIL = 'demo@leadflow.ai'
const DEMO_NAME = 'Demo User'

const signToken = (user) => {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            name: user.name,
            isDemo: user.isDemo
        },
        getJwtSecret(),
        { expiresIn: '7d' }
    )
}

const sanitizeUser = (user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    isDemo: user.isDemo
})

const register = async (req, res) => {
    const { email, name, password } = req.body || {}

    if (!email || !name || !password) {
        const error = new Error('Name, email, and password are required')
        error.statusCode = 400
        throw error
    }

    if (String(password).length < 6) {
        const error = new Error('Password must be at least 6 characters')
        error.statusCode = 400
        throw error
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const db = getPrisma()

    const existing = await db.orm.public.User
        .where({ email: normalizedEmail })
        .first()

    if (existing) {
        const error = new Error('An account with this email already exists')
        error.statusCode = 409
        throw error
    }

    const passwordHash = await bcrypt.hash(String(password), 10)
    const user = await db.orm.public.User.create({
        email: normalizedEmail,
        name: String(name).trim(),
        passwordHash,
        isDemo: false
    })

    const token = signToken(user)
    return res.status(201).json({
        success: true,
        token,
        user: sanitizeUser(user)
    })
}

const login = async (req, res) => {
    const { email, password } = req.body || {}

    if (!email || !password) {
        const error = new Error('Email and password are required')
        error.statusCode = 400
        throw error
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const db = getPrisma()

    const user = await db.orm.public.User
        .where({ email: normalizedEmail })
        .first()

    if (!user) {
        const error = new Error('Invalid email or password')
        error.statusCode = 401
        throw error
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash)
    if (!isMatch) {
        const error = new Error('Invalid email or password')
        error.statusCode = 401
        throw error
    }

    const token = signToken(user)
    return res.status(200).json({
        success: true,
        token,
        user: sanitizeUser(user)
    })
}

const demoLogin = async (req, res) => {
    const db = getPrisma()

    let user = await db.orm.public.User
        .where({ email: DEMO_EMAIL })
        .first()

    if (!user) {
        const passwordHash = await bcrypt.hash('demo-password-not-used', 10)
        user = await db.orm.public.User.create({
            email: DEMO_EMAIL,
            name: DEMO_NAME,
            passwordHash,
            isDemo: true
        })
    }

    const token = signToken(user)
    return res.status(200).json({
        success: true,
        token,
        user: sanitizeUser(user)
    })
}

const me = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    })
}

module.exports = {
    register,
    login,
    demoLogin,
    me
}
