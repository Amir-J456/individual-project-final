import { supabase } from './supabase'

const msInaDay = 1000 * 60 * 60 * 24

export async function getSharedCache(
    postcode: string,
    dataKey: string,
    fetchFn: () => Promise<unknown>,
    cacheExpiry?: number
): Promise<{ data: unknown; source: 'cache_response' | 'new' }> {
    const markDatExpiry = cacheExpiry ?? 30

    const { data: RespCache } = await supabase
        .from('property_market_info')
        .select('data, fetched_at')
        .eq('postcode', postcode)
        .single()
    if (RespCache?.data?.[dataKey]) {
        const lastUpdated =
            (new Date().getTime() - new Date(RespCache.fetched_at).getTime()) /
            msInaDay
        if (lastUpdated < markDatExpiry) {
            return { data: RespCache.data[dataKey], source: 'cache_response' }
        }
    }
    const fetched = await fetchFn()

    const isEmpty = Array.isArray(fetched) ? fetched.length === 0 : fetched == null
    if (isEmpty) return { data: fetched, source: 'new' }

    const updateData = { ...(RespCache?.data ?? {}), [dataKey]: fetched }

    if (RespCache) {
        await supabase
            .from('property_market_info')
            .update({
                data: updateData,
                fetched_at: new Date().toISOString(),
            })
            .eq('postcode', postcode)
    } else {
        await supabase.from('property_market_info').insert({
            postcode,
            data: updateData,
            fetched_at: new Date().toISOString(),
        })
    }
    return { data: fetched, source: 'new' }
}
