'use client'
import { supabase } from '@/app/lib/supabase'
import { ArrowRight, CirclePlus, Home, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { actions } from './overview.constants'
import styles from './overview.module.css'

export function Overview() {
    const [propertyFields, setPropertyFields] = useState<{
        address: string
        postcode: string
        property_type: string
        bedrooms: number
    } | null>(null)
    const [firstName, setFirstName] = useState('')
    const [docCount, setDocCount] = useState<number>(0)
    const [conditionScore, setConditionScore] = useState<number | null>(null)
    const [estimatedValue, setEstimatedValue] = useState<number | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const getPropertyData = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) return
            setFirstName(user.email?.split('@')[0] ?? '')
            const [{ data: propertyInfo }, { count }, { data: valuation }] =
                await Promise.all([
                    supabase
                        .from('user_property')
                        .select('address, postcode, property_type, bedrooms')
                        .eq('user_id', user.id)
                        .maybeSingle(),
                    supabase
                        .from('property_docs')
                        .select('*', { count: 'exact', head: true })
                        .eq('user_id', user.id),
                    supabase
                        .from('property_valuations')
                        .select('ratings')
                        .eq('user_id', user.id)
                        .maybeSingle(),
                ])
            if (propertyInfo) setPropertyFields(propertyInfo)
            setDocCount(count ?? 0)
            let condAdj = 0
            if (valuation?.ratings?.assessmentResp) {
                const resp = valuation.ratings.assessmentResp as Record<
                    string,
                    string
                >
                const yes = Object.values(resp).filter(
                    (v) => v === 'yes'
                ).length
                const answered = Object.values(resp).filter(Boolean).length
                if (answered > 0) {
                    setConditionScore(Math.round((yes / 12) * 10 * 10) / 10)
                    condAdj = valuation.ratings.adjustmentPercent ?? 0
                }
            }
            if (propertyInfo?.postcode) {
                const res = await fetch(
                    `/api/valuation?postcode=${encodeURIComponent(propertyInfo.postcode)}`
                )
                const json = await res.json()
                const transactions: {
                    pricePaid: number
                    transactionDate: string
                }[] = json?.data ?? []
                const yearMap: Record<
                    string,
                    { total: number; count: number }
                > = {}
                transactions.forEach((t) => {
                    const d = new Date(t.transactionDate)
                    const year = isNaN(d.getTime())
                        ? ''
                        : String(d.getFullYear())
                    if (!year || !t.pricePaid) return
                    if (!yearMap[year]) yearMap[year] = { total: 0, count: 0 }
                    yearMap[year].total += t.pricePaid
                    yearMap[year].count += 1
                })
                const latest = Object.entries(yearMap)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .at(-1)
                if (latest)
                    setEstimatedValue(
                        Math.round(
                            (latest[1].total / latest[1].count) * (1 + condAdj)
                        )
                    )
            }
            setIsLoading(false)
        }
        getPropertyData()
    }, [])

    return (
        <div className={styles.overviewPage}>
            <div>
                <h1 className={styles.overviewTitle}>
                    Welcome back{firstName ? `, ${firstName}` : ''}
                </h1>
                <p className={styles.muted}>
                    Here's an overview of your property information
                </p>
            </div>

            {isLoading ? (
                <div className={styles.skeleton}>
                    <div className={styles.skeletonRow}>
                        <div
                            className={`${styles.skeletonBar} ${styles.skeletonIcon}`}
                        />
                        <div
                            className={`${styles.skeletonBar} ${styles.skeletonShort}`}
                        />
                    </div>
                    <div
                        className={`${styles.skeletonBar} ${styles.skeletonMed}`}
                    />
                    <div
                        className={`${styles.skeletonBar} ${styles.skeletonXs}`}
                    />
                    <div className={styles.skeletonPropRow}>
                        <div
                            className={`${styles.skeletonBar} ${styles.skeletonXs}`}
                        />
                        <div
                            className={`${styles.skeletonBar} ${styles.skeletonXs}`}
                        />
                    </div>
                </div>
            ) : propertyFields ? (
                <div className={styles.overviewBackground}>
                    <div className={styles.overviewRows}>
                        <Home size={18} color="var(--color-accent)" />
                        <span>Your Property</span>
                        <Link href="/valuation" className={styles.viewDetails}>
                            View Details
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                    <p>{propertyFields.address}</p>
                    <p className={styles.muted}>{propertyFields.postcode}</p>
                    <div className={styles.propertyContainer}>
                        <div>
                            <p className={styles.propLabel}>Type</p>
                            <p className={styles.propValue}>
                                {propertyFields.property_type}
                            </p>
                        </div>
                        <div>
                            <p className={styles.propLabel}>Bedrooms</p>
                            <p className={styles.propValue}>
                                {propertyFields.bedrooms}
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className={styles.emptyBox}>
                    <Home size={32} color="var(--color-accent)" />
                    <h2>No Property Registered</h2>
                    <p className={styles.muted}>
                        Register your property to use more features
                    </p>
                    <Link
                        href={'/onboarding'}
                        className={styles.addPropertyButton}
                    >
                        <CirclePlus size={18} />
                        Register Here
                    </Link>
                </div>
            )}

            <div className={styles.statsBox}>
                <Link
                    href="/valuation"
                    className={`${styles.overviewBackground} ${styles.overviewBackgroundLink}`}
                >
                    <p className={styles.muted}>Estimated Value</p>
                    <p className={styles.statValue}>
                        {estimatedValue !== null
                            ? `£${estimatedValue.toLocaleString()}`
                            : '—'}
                    </p>
                    <p className={`${styles.analyticsBoard} ${styles.muted}`}>
                        <ArrowRight size={12} />
                        View breakdown
                    </p>
                </Link>
                <div className={styles.overviewBackground}>
                    <p className={styles.muted}>Documents</p>
                    <p className={styles.statValue}>{docCount}</p>
                    <p className={`${styles.analyticsBoard} ${styles.muted}`}>
                        {docCount === 0
                            ? 'None uploaded'
                            : `${docCount} stored`}
                    </p>
                </div>
                <div className={styles.overviewBackground}>
                    <p className={styles.muted}>Condition Score</p>
                    <p className={styles.statValue}>
                        {conditionScore !== null ? `${conditionScore}/10` : '—'}
                    </p>
                    <p
                        className={`${styles.analyticsBoard} ${conditionScore !== null ? styles.trendUpStyle : styles.muted}`}
                    >
                        {conditionScore !== null ? (
                            <>
                                <TrendingUp size={12} /> Assessed
                            </>
                        ) : (
                            'Not assessed'
                        )}
                    </p>
                </div>
                <Link
                    href="/market"
                    className={`${styles.overviewBackground} ${styles.overviewBackgroundLink}`}
                >
                    <p className={styles.muted}>Market Analysis</p>
                    <p className={styles.statValue}>View</p>
                    <p className={`${styles.analyticsBoard} ${styles.muted}`}>
                        <ArrowRight size={12} />
                        Local trends
                    </p>
                </Link>
            </div>

            <div>
                <h2 className={styles.overviewHeader}>Quick Actions</h2>
                <div className={styles.navBox}>
                    {actions.map((action) => {
                        const ActionIcon = action.icon
                        return (
                            <Link
                                key={action.redirect}
                                href={action.redirect}
                                className={styles.navBackground}
                            >
                                <div className={styles.navIcon}>
                                    <ActionIcon size={20} color="white" />
                                </div>
                                <div className={styles.navText}>
                                    <p>{action.title}</p>
                                    <p className={styles.muted}>
                                        {action.subtitle}
                                    </p>
                                </div>
                                <ArrowRight
                                    size={18}
                                    className={styles.navArrow}
                                />
                            </Link>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
