import { getSharedCache } from '@/app/lib/sharedCaching'
import { NextResponse } from 'next/server'
import { Valuation_URL } from './constants'

// HM Land Registry linked data returns RDF objects or arrays of lang-tagged strings
// e.g. pricePaid: { _value: 500000, _datatype: "xsd:integer" }
// e.g. prefLabel: [{ _value: "Terraced house", _lang: "en" }, { _value: "Tŷ teras", _lang: "cy" }]
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rdfVal = (v: any): any => {
    if (!v) return v
    if (Array.isArray(v)) {
        // pick the English entry, or first entry
        const en = v.find((x: any) => x?._lang === 'en') ?? v[0]
        return rdfVal(en)
    }
    if (typeof v === 'object' && '_value' in v) return v._value
    return v
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normaliseItem = (item: any) => ({
    ...item,
    pricePaid: Number(rdfVal(item.pricePaid)),
    transactionDate: String(rdfVal(item.transactionDate) ?? ''),
    propertyType: item.propertyType
        ? { prefLabel: String(rdfVal(item.propertyType.prefLabel) ?? '') }
        : undefined,
})

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url)
    const postcode = searchParams.get('postcode')
    const propType = searchParams?.get('propertyType')
    if (!postcode) {
        return NextResponse.json({ error: 'Missing postcode' }, { status: 400 })
    }
    try {
        const cacheKey = propType
            ? `transactions_${propType}`
            : 'transactions_all'
        const response = await getSharedCache(postcode, cacheKey, async () => {
            const res = await fetch(
                Valuation_URL(postcode, propType ?? undefined)
            )
            if (!res.ok) {
                throw new Error('Failed to fetch valuation data')
            }
            const data = await res.json()
            return data?.result?.items ?? []
        })
        const items = Array.isArray(response.data) ? response.data : []
        return NextResponse.json({ ...response, data: items.map(normaliseItem) })
    } catch {
        return NextResponse.json(
            { error: 'Failed to fetch valuation data' },
            { status: 500 }
        )
    }
}
