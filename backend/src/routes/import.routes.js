const express = require('express')
const router = express.Router()
const { importCsvFile } = require('../controllers/import.controller')
const {
    listImports,
    getImportDetails,
    getImportRecords,
    exportImportRecords
} = require('../controllers/imports.controller')
const { requireAuth } = require('../middlewares/auth.middleware')

router.post('/import', requireAuth, importCsvFile)
router.get('/imports', requireAuth, listImports)
router.get('/imports/:id', requireAuth, getImportDetails)
router.get('/imports/:id/records', requireAuth, getImportRecords)
router.get('/imports/:id/export', requireAuth, exportImportRecords)

module.exports = router
