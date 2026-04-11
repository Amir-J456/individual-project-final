'use client'
import { getMarketTrend } from '@/app/api/market/constants'
import { supabase } from '@/app/lib/supabase'
import { BarChart3, Home, MapPin, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { PROPTYPE_LABELS } from './marketAnalysis.constants'
import {
    PropertyTypeInfo,
    TransactionData,
    YearlyMarketTrend,
} from './marketAnalysis.models'
import styles from './marketAnalysis.module.css'

function PlainTick({
    x,
    y,
    payload,
}: {
    x?: number
    y?: number
    payload?: { value: unknown }
}) {
    return (
        <g transform={`translate(${x},${y})`}>
            <text
                x={0}
                y={0}
                dy={8}
                dx={-8}
                textAnchor="end"
                fill="var(--color-text-muted)"
                fontSize={11}
                transform="rotate(-45)"
            >
                {String(payload?.value ?? '')}
            </text>
        </g>
    )
}

const fmtPrice = (v: number) =>
    v >= 1_000_000
        ? `£${(v / 1_000_000).toFixed(1)}m`
        : `£${(v / 1000).toFixed(0)}k`

export default function MarketAnalysisInsights() {
    const [postcode, setPostcode] = useState('')
    const [yearlyMarketTrends, setYearlyMarketTrends] = useState<
        YearlyMarketTrend[]
    >([])
    const [propTypeInfo, setPropTypeInfo] = useState<PropertyTypeInfo[]>([])
    const [recentSales, setRecentSales] = useState<TransactionData[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isError, setIsError] = useState('')
    const [totalTransactions, setTotalTransactions] = useState(0)
    const [areaAvgPrice, setAreaAvgPrice] = useState(0)
    const [marketTrend, setMarketTrend] = useState(0)
    const [priceRange, setPriceRange] = useState({ min: 0, max: 0 })

    const fetchMarketInsights = async () => {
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
            .select('postcode, property_type')
            .eq('user_id', user.id)
            .maybeSingle()
        if (!propertyInfo) {
            setIsError(
                'No property found. Please complete the onboarding sequence'
            )
            setIsLoading(false)
            return
        }
        setPostcode(propertyInfo.postcode)

        const [valResp, marketResp] = await Promise.all([
            fetch(`/api/valuation?postcode=${encodeURIComponent(propertyInfo.postcode)}`),
            fetch(`/api/market?postcode=${encodeURIComponent(propertyInfo.postcode)}`),
        ])
        const valRespJson = await valResp.json()
        const marketRespJson = await marketResp.json()

        const transactionData: TransactionData[] = valRespJson?.data ?? []
        if (transactionData.length === 0) {
            setIsError('No transaction data was found regarding this postcode.')
            setIsLoading(false)
            return
        }
        setTotalTransactions(transactionData.length)
        setRecentSales(transactionData.slice(0, 5))

        const transactionPrices = transactionData.map((t) => t.pricePaid).filter(Boolean)
        const sorted = [...transactionPrices].sort((a, b) => a - b)
        setPriceRange({ min: sorted[0], max: sorted[sorted.length - 1] })

        const avgByYear: Record<string, number[]> = {}
        transactionData.forEach((t) => {
            const d = new Date(t.transactionDate)
            const year = isNaN(d.getTime()) ? '' : String(d.getFullYear())
            if (year && t.pricePaid) {
                if (!avgByYear[year]) avgByYear[year] = []
                avgByYear[year].push(t.pricePaid)
            }
        })
        const latestYear = Object.keys(avgByYear).sort().at(-1)
        const latestPrices = latestYear ? avgByYear[latestYear] : transactionPrices
        setAreaAvgPrice(Math.round(latestPrices.reduce((a, b) => a + b, 0) / latestPrices.length))
        setMarketTrend(getMarketTrend(marketRespJson?.data?.hpIndex?.result?.primaryTopic ?? {}))

        const extractDate = (raw: unknown): string => {
            if (typeof raw === 'string') return raw
            if (raw && typeof raw === 'object' && '_value' in raw)
                return String((raw as Record<string, unknown>)._value)
            return ''
        }

        const toYYYYMM = (dateStr: string): string => {
            const iso = dateStr.match(/^(\d{4})-(\d{2})/)
            if (iso) return `${iso[1]}-${iso[2]}`
            const d = new Date(dateStr)
            if (!isNaN(d.getTime())) {
                const y = d.getFullYear()
                const m = String(d.getMonth() + 1).padStart(2, '0')
                return `${y}-${m}`
            }
            return ''
        }

        const yearMap: Record<string, { total: number; count: number }> = {}

        transactionData.forEach((t) => {
            const dateStr = extractDate(t.transactionDate)
            if (!dateStr || !t.pricePaid) return
            const yyyymm = toYYYYMM(dateStr)
            if (!yyyymm) return
            const year = yyyymm.slice(0, 4)
            if (!yearMap[year]) yearMap[year] = { total: 0, count: 0 }
            yearMap[year].total += t.pricePaid
            yearMap[year].count += 1
        })

        setYearlyMarketTrends(
            Object.entries(yearMap)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([year, { total, count }]) => ({
                    year,
                    averagePrice: Math.round(total / count),
                    volume: count,
                }))
        )
        const typeMap: Record<string, { total: number; count: number }> = {}
        transactionData.forEach((t) => {
            const propertyTypeLabel = t.propertyType?.prefLabel
            if (!propertyTypeLabel || !t.pricePaid) return
            const label =
                PROPTYPE_LABELS[propertyTypeLabel] ?? propertyTypeLabel
            if (!typeMap[label]) typeMap[label] = { total: 0, count: 0 }
            typeMap[label].total += t.pricePaid
            typeMap[label].count += 1
        })
        setPropTypeInfo(
            Object.entries(typeMap).map(([type, { total, count }]) => ({
                type,
                averagePrice: Math.round(total / count),
                count,
            }))
        )
        setIsLoading(false)
    }
    const handleRefresh = async () => {
        if (!postcode) return
        await supabase
            .from('property_market_info')
            .delete()
            .eq('postcode', postcode)
        fetchMarketInsights()
    }

    useEffect(() => {
        fetchMarketInsights()
    }, [])
    return (
        <div className={styles.analysisPage}>
            <div className={styles.analysisPageHeader}>
                <div>
                    <h1 className={styles.analysisHeader}>Market Analysis</h1>
                    <p className={styles.muted}>
                        This analysis is based on data retrieved from HM Land
                        Registry
                    </p>
                </div>
                {postcode && !isLoading && (
                    <button
                        className={styles.refreshButton}
                        onClick={handleRefresh}
                    >
                        Refresh Data
                    </button>
                )}
            </div>
            {isLoading && (
                <p className={styles.muted}>Loading market data...</p>
            )}
            {isError && <p className={styles.onError}>{isError}</p>}
            {!isLoading && !isError && (
                <>
                    <div className={styles.analysisArea}>
                        <div className={styles.analysisAreaHeader}>
                            <MapPin size={24} color="var(--color-accent)" />
                            <div className={styles.analysisAreaHeaderText}>
                                <span>Area Insights</span>
                                <p className={styles.muted}>{postcode}</p>
                            </div>
                        </div>
                        <div className={styles.analysisRow}>
                            <div>
                                <p className={styles.analysisRowLabel}>
                                    Market Trend
                                </p>
                                <p
                                    className={`${styles.analysisValue} ${marketTrend >= 0 ? styles.pos : styles.neg}`}
                                >
                                    {marketTrend >= 0 ? '+' : ''}
                                    {(marketTrend * 100).toFixed(1)}%
                                </p>
                            </div>
                            <div>
                                <p className={styles.analysisRowLabel}>
                                    Current Year Avg
                                </p>
                                <p className={styles.analysisValue}>
                                    £{areaAvgPrice.toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className={styles.analysisRowLabel}>
                                    Sales Analysed
                                </p>
                                <p className={styles.analysisValue}>
                                    {totalTransactions}
                                </p>
                            </div>
                            <div>
                                <p className={styles.analysisRowLabel}>
                                    Price Range
                                </p>
                                <p className={styles.analysisValue}>
                                    {priceRange.min > 0
                                        ? `${fmtPrice(priceRange.min)} – ${fmtPrice(priceRange.max)}`
                                        : '—'}
                                </p>
                            </div>
                        </div>
                    </div>
                    {yearlyMarketTrends.length > 0 && (
                        <div className={styles.analysisArea}>
                            <div className={styles.analysisAreaHeader}>
                                <TrendingUp
                                    size={24}
                                    color="var(--color-accent)"
                                />
                                <div className={styles.analysisAreaHeaderText}>
                                    <span>Price Trends (Yearly)</span>
                                    <p className={styles.muted}>Average sale price per year for properties in your postcode area</p>
                                </div>
                            </div>
                            <ResponsiveContainer width="100%" height={230}>
                                <LineChart
                                    data={yearlyMarketTrends as object[]}
                                    margin={{ bottom: 30 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis
                                        dataKey="year"
                                        interval={0}
                                        type="category"
                                        scale="band"
                                        tick={<PlainTick />}
                                    />
                                    <YAxis
                                        tickFormatter={fmtPrice}
                                        tick={{ fontSize: 11 }}
                                    />
                                    <Tooltip
                                        formatter={(v) => [
                                            `£${Number(v).toLocaleString()}`,
                                            'Avg Price',
                                        ]}
                                        labelFormatter={(label) =>
                                            String(label)
                                        }
                                        contentStyle={{
                                            background: 'var(--color-card)',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: '10px',
                                            fontSize: '13px',
                                            padding: '8px 14px',
                                        }}
                                        labelStyle={{
                                            color: 'var(--color-text-muted)',
                                            marginBottom: '4px',
                                            fontSize: '12px',
                                        }}
                                        itemStyle={{
                                            color: 'var(--color-accent)',
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="averagePrice"
                                        stroke="var(--color-accent)"
                                        strokeWidth={2}
                                        dot={{ r: 4 }}
                                        name="Area Average"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                    {propTypeInfo.length > 0 && (
                        <div className={styles.analysisArea}>
                            <div className={styles.analysisAreaHeader}>
                                <BarChart3
                                    size={24}
                                    color="var(--color-accent)"
                                />
                                <div className={styles.analysisAreaHeaderText}>
                                    <span>Average Prices by Property Type</span>
                                    <p className={styles.muted}>How prices compare across flats, terraced, semi-detached and detached homes in this area</p>
                                </div>
                            </div>
                            <ResponsiveContainer width="100%" height={280}>
                                <BarChart data={propTypeInfo}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis
                                        dataKey="type"
                                        tick={{ fontSize: 11 }}
                                    />
                                    <YAxis
                                        tickFormatter={fmtPrice}
                                        tick={{ fontSize: 11 }}
                                    />
                                    <Tooltip
                                        formatter={(v) => [
                                            `£${Number(v).toLocaleString()}`,
                                            'Avg Price',
                                        ]}
                                        contentStyle={{
                                            background: 'var(--color-card)',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: '10px',
                                            fontSize: '13px',
                                            padding: '8px 14px',
                                        }}
                                        labelStyle={{
                                            color: 'var(--color-text-muted)',
                                            marginBottom: '4px',
                                            fontSize: '12px',
                                        }}
                                        itemStyle={{
                                            color: 'var(--color-accent)',
                                        }}
                                    />
                                    <Bar
                                        dataKey="averagePrice"
                                        fill="var(--color-accent)"
                                        name="Average Price"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                    {recentSales.length > 0 && (
                        <div className={styles.analysisArea}>
                            <div className={styles.analysisAreaHeader}>
                                <Home size={24} color="var(--color-accent)" />
                                <div className={styles.analysisAreaHeaderText}>
                                    <span>Recent sales in your area</span>
                                    <p className={styles.muted}>The 5 most recent property transactions recorded by HM Land Registry near you</p>
                                </div>
                            </div>
                            <table className={styles.analysisTable}>
                                <thead>
                                    <tr>
                                        <th>Address</th>
                                        <th>Type</th>
                                        <th>Sale Price</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentSales.map((sale, i) => (
                                        <tr key={i}>
                                            <td>
                                                {sale.address
                                                    ? `${sale.address.paon} ${sale.address.street}`
                                                    : '—'}
                                            </td>
                                            <td>
                                                {sale.propertyType?.prefLabel
                                                    ? (PROPTYPE_LABELS[
                                                          sale.propertyType
                                                              .prefLabel
                                                      ] ??
                                                      sale.propertyType
                                                          .prefLabel)
                                                    : '—'}
                                            </td>
                                            <td className={styles.pos}>
                                                £
                                                {sale.pricePaid.toLocaleString()}
                                            </td>
                                            <td>
                                                {new Date(
                                                    sale.transactionDate
                                                ).toLocaleDateString('en-GB', {
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className={styles.analysisSource}>
                        <strong> Data Disclaimer </strong>
                        Market Insights are shown using the HM Land Registry
                        Price Paid data as well as local property records of
                        transactions
                    </div>
                </>
            )}
        </div>
    )
}
