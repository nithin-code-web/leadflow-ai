const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const normalizePhoneDigits = (phone) => String(phone || '').replace(/\D/g, '')

/**
 * Validates transformed CRM records and detects in-file duplicates.
 * Returns cleanRecords (for import_records) and errors (for import_errors).
 */
const validateAndDeduplicateRows = (records, rawRows = []) => {
    const cleanRecords = []
    const errors = []
    const seenEmails = new Set()
    const seenPhones = new Set()
    let duplicateCount = 0

    records.forEach((record, index) => {
        const rowIndex = index + 1
        const rawRow = rawRows[index] || {}
        const email = String(record.email || '').trim()
        const phone = String(record.phone || '').trim()
        const fullName = String(record.fullName || '').trim()

        if (!fullName && !email) {
            errors.push({
                rowIndex,
                field: 'fullName',
                errorCode: 'MISSING_CONTACT',
                message: 'Row must have at least a fullName or email',
                rawRow
            })
            return
        }

        if (email && !EMAIL_REGEX.test(email)) {
            errors.push({
                rowIndex,
                field: 'email',
                errorCode: 'INVALID_EMAIL',
                message: `Invalid email format: "${email}"`,
                rawRow
            })
            return
        }

        const phoneDigits = normalizePhoneDigits(phone)
        if (phone && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
            errors.push({
                rowIndex,
                field: 'phone',
                errorCode: 'INVALID_PHONE',
                message: `Invalid phone number: "${phone}"`,
                rawRow
            })
            return
        }

        const normalizedEmail = email.toLowerCase()
        if (normalizedEmail && seenEmails.has(normalizedEmail)) {
            duplicateCount++
            errors.push({
                rowIndex,
                field: 'email',
                errorCode: 'DUPLICATE_EMAIL',
                message: `Duplicate email in file: "${email}"`,
                rawRow
            })
            return
        }

        if (phoneDigits && seenPhones.has(phoneDigits)) {
            duplicateCount++
            errors.push({
                rowIndex,
                field: 'phone',
                errorCode: 'DUPLICATE_PHONE',
                message: `Duplicate phone in file: "${phone}"`,
                rawRow
            })
            return
        }

        if (normalizedEmail) seenEmails.add(normalizedEmail)
        if (phoneDigits) seenPhones.add(phoneDigits)

        cleanRecords.push(record)
    })

    return {
        cleanRecords,
        errors,
        cleanCount: cleanRecords.length,
        errorCount: errors.length,
        duplicateCount
    }
}

module.exports = {
    validateAndDeduplicateRows
}
