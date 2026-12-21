const express = require('express')
const router = express.Router()
const { importCsvFile } = require('../controllers/import.controller')
const {
    listImports,
    getImportDetails,
    getImportRecords,
    exportImportRecords,
    updateImportMapping,
    getImportErrors,
    exportImportErrors
} = require('../controllers/imports.controller')
const { requireAuth } = require('../middlewares/auth.middleware')

router.post('/import', requireAuth, importCsvFile)
router.get('/imports', requireAuth, listImports)
router.get('/imports/:id', requireAuth, getImportDetails)
router.patch('/imports/:id/mapping', requireAuth, updateImportMapping)
router.get('/imports/:id/records', requireAuth, getImportRecords)
router.get('/imports/:id/export', requireAuth, exportImportRecords)
router.get('/imports/:id/errors', requireAuth, getImportErrors)
router.get('/imports/:id/errors/export', requireAuth, exportImportErrors)

module.exports = router
