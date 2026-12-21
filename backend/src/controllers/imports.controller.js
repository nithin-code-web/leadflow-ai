const Papa = require('papaparse')
const {
    listUserImports,
    getImportDetailsForUser,
    getImportRecordsForUser,
    getAllImportRecordsForExport,
    getImportErrorsForUser
} = require('../storage/import.storage')
const { retransformImportWithMapping } = require('../services/csv/importCsv.service')

const listImports = async (req, res) => {
    const imports = await listUserImports(req.user.id)
    return res.status(200).json({
        success: true,
        imports
    })
}

const getImportDetails = async (req, res) => {
    const details = await getImportDetailsForUser(req.params.id, req.user.id)
    return res.status(200).json({
        success: true,
        import: details
    })
}

const getImportRecords = async (req, res) => {
    const { search = '', page = 1, limit = 10 } = req.query
    const data = await getImportRecordsForUser(req.params.id, req.user.id, {
        search,
        page,
        limit
    })

    return res.status(200).json({
        success: true,
        ...data
    })
}

const exportImportRecords = async (req, res) => {
    const format = String(req.query.format || 'csv').toLowerCase()
    const { filename, records } = await getAllImportRecordsForExport(req.params.id, req.user.id)
    const baseName = filename.replace(/\.csv$/i, '') || 'leadflow-export'

    if (format === 'json') {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Content-Disposition', `attachment; filename="${baseName}-cleaned.json"`)
        return res.status(200).send(JSON.stringify(records, null, 2))
    }

    const csv = Papa.unparse(records)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}-cleaned.csv"`)
    return res.status(200).send(csv)
}

const updateImportMapping = async (req, res) => {
    const { fieldMapping } = req.body || {}

    if (!fieldMapping || typeof fieldMapping !== 'object' || Array.isArray(fieldMapping)) {
        const error = new Error('fieldMapping object is required')
        error.statusCode = 400
        throw error
    }

    const result = await retransformImportWithMapping(req.params.id, req.user.id, fieldMapping)

    return res.status(200).json({
        success: true,
        importId: req.params.id,
        mapping: result.mapping,
        records: result.records,
        errors: result.errors,
        stats: result.stats
    })
}

const getImportErrors = async (req, res) => {
    const data = await getImportErrorsForUser(req.params.id, req.user.id)
    return res.status(200).json({
        success: true,
        errors: data.errors
    })
}

const exportImportErrors = async (req, res) => {
    const { filename, errors } = await getImportErrorsForUser(req.params.id, req.user.id)
    const baseName = filename.replace(/\.csv$/i, '') || 'leadflow-export'

    const rows = errors.map((err) => ({
        rowIndex: err.rowIndex,
        field: err.field,
        errorCode: err.errorCode,
        message: err.message,
        rawRow: JSON.stringify(err.rawRow || {})
    }))

    const csv = Papa.unparse(rows)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}-errors.csv"`)
    return res.status(200).send(csv)
}

module.exports = {
    listImports,
    getImportDetails,
    getImportRecords,
    exportImportRecords,
    updateImportMapping,
    getImportErrors,
    exportImportErrors
}
