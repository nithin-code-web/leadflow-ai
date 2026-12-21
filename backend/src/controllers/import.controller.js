const { processImport } = require('../services/csv/importCsv.service')

const importCsvFile = async (req, res) => {
    const { importId } = req.body || {}

    if (!importId) {
        const error = new Error('importId is required')
        error.statusCode = 400
        throw error
    }

    const result = await processImport(importId, req.user.id)

    return res.status(200).json({
        success: true,
        mapping: result.mapping,
        importId,
        records: result.records,
        errors: result.errors,
        stats: result.stats
    })
}

module.exports = {
    importCsvFile
}
