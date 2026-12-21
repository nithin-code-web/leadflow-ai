const { z } = require('zod')
const { CRM_FIELDS } = require('../constants/crmFields')

const ALLOWED_TARGETS = new Set([...CRM_FIELDS, 'unknown'])

const geminiMappingSchema = z.object({
    fieldMapping: z.record(z.string(), z.string())
})

const validateAndClassifyMapping = (rawMapping, sourceHeaders = []) => {
    const parsed = geminiMappingSchema.safeParse(rawMapping)

    if (!parsed.success) {
        const error = new Error('Gemini mapping is invalid')
        error.statusCode = 502
        throw error
    }

    const rawFieldMapping = parsed.data.fieldMapping
    const normalizedMapping = {}
    const targetCounts = {}

    const headersToProcess = sourceHeaders.length > 0
        ? sourceHeaders
        : Object.keys(rawFieldMapping)

    for (const header of headersToProcess) {
        const candidate = rawFieldMapping[header]
        const target = typeof candidate === 'string' && ALLOWED_TARGETS.has(candidate)
            ? candidate
            : 'unknown'

        normalizedMapping[header] = target

        if (target !== 'unknown') {
            targetCounts[target] = (targetCounts[target] || 0) + 1
        }
    }

    const details = headersToProcess.map((header) => {
        const targetField = normalizedMapping[header]
        let status = 'matched'

        if (targetField === 'unknown') {
            status = 'unmapped'
        } else if (targetCounts[targetField] > 1) {
            status = 'needs_review'
        }

        return {
            sourceHeader: header,
            targetField,
            status
        }
    })

    return {
        fieldMapping: normalizedMapping,
        details
    }
}

module.exports = {
    geminiMappingSchema,
    validateAndClassifyMapping
}
