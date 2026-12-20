const { GoogleGenAI } = require('@google/genai')

const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest'
const FALLBACK_GEMINI_MODEL = 'gemini-flash-lite-latest'
const DEFAULT_TIMEOUT_MS = 25000

const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) {
        const error = new Error('GEMINI_API_KEY is required')
        error.statusCode = 500
        throw error
    }

    return new GoogleGenAI({ apiKey })
}

const withTimeout = (promise, ms) => {
    let timer
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => {
                const err = new Error('AI request timed out')
                err.statusCode = 504
                reject(err)
            }, ms)
        })
    ]).finally(() => clearTimeout(timer))
}

const generateGeminiResponse = async (prompt) => {
    if (!prompt || typeof prompt !== 'string') {
        const error = new Error('Prompt is required')
        error.statusCode = 400
        throw error
    }

    const ai = getGeminiClient()
    const primaryModel = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL
    const modelsToTry = primaryModel === FALLBACK_GEMINI_MODEL
        ? [primaryModel]
        : [primaryModel, FALLBACK_GEMINI_MODEL]

    let lastError
    for (const model of modelsToTry) {
        try {
            const response = await withTimeout(
                ai.models.generateContent({
                    model,
                    contents: prompt
                }),
                DEFAULT_TIMEOUT_MS
            )
            return response.text || ''
        } catch (err) {
            lastError = err
            const code = err?.statusCode || err?.status
            const isTransient = code === 503 || code === 429 || code === 504
            if (!isTransient) {
                break
            }
        }
    }

    const status = lastError?.statusCode || lastError?.status || 502
    const wrapped = new Error(
        status === 503
            ? 'AI service is temporarily busy. Please try again in a moment.'
            : (lastError?.message || 'Gemini request failed')
    )
    wrapped.statusCode = status
    throw wrapped
}

module.exports = {
    generateGeminiResponse
}
