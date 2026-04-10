import { getSharedCache } from '@/app/lib/sharedCaching'
import { NextResponse } from 'next/server'
import { Valuation_URL } from './constants'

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
        return NextResponse.json(response)
    } catch {
        return NextResponse.json(
            { error: 'Failed to fetch valuation data' },
            { status: 500 }
        )
    }
}
