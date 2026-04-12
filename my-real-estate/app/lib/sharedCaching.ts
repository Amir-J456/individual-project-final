import { supabase } from './supabase'

const msInaDay = 1000 * 60 * 60 * 24

export async function getSharedCache(
    postcode: string,
    dataKey: string,
    fetchFn: () => Promise<unknown>,
    cacheExpiry?: number
): Promise<{ data: unknown; source: 'cache_response' | 'new' }> {
    const expiry = cacheExpiry ?? 30

    const { data: cached } = await supabase
        .from('property_market_info')
        .select('data, fetched_at')
        .eq('postcode', postcode)
        .single()
    if (cached?.data?.[dataKey]) {
        const age =
            (new Date().getTime() - new Date(cached.fetched_at).getTime()) /
            msInaDay
        if (age < expiry)
            return { data: cached.data[dataKey], source: 'cache_response' }
    }
    const fetched = await fetchFn()
    // api returns nothing as empty results arent cached into the db.
    if (Array.isArray(fetched) ? fetched.length === 0 : fetched == null)
        return { data: fetched, source: 'new' }

    const merged = { ...(cached?.data ?? {}), [dataKey]: fetched }

    if (cached) {
        await supabase
            .from('property_market_info')
            .update({ data: merged, fetched_at: new Date().toISOString() })
            .eq('postcode', postcode)
    } else {
        await supabase.from('property_market_info').insert({
            postcode,
            data: merged,
            fetched_at: new Date().toISOString(),
        })
    }
    return { data: fetched, source: 'new' }
}
