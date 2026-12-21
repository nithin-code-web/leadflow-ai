const test = require('node:test')
const assert = require('node:assert/strict')
const { validateAndClassifyMapping } = require('../src/validators/mapping.validator')

test('validateAndClassifyMapping classifies matched, needs_review, and unmapped fields', () => {
    const raw = {
        fieldMapping: {
            'First Name': 'fullName',
            'Last Name': 'fullName',
            'Email': 'email',
            'Random Col': 'inventedField'
        }
    }

    const result = validateAndClassifyMapping(raw, [
        'First Name',
        'Last Name',
        'Email',
        'Random Col'
    ])

    assert.deepEqual(result.fieldMapping, {
        'First Name': 'fullName',
        'Last Name': 'fullName',
        'Email': 'email',
        'Random Col': 'unknown'
    })

    const byHeader = Object.fromEntries(result.details.map((d) => [d.sourceHeader, d.status]))
    assert.equal(byHeader['First Name'], 'needs_review')
    assert.equal(byHeader['Last Name'], 'needs_review')
    assert.equal(byHeader['Email'], 'matched')
    assert.equal(byHeader['Random Col'], 'unmapped')
})

test('validateAndClassifyMapping rejects invalid shape with 502', () => {
    assert.throws(
        () => validateAndClassifyMapping({ wrongKey: {} }),
        (err) => err.statusCode === 502 && err.message === 'Gemini mapping is invalid'
    )
})
