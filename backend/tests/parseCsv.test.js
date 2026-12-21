const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { parseCsvFile } = require('../src/services/csv/parseCsv.service')

const withTempCsv = async (content, fn) => {
    const filePath = path.join(os.tmpdir(), `leadflow-test-${Date.now()}-${Math.random()}.csv`)
    await fs.writeFile(filePath, content, 'utf8')
    try {
        return await fn(filePath)
    } finally {
        await fs.unlink(filePath).catch(() => {})
    }
}

test('parseCsvFile parses valid CSV and trims headers/values', async () => {
    await withTempCsv(' Name , Email \n Alice , alice@example.com \n', async (filePath) => {
        const result = await parseCsvFile(filePath)
        assert.deepEqual(result.headers, ['Name', 'Email'])
        assert.equal(result.totalRows, 1)
        assert.deepEqual(result.rows[0], { Name: 'Alice', Email: 'alice@example.com' })
    })
})

test('parseCsvFile strips UTF-8 BOM from Excel CSVs', async () => {
    await withTempCsv('\uFEFFName,Email\nBob,bob@example.com\n', async (filePath) => {
        const result = await parseCsvFile(filePath)
        assert.deepEqual(result.headers, ['Name', 'Email'])
        assert.equal(result.rows[0].Name, 'Bob')
    })
})

test('parseCsvFile throws 400 on blank CSV', async () => {
    await withTempCsv('   \n  ', async (filePath) => {
        await assert.rejects(
            () => parseCsvFile(filePath),
            (err) => err.statusCode === 400 && err.message === 'CSV file is empty'
        )
    })
})

test('parseCsvFile throws 400 when only headers exist', async () => {
    await withTempCsv('Name,Email\n', async (filePath) => {
        await assert.rejects(
            () => parseCsvFile(filePath),
            (err) => err.statusCode === 400 && err.message === 'CSV file is empty'
        )
    })
})
