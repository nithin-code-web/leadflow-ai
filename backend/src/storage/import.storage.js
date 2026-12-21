const { randomUUID } = require('crypto')
const { getPrisma } = require('../config/prisma')
const { getPool } = require('../config/db')

const createImportPreview = async ({ userId, filename, headers, rows, totalRows }) => {
    const db = getPrisma()
    return db.orm.public.Import.create({
        userId,
        filename: filename || 'upload.csv',
        status: 'previewed',
        headers,
        rawRows: rows,
        totalRows
    })
}

const getImportByIdForUser = async (importId, userId) => {
    const db = getPrisma()
    const importRecord = await db.orm.public.Import
        .where({ id: importId })
        .first()

    if (!importRecord) {
        const error = new Error('Import not found')
        error.statusCode = 404
        throw error
    }

    if (importRecord.userId !== userId) {
        const error = new Error('You do not have permission to access this import')
        error.statusCode = 403
        throw error
    }

    return importRecord
}

const saveImportResults = async ({ importId, details, records, errors = [], duplicateCount = 0 }) => {
    const pool = getPool()
    const client = await pool.connect()

    try {
        await client.query('BEGIN')

        await client.query('DELETE FROM "import_mappings" WHERE "importId" = $1', [importId])
        await client.query('DELETE FROM "import_records" WHERE "importId" = $1', [importId])
        await client.query('DELETE FROM "import_errors" WHERE "importId" = $1', [importId])

        for (const item of details) {
            await client.query(
                `INSERT INTO "import_mappings" ("id", "importId", "sourceHeader", "targetField", "status", "isUserEdited")
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    randomUUID(),
                    importId,
                    item.sourceHeader,
                    item.targetField,
                    item.status,
                    Boolean(item.isUserEdited)
                ]
            )
        }

        for (let i = 0; i < records.length; i++) {
            const r = records[i]
            await client.query(
                `INSERT INTO "import_records"
                 ("id", "importId", "rowIndex", "fullName", "email", "phone", "company", "city", "state", "country", "leadStatus", "source", "notes", "isDuplicate")
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
                [
                    randomUUID(),
                    importId,
                    i + 1,
                    r.fullName || '',
                    r.email || '',
                    r.phone || '',
                    r.company || '',
                    r.city || '',
                    r.state || '',
                    r.country || '',
                    r.leadStatus || '',
                    r.source || '',
                    r.notes || '',
                    Boolean(r.isDuplicate)
                ]
            )
        }

        for (const err of errors) {
            await client.query(
                `INSERT INTO "import_errors" ("id", "importId", "rowIndex", "field", "errorCode", "message", "rawRow")
                 VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
                [
                    randomUUID(),
                    importId,
                    err.rowIndex,
                    err.field || '',
                    err.errorCode,
                    err.message,
                    JSON.stringify(err.rawRow || {})
                ]
            )
        }

        await client.query(
            `UPDATE "imports"
             SET "status" = 'completed', "cleanCount" = $1, "errorCount" = $2, "duplicateCount" = $3, "updatedAt" = NOW()
             WHERE "id" = $4`,
            [records.length, errors.length, duplicateCount, importId]
        )

        await client.query('COMMIT')
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

const listUserImports = async (userId) => {
    const pool = getPool()
    const result = await pool.query(
        `SELECT "id", "filename", "status", "headers", "totalRows", "cleanCount", "errorCount", "duplicateCount", "createdAt", "updatedAt"
         FROM "imports"
         WHERE "userId" = $1
         ORDER BY "createdAt" DESC
         LIMIT 50`,
        [userId]
    )
    return result.rows
}

const getImportDetailsForUser = async (importId, userId) => {
    const importRecord = await getImportByIdForUser(importId, userId)
    const pool = getPool()

    const mappingsResult = await pool.query(
        `SELECT "id", "sourceHeader", "targetField", "status", "isUserEdited"
         FROM "import_mappings"
         WHERE "importId" = $1`,
        [importId]
    )

    return {
        id: importRecord.id,
        filename: importRecord.filename,
        status: importRecord.status,
        headers: importRecord.headers,
        totalRows: importRecord.totalRows,
        cleanCount: importRecord.cleanCount,
        errorCount: importRecord.errorCount,
        duplicateCount: importRecord.duplicateCount,
        createdAt: importRecord.createdAt,
        updatedAt: importRecord.updatedAt,
        mappings: mappingsResult.rows
    }
}

const getImportRecordsForUser = async (importId, userId, { search = '', page = 1, limit = 10 } = {}) => {
    await getImportByIdForUser(importId, userId)
    const pool = getPool()

    const safePage = Math.max(1, Number(page) || 1)
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10))
    const offset = (safePage - 1) * safeLimit
    const trimmedSearch = String(search || '').trim()

    const params = [importId]
    let whereClause = `"importId" = $1`

    if (trimmedSearch) {
        params.push(`%${trimmedSearch}%`)
        whereClause += ` AND (
            "fullName" ILIKE $2 OR
            "email" ILIKE $2 OR
            "phone" ILIKE $2 OR
            "company" ILIKE $2 OR
            "city" ILIKE $2 OR
            "state" ILIKE $2 OR
            "country" ILIKE $2 OR
            "leadStatus" ILIKE $2 OR
            "source" ILIKE $2 OR
            "notes" ILIKE $2
        )`
    }

    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total FROM "import_records" WHERE ${whereClause}`,
        params
    )
    const total = countResult.rows[0]?.total || 0

    const dataParams = [...params, safeLimit, offset]
    const limitParam = `$${params.length + 1}`
    const offsetParam = `$${params.length + 2}`

    const rowsResult = await pool.query(
        `SELECT "id", "rowIndex", "fullName", "email", "phone", "company", "city", "state", "country", "leadStatus", "source", "notes", "isDuplicate"
         FROM "import_records"
         WHERE ${whereClause}
         ORDER BY "rowIndex" ASC
         LIMIT ${limitParam} OFFSET ${offsetParam}`,
        dataParams
    )

    return {
        records: rowsResult.rows,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
    }
}

const getAllImportRecordsForExport = async (importId, userId) => {
    const importRecord = await getImportByIdForUser(importId, userId)
    const pool = getPool()

    const result = await pool.query(
        `SELECT "fullName", "email", "phone", "company", "city", "state", "country", "leadStatus", "source", "notes"
         FROM "import_records"
         WHERE "importId" = $1
         ORDER BY "rowIndex" ASC`,
        [importId]
    )

    return {
        filename: importRecord.filename,
        records: result.rows
    }
}

const getImportErrorsForUser = async (importId, userId) => {
    const importRecord = await getImportByIdForUser(importId, userId)
    const pool = getPool()

    const result = await pool.query(
        `SELECT "id", "rowIndex", "field", "errorCode", "message", "rawRow"
         FROM "import_errors"
         WHERE "importId" = $1
         ORDER BY "rowIndex" ASC`,
        [importId]
    )

    return {
        filename: importRecord.filename,
        errors: result.rows
    }
}

const getExistingMappingsMap = async (importId) => {
    const pool = getPool()
    const result = await pool.query(
        `SELECT "sourceHeader", "targetField", "isUserEdited"
         FROM "import_mappings"
         WHERE "importId" = $1`,
        [importId]
    )
    const map = {}
    for (const row of result.rows) {
        map[row.sourceHeader] = row
    }
    return map
}

module.exports = {
    createImportPreview,
    getImportByIdForUser,
    saveImportResults,
    listUserImports,
    getImportDetailsForUser,
    getImportRecordsForUser,
    getAllImportRecordsForExport,
    getImportErrorsForUser,
    getExistingMappingsMap
}
