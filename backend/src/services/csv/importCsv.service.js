const {
    getImportByIdForUser,
    saveImportResults,
    getExistingMappingsMap
} = require('../../storage/import.storage')
const { buildHeaderMappingPrompt } = require('../../prompts/headerMapping.prompt')
const { generateGeminiResponse } = require('../ai/gemini.service')
const { transformRows } = require('../transform.service')
const { validateAndDeduplicateRows } = require('../quality.service')
const { validateAndClassifyMapping } = require('../../validators/mapping.validator')

const parseGeminiJsonResponse = (responseText) => {
    const cleanedResponse = responseText
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim()

    try {
        return JSON.parse(cleanedResponse)
    } catch {
        const parseError = new Error('Gemini returned invalid JSON')
        parseError.statusCode = 502
        throw parseError
    }
}

const processImport = async (importId, userId) => {
    const importData = await getImportByIdForUser(importId, userId)

    const headers = importData.headers
    const rows = importData.rawRows

    if (!Array.isArray(headers) || headers.length === 0) {
        const error = new Error('headers not found for import')
        error.statusCode = 400
        throw error
    }

    if (!Array.isArray(rows)) {
        const error = new Error('rows not found for import')
        error.statusCode = 400
        throw error
    }

    const prompt = buildHeaderMappingPrompt(headers)
    const geminiResponse = await generateGeminiResponse(prompt)
    const rawMapping = parseGeminiJsonResponse(geminiResponse)
    const validatedMapping = validateAndClassifyMapping(rawMapping, headers)

    const transformed = transformRows(rows, validatedMapping.fieldMapping)
    const quality = validateAndDeduplicateRows(transformed, rows)

    await saveImportResults({
        importId,
        details: validatedMapping.details,
        records: quality.cleanRecords,
        errors: quality.errors,
        duplicateCount: quality.duplicateCount
    })

    return {
        headers,
        mapping: validatedMapping,
        records: quality.cleanRecords,
        errors: quality.errors,
        stats: {
            totalRows: rows.length,
            cleanCount: quality.cleanCount,
            errorCount: quality.errorCount,
            duplicateCount: quality.duplicateCount
        }
    }
}

const retransformImportWithMapping = async (importId, userId, fieldMapping) => {
    const importData = await getImportByIdForUser(importId, userId)
    const headers = importData.headers
    const rows = importData.rawRows

    const previousMap = await getExistingMappingsMap(importId)
    const validatedMapping = validateAndClassifyMapping({ fieldMapping }, headers)

    const detailsWithEdited = validatedMapping.details.map((item) => {
        const prev = previousMap[item.sourceHeader]
        const changed = prev ? prev.targetField !== item.targetField : true
        return {
            ...item,
            isUserEdited: Boolean(prev?.isUserEdited) || changed
        }
    })

    const finalMapping = {
        fieldMapping: validatedMapping.fieldMapping,
        details: detailsWithEdited
    }

    const transformed = transformRows(rows, finalMapping.fieldMapping)
    const quality = validateAndDeduplicateRows(transformed, rows)

    await saveImportResults({
        importId,
        details: finalMapping.details,
        records: quality.cleanRecords,
        errors: quality.errors,
        duplicateCount: quality.duplicateCount
    })

    return {
        headers,
        mapping: finalMapping,
        records: quality.cleanRecords,
        errors: quality.errors,
        stats: {
            totalRows: rows.length,
            cleanCount: quality.cleanCount,
            errorCount: quality.errorCount,
            duplicateCount: quality.duplicateCount
        }
    }
}

module.exports = {
    processImport,
    retransformImportWithMapping
}
