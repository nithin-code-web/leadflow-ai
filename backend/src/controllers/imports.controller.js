const Papa = require('papaparse')
const {
    listUserImports,
    getImportDetailsForUser,
    getImportRecordsForUser,
    getAllImportRecordsForExport
} = require('../storage/import.storage')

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

module.exports = {
    listImports,
    getImportDetails,
    getImportRecords,
    exportImportRecords
}
