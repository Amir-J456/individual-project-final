'use client'
import { getMarketTrend } from '@/app/api/market/constants'
import { supabase } from '@/app/lib/supabase'
import { AlertCircle, Home } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
    ASSESSMENT_ITEMS,
    PropertyDetails,
    ValuationRecord,
} from './valuation.models'
import styles from './valuation.module.css'

export function Valuation() {
    const [propertyValue, setPropertyValue] = useState<PropertyDetails | null>(
        null
    )
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [propertyBreakdown, setPropertyBreakdown] =
        useState<ValuationRecord | null>(null)
    const [assessmentResp, setAssessmentResp] = useState<
        Record<string, 'yes' | 'no' | null>
    >({})
    const [isSaving, setIsSaving] = useState(false)

    const handleResponse = (id: string, value: 'yes' | 'no') => {
        setAssessmentResp((prev) => ({ ...prev, [id]: value }))
    }
    const handleSaveAssessment = async () => {
        setIsSaving(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
            setIsSaving(false)
            return
        }
        const yesCount = Object.values(assessmentResp).filter(
            (r) => r == 'yes'
        ).length
        const adjustmentPerc = parseFloat(
            ((yesCount / ASSESSMENT_ITEMS.length) * 0.1).toFixed(4)
        )
        await supabase.from('property_valuations').upsert(
            {
                user_id: user.id,
                ratings: { assessmentResp, adjustmentPercent: adjustmentPerc },
                estimated_value: propertyBreakdown?.estimatedValue ?? null,
            },
            { onConflict: 'user_id' }
        )
        setIsSaving(false)
        await fetchValuation()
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

        const responseVal = await fetch(
            `/api/valuation?postcode=${encodeURIComponent(propertyInfo.postcode)}&propertyType=${encodeURIComponent(propertyInfo.property_type)}`
        )
        const json = await responseVal.json()
        const transactions = json?.data ?? []

        const housePrice = transactions
            .map((t: { pricePaid: number }) => t.pricePaid)
            .filter(Boolean)
        if (housePrice.length === 0) {
            setError('No comparable transactions found for valuation.')
            setIsLoading(false)
            return
        }
        const baseHousePrice = Math.round(
            housePrice.reduce((a: number, b: number) => a + b, 0) /
                housePrice.length
        )
        const marketTrendResp = await fetch(
            `/api/market?postcode=${encodeURIComponent(propertyInfo.postcode)}`
        )
        const marketTrendJson = await marketTrendResp.json()
        const marketTrendPercentage = getMarketTrend(
            marketTrendJson?.data?.hpIndex?.result?.primaryTopic ?? {}
        )
        setPropertyBreakdown({
            basePrice: baseHousePrice,
            marketTrendPercentage: marketTrendPercentage,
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

    const answeredCount = Object.values(assessmentResp).filter(Boolean).length
    const yesCount = Object.values(assessmentResp).filter(
        (r) => r == 'yes'
    ).length
    const adjustmentPercent =
        answeredCount === 0
            ? 0
            : parseFloat(
                  ((yesCount / ASSESSMENT_ITEMS.length) * 0.1).toFixed(4)
              )
    const valueImpact =
        answeredCount === 0 ? '-' : `+${(adjustmentPercent * 100).toFixed(1)}%`
    const impactStyle = answeredCount === 0 ? styles.propLabel : styles.pos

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
                <AlertCircle size={18} color="var(--color-accent)" />
                <p>
                    This valuation is for informational purposes only based on
                    HM Land Registry data and does not constitute a
                    formal/professional property valuation.
                </p>
            </div>
            {isLoading && (
                <p className={styles.muted}>Calculating valuation...</p>
            )}
            {error && <p className={styles.onError}>{error}</p>}

            {propertyValue && (
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <Home size={18} color="var(--color-accent)" />
                        <span>Your Property valuation</span>
                    </div>
                    <p>{propertyValue?.address}</p>
                    <p className={styles.muted}>{propertyValue?.postcode}</p>
                    <div className={styles.propertyRow}>
                        <div>
                            <p className={styles.propLabel}>Type</p>
                            <p className={styles.propValue}>
                                {propertyValue?.property_type}
                            </p>
                        </div>
                        <div>
                            <p className={styles.propLabel}>Bedrooms</p>
                            <p className={styles.propValue}>
                                {propertyValue?.bedrooms}
                            </p>
                        </div>
                    </div>
                </div>
            )}
            {propertyBreakdown && (
                <>
                    <div>
                        <p className={styles.muted}>Estimated Market Value</p>
                        <h2 className={styles.estimatedValue}>
                            £
                            {propertyBreakdown?.estimatedValue?.toLocaleString()}
                        </h2>
                    </div>
                    <div className={styles.card}>
                        <h3 className={styles.breakdownHeader}>
                            Valuation Breakdown
                        </h3>
                        <div className={styles.breakdownRow}>
                            <span className={styles.muted}>
                                Base Market Value (Area Average)
                            </span>
                            <span>
                                £{propertyBreakdown.basePrice.toLocaleString()}
                            </span>
                        </div>
                        <div className={styles.breakdownRow}>
                            <span className={styles.muted}>
                                Market Trend (
                                {propertyBreakdown.marketTrendPercentage >= 0
                                    ? '+'
                                    : ''}
                                {propertyBreakdown.marketTrendPercentage?.toFixed(
                                    2
                                )}
                                %)
                            </span>
                            <span
                                className={
                                    propertyBreakdown.marketTrendPercentage >= 0
                                        ? styles.pos
                                        : styles.neg
                                }
                            >
                                {propertyBreakdown.marketTrendPercentage >= 0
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
            <div className={styles.assessmentRow}>
                <div className={styles.assessmentArea}>
                    <p className={styles.propLabel}>Condition Score</p>
                    <p className={styles.assessmentValue}>
                        {
                            Object.values(assessmentResp).filter(
                                (r) => r === 'yes'
                            ).length
                        }{' '}
                        / {ASSESSMENT_ITEMS.length}
                    </p>
                </div>
                <div className={styles.assessmentArea}>
                    <p className={styles.propLabel}> Progress</p>
                    <p className={styles.assessmentValue}>
                        {Math.round(
                            (Object.values(assessmentResp).filter(Boolean)
                                .length /
                                ASSESSMENT_ITEMS.length) *
                                100
                        )}
                        %
                    </p>
                    <p className={styles.propLabel}>
                        {Object.values(assessmentResp).filter(Boolean).length}{' '}
                        of {ASSESSMENT_ITEMS.length} answered
                    </p>
                </div>
                <div className={styles.assessmentArea}>
                    <p className={styles.propLabel}>Value Impact</p>
                    <p className={impactStyle}>{valueImpact}</p>
                </div>
            </div>
            <p className={styles.muted}>
                Your condition score adjusts the base valuation proportionally -
                12/12 yes adds up to +10%, 0/12 results in no adjustment.
            </p>
            {Object.entries(
                ASSESSMENT_ITEMS.reduce(
                    (acc, item) => {
                        if (!acc[item.category]) acc[item.category] = []
                        acc[item.category].push(item)
                        return acc
                    },
                    {} as Record<string, typeof ASSESSMENT_ITEMS>
                )
            ).map(([category, items]) => (
                <div key={category} className={styles.categoryGroup}>
                    <p className={styles.categoryLabel}>{category}</p>
                    {items.map((item) => (
                        <div key={item.id} className={styles.assessmentItem}>
                            <p className={styles.questionLabel}>
                                {item.question}
                            </p>
                            <div className={styles.respButton}>
                                <button
                                    onClick={() =>
                                        handleResponse(item.id, 'yes')
                                    }
                                    className={
                                        assessmentResp[item.id] === 'yes'
                                            ? styles.yesButtonAct
                                            : styles.yesButton
                                    }
                                >
                                    Yes
                                </button>
                                <button
                                    onClick={() =>
                                        handleResponse(item.id, 'no')
                                    }
                                    className={
                                        assessmentResp[item.id] === 'no'
                                            ? styles.noButtonAct
                                            : styles.noButton
                                    }
                                >
                                    No
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ))}
            <button
                onClick={handleSaveAssessment}
                disabled={isSaving || answeredCount === 0}
                className={styles.saveButton}
            >
                {isSaving ? 'Saving...' : 'Save'}
            </button>
        </div>
    )
}
