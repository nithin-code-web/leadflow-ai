const { Pool } = require('pg')

let pool = null

const getPool = () => {
    if (!pool) {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL is required')
        }
        pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 5,
            connectionTimeoutMillis: 15000
        })
    }
    return pool
}

const checkDbHealth = async () => {
    const result = await getPool().query('SELECT 1 AS ok')
    return result.rows[0]?.ok === 1
}

const closePool = async () => {
    if (pool) {
        await pool.end()
        pool = null
    }
}

module.exports = {
    getPool,
    checkDbHealth,
    closePool
}
