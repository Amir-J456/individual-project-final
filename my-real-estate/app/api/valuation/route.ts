import { getSharedCache } from '@/app/lib/sharedCaching'
import { NextResponse } from 'next/server'
import { Valuation_URL } from './constants'

const unwrap = (val: any): any => {
    if (!val) return val
    if (Array.isArray(val)) {
        const match = val.find((x: any) => x?._lang === 'en') ?? val[0]
        return unwrap(match)
    }
    if (typeof val === 'object' && '_value' in val) return val._value
    return val
}
//unwrapping raw data from the HM land registry is necessary since it returns linked data,
// objects/arrays, so unwrapping is used to find the value
const formatTransaction = (item: any) => ({
    ...item,
    pricePaid: Number(unwrap(item.pricePaid)),
    transactionDate: String(unwrap(item.transactionDate) ?? ''),
    propertyType: item.propertyType
        ? { prefLabel: String(unwrap(item.propertyType.prefLabel) ?? '') }
        : undefined,
    address: item.propertyAddress
        ? {
              paon: String(unwrap(item.propertyAddress.paon) ?? ''),
              street: String(unwrap(item.propertyAddress.street) ?? ''),
          }
        : undefined,
})

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url)
    const postcode = searchParams.get('postcode')
    const propType = searchParams.get('propertyType')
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
        return NextResponse.json({
            ...response,
            data: items.map(formatTransaction),
        })
    } catch {
        return NextResponse.json(
            { error: 'Failed to fetch valuation data' },
            { status: 500 }
        )
    }
}
