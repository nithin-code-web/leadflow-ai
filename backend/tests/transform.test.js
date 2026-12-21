const test = require('node:test')
const assert = require('node:assert/strict')
const { transformRows } = require('../src/services/transform.service')

test('transformRows maps standard fields and omits unknown columns', () => {
    const rows = [
        { Name: 'Jane Doe', Mail: 'jane@acme.com', Extra: 'ignored' }
    ]
    const mapping = {
        Name: 'fullName',
        Mail: 'email',
        Extra: 'unknown'
    }

    const records = transformRows(rows, mapping)
    assert.equal(records.length, 1)
    assert.equal(records[0].fullName, 'Jane Doe')
    assert.equal(records[0].email, 'jane@acme.com')
    assert.equal(records[0].company, '')
    assert.equal(records[0].Extra, undefined)
})

test('transformRows merges multiple columns mapped to the same field', () => {
    const rows = [
        { 'First Name': 'Jane', 'Last Name': 'Doe', Email: 'jane@acme.com' }
    ]
    const mapping = {
        'First Name': 'fullName',
        'Last Name': 'fullName',
        Email: 'email'
    }

    const records = transformRows(rows, mapping)
    assert.equal(records[0].fullName, 'Jane Doe')
})

test('transformRows throws on invalid rows or mapping types', () => {
    assert.throws(() => transformRows('not-an-array', {}), /rows must be an array/)
    assert.throws(() => transformRows([], null), /mapping must be an object/)
})
