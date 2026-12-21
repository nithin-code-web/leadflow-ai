const test = require('node:test')
const assert = require('node:assert/strict')
const { validateAndDeduplicateRows } = require('../src/services/quality.service')

test('validateAndDeduplicateRows separates clean rows, invalid rows, and duplicates', () => {
    const records = [
        { fullName: 'Jane Doe', email: 'jane@acme.com', phone: '555-010-1234' },
        { fullName: 'Bad Email', email: 'not-an-email', phone: '5550109999' },
        { fullName: 'Bad Phone', email: 'ok@acme.com', phone: '123' },
        { fullName: '', email: '', phone: '5550101111' },
        { fullName: 'Jane Dup', email: 'JANE@acme.com', phone: '9998887777' },
        { fullName: 'Phone Dup', email: 'other@acme.com', phone: '(555) 010-1234' }
    ]

    const result = validateAndDeduplicateRows(records, records)

    assert.equal(result.cleanCount, 1)
    assert.equal(result.errorCount, 5)
    assert.equal(result.duplicateCount, 2)
    assert.equal(result.cleanRecords[0].fullName, 'Jane Doe')

    const codes = result.errors.map((e) => e.errorCode)
    assert.deepEqual(codes, [
        'INVALID_EMAIL',
        'INVALID_PHONE',
        'MISSING_CONTACT',
        'DUPLICATE_EMAIL',
        'DUPLICATE_PHONE'
    ])
})
