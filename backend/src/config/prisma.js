const postgres = require('@prisma/orm-postgres/runtime').default
const { contractFromJson } = require('@prisma/orm-postgres/static')
const contractJson = require('../prisma/contract.json')

const contract = contractFromJson(contractJson)

let db = null

const getPrisma = () => {
    if (!db) {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL is required')
        }
        db = postgres({
            contract,
            url: process.env.DATABASE_URL
        })
    }
    return db
}

module.exports = {
    getPrisma
}
