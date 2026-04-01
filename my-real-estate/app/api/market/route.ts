import { supabase } from '@/app/lib/supabase'
import { NextResponse } from 'next/server'
import { hpiMonth, Price_Paid_URL, ukHpi_Url } from './constants'

//Next.js requires GET as function name
export async function GET(marketapiResponse: Request) {
    const { searchParams } = new URL(marketapiResponse.url)
    //every month the api call will update the db
    const markDatExpiry = 30
    //postcode since its local area based searches for market data.
    const postcode = searchParams.get('postcode')
    //if theres no postcode in the fetched property it'll return a 400 status network error.
    if (!postcode) {
        return NextResponse.json({ error: 'No Postcode' }, { status: 400 })
    }
    const { data: RespCache } = await supabase
        .from('property_market_info')
        .select('*')
        .eq('postcode', postcode)
        .single()

    //1000msx60sx60minx24hrs to calculate milliseconds in a day as the new Date function uses milliseconds
    const msInaDay = 1000 * 60 * 60 * 24
    if (RespCache) {
        const currData = new Date(RespCache.fetched_at)
        const currDate = new Date()
        const lastUpdated = (currDate.getTime() - currData.getTime()) / msInaDay
        //every month the data of the house prices is cached via the db as it checks when it was last updated.
        if (lastUpdated < markDatExpiry) {
            return NextResponse.json({
                data: RespCache.data,
                source: 'cache_response',
            })
        }
    }
    try {
        const [pricePaid, hpIndex] = await Promise.all([
            fetch(Price_Paid_URL(postcode)),
            fetch(ukHpi_Url(hpiMonth)),
        ])
        if (!pricePaid.ok || !hpIndex.ok) {
            return NextResponse.json(
                { error: 'Api Request failed: Land registry request failed' },
                { status: 502 }
            )
        }
        const pricePaidResponse = await pricePaid.json()
        const hpiResponse = await hpIndex.json()

        const marketData = {
            soldPrices: pricePaidResponse,
            housePriceIndex: hpiResponse,
        }

        const { data: propMarket } = await supabase
            .from('property_market_info')
            .select('pm_id')
            .eq('postcode', postcode)
            .single()

        if (propMarket) {
            await supabase
                .from('property_market_info')
                .update({
                    data: marketData,
                    fetched_at: new Date().toISOString(),
                })
                .eq('postcode', postcode)
        } else {
            await supabase.from('property_market_info').insert({
                postcode,
                data: marketData,
                fetched_at: new Date().toISOString(),
            })
        }
        return NextResponse.json({ data: marketData, source: 'new' })
    } catch {
        return NextResponse.json(
            { error: 'market data fetch failed' },
            { status: 500 }
        )
    }
}
