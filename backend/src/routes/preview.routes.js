const express = require('express')
const router = express.Router()
const { previewCsvFile } = require('../controllers/preview.controller')
const { uploadCsvFile } = require('../middlewares/upload.middleware')
const { requireAuth } = require('../middlewares/auth.middleware')

router.post('/preview', requireAuth, uploadCsvFile, previewCsvFile)

module.exports = router
