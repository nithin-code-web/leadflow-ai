const express = require('express')
const router = express.Router()
const { register, login, demoLogin, me } = require('../controllers/auth.controller')
const { requireAuth } = require('../middlewares/auth.middleware')

router.post('/auth/register', register)
router.post('/auth/login', login)
router.post('/auth/demo', demoLogin)
router.get('/auth/me', requireAuth, me)

module.exports = router
