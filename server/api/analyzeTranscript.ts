import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod.mjs'
import { z } from 'zod'
import type { AIExtractionResult, Trial } from '../types'

export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    const transcript: string | undefined = body?.transcript

    if (!transcript) {
        return createError({ statusCode: 400, statusMessage: 'transcript is required in the request body' })
    }

    try {
        const aiExtractedData: AIExtractionResult = await doAIAnalysis(transcript)

        console.log('AI Extracted Data:', aiExtractedData);

        const trials: Trial[] = await fetchTrials(aiExtractedData, 10)

        return { trials }
    } catch (err: any) {
        console.error('analyzeTranscript error:', err);
        return createError({ statusCode: 500, statusMessage: 'Unexpected error occurred' })
    }
})

const promptResultSchema = z.object({
    patient_age: z.number().int().min(0).nullable().optional(),
    patient_sex: z.enum(['male', 'female']).nullable().optional(),
    conditions: z.array(z.string()).nullable().optional(),
    interventions: z.array(z.string()).nullable().optional(),
    treatments: z.array(z.string()).nullable().optional(),
    locations_preference: z.array(z.string()).nullable().optional()
}).strict()

async function doAIAnalysis(transcript: string): Promise<AIExtractionResult> {
    const OPENAI_KEY = process.env.OPENAI_API_KEY
    if (!OPENAI_KEY) {
        throw createError({ statusCode: 500, statusMessage: 'OPENAI_API_KEY not set in environment' })
    }

    const SYSTEM_PROMPT = `You are a structured-extraction assistant. Your only task is to extract clinical fields from the provided transcript and output exactly one JSON object that conforms to the supplied JSON schema. Output nothing except the JSON object (no explanation, no markdown, no line prefixes). If a field is unknown, set null (for single values) or an empty array (for lists). Standardize sex values to "male" or "female" where possible. Standarize age values to an integer number of years. For dates, prefer ISO YYYY-MM-DD when available; otherwise null.`
    const openai = new OpenAI({ apiKey: OPENAI_KEY })

    const response = await openai.responses.parse({
        // Lock to specific model snapshot for consistent behavior
        model: 'gpt-4o-mini-2024-07-18',
        instructions: SYSTEM_PROMPT,
        input: [
            { role: 'user', content: transcript }
        ],
        temperature: 0,
        text: { format: zodTextFormat(promptResultSchema, 'study_extraction') }
    })

    //TODO: beef up error handling
    if (response.status === "incomplete" && response.incomplete_details?.reason === "max_output_tokens") {
        // Handle the case where the model did not return a complete response
        throw new Error("Incomplete response");
    } else if (response.error) {
        throw new Error("Error response")
    }

    // Cast to the extraction result type; the Zod formatting should ensure shape.
    return response.output_parsed as AIExtractionResult;
}

// Use the shared type for the AI extracted data and return typed trials
async function fetchTrials(aiExtractedData: AIExtractionResult, maxResults: number): Promise<Trial[]> {
    const baseUrl = 'https://clinicaltrials.gov/api/v2/studies'


    const params = new URLSearchParams()
    // Request JSON and limit the page size to the requested max results
    params.set('format', 'json')
    params.set('sort', '@relevance')
    params.set('pageSize', String(maxResults))
    // Assuming trials that are completed or not recruiting are not relevant
    params.set('filter.overallStatus', ['ENROLLING_BY_INVITATION', 'NOT_YET_RECRUITING', 'RECRUITING', 'SUSPENDED', 'AVAILABLE', 'TEMPORARILY_NOT_AVAILABLE', 'APPROVED_FOR_MARKETING', 'UNKNOWN'].join('|'))

    // Build search params from the extracted AI data.
    // Conditions -> query.cond
    if (Array.isArray(aiExtractedData.conditions) && aiExtractedData.conditions.length) {
        params.set('query.cond', aiExtractedData.conditions.join(' OR '))
    }

    // Location preferences -> query.locn
    if (Array.isArray(aiExtractedData.locations_preference) && aiExtractedData.locations_preference.length) {
        params.set('query.locn', aiExtractedData.locations_preference.join(' OR '))
    }

    // Interventions and treatments -> query.intr
    let interventionParts = [];
    if (Array.isArray(aiExtractedData.interventions) && aiExtractedData.interventions.length) {
        interventionParts.push(...aiExtractedData.interventions)
    }
    if (Array.isArray(aiExtractedData.treatments) && aiExtractedData.treatments.length) {
        interventionParts.push(...aiExtractedData.treatments)
    }
    if (interventionParts.length) {
        params.set('query.intr', interventionParts.join(' OR '))
    }

    // Age and sex -> filter.advanced
    let advancedParts = [];
    if (aiExtractedData.patient_age) {
        advancedParts.push(`AREA[MinimumAge]RANGE[MIN, ${aiExtractedData.patient_age} years] AND AREA[MaximumAge]RANGE[${aiExtractedData.patient_age} years, MAX]`);
    }
    if (aiExtractedData.patient_sex) {
        advancedParts.push(`(AREA[Sex]${aiExtractedData.patient_sex.toUpperCase()} OR AREA[Sex]ALL)`)
    }
    if (advancedParts.length) {
        params.set('filter.advanced', advancedParts.join(' AND '));
    }


    const url = `${baseUrl}?${params.toString()}`
    console.log('Fetching ClinicalTrials.gov with URL:', url)

    try {
        const res = await fetch(url)
        if (!res.ok) {
            throw new Error(`ClinicalTrials.gov API error: ${res.status} ${res.statusText}`)
        }

        const data = await res.json()
        const studies = data?.studies

        if (!Array.isArray(studies)) return []

        // Map to a compact, predictable trial object while keeping the raw
        // record so callers can access other fields if needed.
            const trials = studies.map((s: any) => {
            const nctId = s.protocolSection?.identificationModule?.nctId
            return {
                title: s.protocolSection?.identificationModule?.briefTitle,
                conditions: s.protocolSection?.conditionsModule?.conditions ?? [],
                interventions: s.protocolSection?.armsInterventionsModule?.interventions ?? [],
                locations: s.protocolSection?.contactsLocationsModule?.locations ?? [],
                status: s.protocolSection?.statusModule?.overallStatus,
                csvUrl: `https://clinicaltrials.gov/api/v2/studies/${nctId}?format=csv`
            }
        })
            return trials as Trial[]
    } catch (err: any) {
        throw new Error(`fetchTrials failed: ${err?.message ?? String(err)}`)
    }
}