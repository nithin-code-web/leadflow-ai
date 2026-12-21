const { getImportByIdForUser, saveImportResults } = require('../../storage/import.storage')
const { buildHeaderMappingPrompt } = require('../../prompts/headerMapping.prompt')
const { generateGeminiResponse } = require('../ai/gemini.service')
const { transformRows } = require('../transform.service')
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

    const records = transformRows(rows, validatedMapping.fieldMapping)

    await saveImportResults({
        importId,
        details: validatedMapping.details,
        records
    })

    return {
        headers,
        mapping: validatedMapping,
        records
    }
}

module.exports = {
    processImport
}
