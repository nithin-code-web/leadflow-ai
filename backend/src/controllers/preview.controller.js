const fs = require('fs/promises')
const { parseCsvFile } = require('../services/csv/parseCsv.service')
const { createImportPreview } = require('../storage/import.storage')

const previewCsvFile = async (req, res) => {
    const uploadedFilePath = req.file.path
    let parsedCsv

    try {
        parsedCsv = await parseCsvFile(uploadedFilePath)
    } finally {
        await fs.unlink(uploadedFilePath).catch(() => {})
    }

    const importRecord = await createImportPreview({
        userId: req.user.id,
        filename: req.file.originalname,
        headers: parsedCsv.headers,
        rows: parsedCsv.rows,
        totalRows: parsedCsv.totalRows
    })

    return res.status(200).json({
        success: true,
        importId: importRecord.id,
        filename: importRecord.filename,
        preview: parsedCsv.rows.slice(0, 5),
        headers: parsedCsv.headers,
        totalRows: parsedCsv.totalRows
    })
}

module.exports = {
    previewCsvFile
}
