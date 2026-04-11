'use client'
import { getMarketTrend } from '@/app/api/market/constants'
import { supabase } from '@/app/lib/supabase'
import { AlertCircle, Home } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PropertyDetails, ValuationRecord } from './valuation.models'
import styles from './valuation.module.css'

export function Valuation() {
    const [propertyValue, setPropertyValue] = useState<PropertyDetails | null>(
        null
    )
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [propertyBreakdown, setPropertyBreakdown] =
        useState<ValuationRecord | null>(null)
    const [baseYear, setBaseYear] = useState('')

    const handleRefresh = async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { data: propertyInfo } = await supabase
            .from('user_property')
            .select('postcode')
            .eq('user_id', user.id)
            .maybeSingle()
        if (propertyInfo?.postcode) {
            const district = propertyInfo.postcode.split(' ')[0]
            await supabase
                .from('property_market_info')
                .delete()
                .eq('postcode', district)
        }
        setPropertyBreakdown(null)
        setError('')
        fetchValuation()
    }

    const fetchValuation = async () => {
        setIsLoading(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
            setIsLoading(false)
            return
        }
        const { data: propertyInfo } = await supabase
            .from('user_property')
            .select('address, postcode, property_type, bedrooms')
            .eq('user_id', user.id)
            .maybeSingle()
        if (!propertyInfo) {
            setError(
                'No property information found. Please complete onboarding.'
            )
            setIsLoading(false)
            return
        }
        setPropertyValue(propertyInfo)

        const { data: valData } = await supabase
            .from('property_valuations')
            .select('ratings')
            .eq('user_id', user.id)
            .maybeSingle()

        const conditionAdj = valData?.ratings?.adjustmentPercent ?? 0

        const json = await (
            await fetch(
                `/api/valuation?postcode=${encodeURIComponent(propertyInfo.postcode)}`
            )
        ).json()
        const transactions: { pricePaid: number; transactionDate: string }[] =
            json?.data ?? []

        if (transactions.length === 0) {
            setIsLoading(false)
            return
        }

        const yearMap: Record<string, { total: number; count: number }> = {}
        transactions.forEach((t) => {
            const d = new Date(t.transactionDate)
            const year = isNaN(d.getTime()) ? '' : String(d.getFullYear())
            if (!year || !t.pricePaid) return
            if (!yearMap[year]) yearMap[year] = { total: 0, count: 0 }
            yearMap[year].total += t.pricePaid
            yearMap[year].count += 1
        })

        const latestEntry = Object.entries(yearMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .at(-1)
        if (!latestEntry) {
            setIsLoading(false)
            return
        }
        const [latestYear, { total, count }] = latestEntry
        setBaseYear(latestYear)
        const baseHousePrice = Math.round(total / count)
        const marketTrendResp = await fetch(
            `/api/market?postcode=${encodeURIComponent(propertyInfo.postcode)}`
        )
        const marketTrendJson = await marketTrendResp.json()
        const marketTrendPercentage = getMarketTrend(
            marketTrendJson?.data?.hpIndex?.result?.primaryTopic ?? {}
        )
        setPropertyBreakdown({
            basePrice: baseHousePrice,
            marketTrendPercentage,
            conditionAdjustment: conditionAdj,
            estimatedValue: Math.round(
                baseHousePrice * (1 + marketTrendPercentage + conditionAdj)
            ),
        })
        setIsLoading(false)
    }

    useEffect(() => {
        fetchValuation()
    }, [])

    return (
        <div className={styles.valuationPage}>
            <div>
                <h1 className={styles.valuationHeader}>Property Valuation</h1>
                <p className={styles.muted}>
                    Get an instant estimate of your property's value based on
                    recent sales in your area via HM Land Registry data.
                </p>
            </div>

            <div className={styles.valDisclaimer}>
                <AlertCircle
                    size={18}
                    color="var(--color-accent)"
                    style={{ flexShrink: 0 }}
                />
                <p>
                    This valuation is for informational purposes only based on
                    HM Land Registry data and does not constitute a
                    formal/professional property valuation.
                </p>
            </div>

            {isLoading && (
                <p className={styles.muted}>Calculating valuation...</p>
            )}
            {!isLoading && propertyValue && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        onClick={handleRefresh}
                        style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '1px solid var(--color-border)',
                            background: 'transparent',
                            color: 'var(--color-text-muted)',
                            fontSize: '13px',
                            cursor: 'pointer',
                        }}
                    >
                        Refresh Data
                    </button>
                </div>
            )}
            {error && <p className={styles.onError}>{error}</p>}

            {propertyValue && (
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <Home size={18} color="var(--color-accent)" />
                        <span>Your Property</span>
                    </div>
                    <p>{propertyValue.address}</p>
                    <p className={styles.muted}>{propertyValue.postcode}</p>
                    <div className={styles.propertyRow}>
                        <div>
                            <p className={styles.propLabel}>Type</p>
                            <p className={styles.propValue}>
                                {propertyValue.property_type}
                            </p>
                        </div>
                        <div>
                            <p className={styles.propLabel}>Bedrooms</p>
                            <p className={styles.propValue}>
                                {propertyValue.bedrooms}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {propertyBreakdown && (
                <>
                    <div className={styles.estimatedValueCard}>
                        <p className={styles.muted}>Estimated Market Value</p>
                        <h2 className={styles.estimatedValue}>
                            £{propertyBreakdown.estimatedValue.toLocaleString()}
                        </h2>
                        <p className={styles.estimatedSubtext}>
                            Based on HM Land Registry data
                        </p>
                    </div>

                    <div className={styles.card}>
                        <h3 className={styles.breakdownHeader}>
                            Valuation Breakdown
                        </h3>
                        <div className={styles.breakdownRow}>
                            <span className={styles.muted}>
                                Area Average ({baseYear || 'latest'})
                            </span>
                            <span>
                                £{propertyBreakdown.basePrice.toLocaleString()}
                            </span>
                        </div>
                        {propertyBreakdown.marketTrendPercentage !== 0 && (
                            <div className={styles.breakdownRow}>
                                <span className={styles.muted}>
                                    Market Trend (
                                    {propertyBreakdown.marketTrendPercentage >=
                                    0
                                        ? '+'
                                        : ''}
                                    {(
                                        propertyBreakdown.marketTrendPercentage *
                                        100
                                    ).toFixed(2)}
                                    %)
                                </span>
                                <span
                                    className={
                                        propertyBreakdown.marketTrendPercentage >=
                                        0
                                            ? styles.pos
                                            : styles.neg
                                    }
                                >
                                    {propertyBreakdown.marketTrendPercentage >=
                                    0
                                        ? '+'
                                        : '-'}
                                    £
                                    {Math.round(
                                        Math.abs(
                                            propertyBreakdown.basePrice *
                                                propertyBreakdown.marketTrendPercentage
                                        )
                                    ).toLocaleString()}
                                </span>
                            </div>
                        )}
                        <div className={styles.breakdownRow}>
                            <span className={styles.muted}>
                                Condition Adjustment (
                                {propertyBreakdown.conditionAdjustment >= 0
                                    ? '+'
                                    : ''}
                                {(
                                    propertyBreakdown.conditionAdjustment * 100
                                ).toFixed(1)}
                                %)
                            </span>
                            <span
                                className={
                                    propertyBreakdown.conditionAdjustment >= 0
                                        ? styles.pos
                                        : styles.neg
                                }
                            >
                                {propertyBreakdown.conditionAdjustment >= 0
                                    ? '+'
                                    : ''}
                                £
                                {Math.round(
                                    propertyBreakdown.basePrice *
                                        propertyBreakdown.conditionAdjustment
                                ).toLocaleString()}
                            </span>
                        </div>
                        <div className={styles.breakdownTotal}>
                            <span>Total Estimated Value</span>
                            <span>
                                £
                                {propertyBreakdown.estimatedValue.toLocaleString()}
                            </span>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
