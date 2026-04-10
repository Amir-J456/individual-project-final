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
    MonthlyMarketTrend,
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
                dy={16}
                textAnchor="middle"
                fill="var(--color-text-muted)"
                fontSize={11}
            >
                {String(payload?.value ?? '')}
            </text>
        </g>
    )
}

export default function MarketAnalysisInsights() {
    const [postcode, setPostcode] = useState('')
    const [chartView, setChartView] = useState<'months' | 'years'>('months')
    const [monthlyMarketTrends, setMonthlyMarketTrends] = useState<
        MonthlyMarketTrend[]
    >([])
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
            fetch(
                `/api/valuation?postcode=${encodeURIComponent(
                    propertyInfo.postcode
                )}`
            ),
            fetch(
                `/api/market?postcode=${encodeURIComponent(propertyInfo.postcode)}`
            ),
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

        const transactionPrices = transactionData
            .map((t) => t.pricePaid)
            .filter(Boolean)
        setAreaAvgPrice(
            Math.round(
                transactionPrices.reduce((a, b) => a + b, 0) /
                    transactionPrices.length
            )
        )
        setMarketTrend(
            getMarketTrend(
                marketRespJson?.data?.hpIndex?.result?.primaryTopic ?? {}
            )
        )

        const MO = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'May',
            'Jun',
            'Jul',
            'Aug',
            'Sep',
            'Oct',
            'Nov',
            'Dec',
        ]

        // Extract a plain string from an RDF value or string
        const extractDate = (raw: unknown): string => {
            if (typeof raw === 'string') return raw
            if (raw && typeof raw === 'object' && '_value' in raw)
                return String((raw as Record<string, unknown>)._value)
            return ''
        }

        // Normalise any date string to "YYYY-MM" using regex first, Date fallback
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

        // "2024-03" → "Mar 2024" using static array — no Date objects, no locale issues
        const fmtMonth = (yyyymm: string) => {
            const [y, m] = yyyymm.split('-')
            const idx = parseInt(m, 10) - 1
            if (!y || idx < 0 || idx > 11) return yyyymm
            return `${MO[idx]} ${y}`
        }

        const monthMap: Record<string, { total: number; count: number }> = {}
        const yearMap: Record<string, { total: number; count: number }> = {}

        transactionData.forEach((t) => {
            const dateStr = extractDate(t.transactionDate)
            if (!dateStr || !t.pricePaid) return
            const yyyymm = toYYYYMM(dateStr)
            if (!yyyymm) return
            const year = yyyymm.slice(0, 4)
            if (!monthMap[yyyymm]) monthMap[yyyymm] = { total: 0, count: 0 }
            monthMap[yyyymm].total += t.pricePaid
            monthMap[yyyymm].count += 1
            if (!yearMap[year]) yearMap[year] = { total: 0, count: 0 }
            yearMap[year].total += t.pricePaid
            yearMap[year].count += 1
        })

        // month view — 12 months up to and including the most recent transaction
        const sortedMonths = Object.keys(monthMap).sort()
        const latestMonth = sortedMonths[sortedMonths.length - 1] // e.g. "2021-09"
        const [latestY, latestM] = latestMonth.split('-').map(Number)
        const recentMonths = new Set(
            sortedMonths.filter((m) => {
                const [y, mo] = m.split('-').map(Number)
                const diffMonths = (latestY - y) * 12 + (latestM - mo)
                return diffMonths >= 0 && diffMonths < 12
            })
        )

        const monthlyData = Object.entries(monthMap)
            .filter(([m]) => recentMonths.has(m))
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([m, { total, count }]) => ({
                month: fmtMonth(m),
                averagePrice: Math.round(total / count),
                volume: count,
            }))
        setMonthlyMarketTrends(monthlyData)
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
                            <MapPin size={18} color="var(--color-accent)" />
                            <span>{postcode} Area Insights</span>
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
                                    Area Avg Price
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
                                    Property Types
                                </p>
                                <p className={styles.analysisValue}>
                                    {propTypeInfo.length}
                                </p>
                            </div>
                        </div>
                    </div>
                    {(monthlyMarketTrends.length > 0 ||
                        yearlyMarketTrends.length > 0) && (
                        <div className={styles.analysisArea}>
                            <div className={styles.analysisAreaHeader}>
                                <TrendingUp
                                    size={18}
                                    color="var(--color-accent)"
                                />
                                <span>Price Trends</span>
                                <div className={styles.chartTabs}>
                                    <button
                                        className={`${styles.chartTab} ${chartView === 'months' ? styles.chartTabActive : ''}`}
                                        onClick={() => setChartView('months')}
                                    >
                                        Monthly
                                    </button>
                                    <button
                                        className={`${styles.chartTab} ${chartView === 'years' ? styles.chartTabActive : ''}`}
                                        onClick={() => setChartView('years')}
                                    >
                                        Yearly
                                    </button>
                                </div>
                            </div>
                            <ResponsiveContainer width="100%" height={200}>
                                <LineChart
                                    data={
                                        (chartView === 'months'
                                            ? monthlyMarketTrends
                                            : yearlyMarketTrends) as object[]
                                    }
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis
                                        dataKey={
                                            chartView === 'months'
                                                ? 'month'
                                                : 'year'
                                        }
                                        interval="preserveStartEnd"
                                        type="category"
                                        scale="band"
                                        tick={<PlainTick />}
                                    />
                                    <YAxis
                                        tickFormatter={(v) =>
                                            `£${(v / 1000).toFixed(0)}k`
                                        }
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
                                    size={18}
                                    color="var(--color-accent)"
                                />
                                <span>Average Prices by Property Type</span>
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
                                        tickFormatter={(v) =>
                                            `£${(v / 1000).toFixed(0)}k`
                                        }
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
                                <Home size={18} color="var(--color-accent)" />
                                <span>Recent sales in your area</span>
                            </div>
                            <table className={styles.analysisTable}>
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>Sale Price</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentSales.map((sale, i) => (
                                        <tr key={i}>
                                            <td>
                                                {PROPTYPE_LABELS[
                                                    sale.propertyType?.prefLabel
                                                ] ??
                                                    sale.propertyType
                                                        ?.prefLabel}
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
