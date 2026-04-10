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
} from './marketAnalysis.models'
import styles from './marketAnalysis.module.css'

export default function MarketAnalysisInsights() {
    const [postcode, setPostcode] = useState('')
    const [monthlyMarketTrends, setMonthlyMarketTrends] = useState<
        MonthlyMarketTrend[]
    >([])
    const [propTypeInfo, setPropTypeInfo] = useState<PropertyTypeInfo[]>([])
    const [recentSales, setRecentSales] = useState<TransactionData[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isError, setIsError] = useState('')
    const [totalTransacitons, setTotalTransactions] = useState(0)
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
            .select('postcode')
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

        const monthMap: Record<string, { total: number; count: number }> = {}
        transactionData.forEach((t) => {
            const month = t.transactionDate?.slice(0, 7)
            if (!month || !t.pricePaid) return
            if (!monthMap[month]) monthMap[month] = { total: 0, count: 0 }
            monthMap[month].total += t.pricePaid
            monthMap[month].count += 1
        })
        setMonthlyMarketTrends(
            Object.entries(monthMap)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([month, { total, count }]) => ({
                    month,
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
    useEffect(() => {
        fetchMarketInsights()
    }, [])
    return (
        <div className={styles.analysisPage}>
            <div>
                <h1 className={styles.analysisHeader}>Market Analysis</h1>
                <p className={styles.muted}>
                    This analysis is based on data retrieved from HM Land
                    Registry
                </p>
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
                                ></p>
                            </div>
                            <div>
                                <p className={styles.analysisRowLabel}>
                                    Sales analysed
                                </p>
                                <p className={styles.analysisValue}>
                                    {totalTransacitons}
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
                    {monthlyMarketTrends.length > 0 && (
                        <div className={styles.analysisArea}>
                            <div className={styles.analysisAreaHeader}>
                                <TrendingUp
                                    size={18}
                                    color="var(--color-accent)"
                                />
                                <span>Price Trends</span>
                            </div>
                            <ResponsiveContainer width="100%" height={200}>
                                <LineChart data={monthlyMarketTrends}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis
                                        dataKey="month"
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
                                            borderRadius: 8,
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
