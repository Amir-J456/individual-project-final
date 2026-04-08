import { getSharedCache } from '@/app/lib/sharedCaching'
import { NextResponse } from 'next/server'
import { hpiMonth, Price_Paid_URL, ukHpi_Url } from './constants'

//Next.js requires GET as function name
export async function GET(marketapiResponse: Request) {
    const { searchParams } = new URL(marketapiResponse.url)
    //postcode since its local area based searches for market data.
    const postcode = searchParams.get('postcode')
    //if theres no postcode in the fetched property it'll return a 400 status network error.
    if (!postcode) {
        return NextResponse.json({ error: 'No Postcode' }, { status: 400 })
    }
    try {
        const response = await getSharedCache(
            postcode,
            'marketData',
            async () => {
                const [pricePaid, hpIndex] = await Promise.all([
                    fetch(Price_Paid_URL(postcode)),
                    fetch(ukHpi_Url(hpiMonth)),
                ])
                if (!pricePaid.ok || !hpIndex.ok) {
                    throw new Error('Failed to fetch market data')
                }
                return {
                    pricePaid: await pricePaid.json(),
                    hpIndex: await hpIndex.json(),
                }
            }
        )
        return NextResponse.json(response)
    } catch {
        return NextResponse.json(
            { error: 'Failed to fetch market data' },
            { status: 500 }
        )
    }
}