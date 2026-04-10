'use client'
import { supabase } from '@/app/lib/supabase'
import { AlertTriangle, Check, ChevronLeft, ClipboardList, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ASSESSMENT_ITEMS } from './valuation.models'
import styles from './condition.module.css'

export function Condition() {
    const [currentStep, setCurrentStep] = useState<number | null>(null)
    const [assessmentResp, setAssessmentResp] = useState<
        Record<string, 'yes' | 'no' | null>
    >({})
    const [isSaving, setIsSaving] = useState(false)
    const [isSaved, setIsSaved] = useState(false)

    useEffect(() => {
        const loadExisting = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase
                .from('property_valuations')
                .select('ratings')
                .eq('user_id', user.id)
                .maybeSingle()
            if (data?.ratings?.assessmentResp) {
                setAssessmentResp(data.ratings.assessmentResp)
            }
        }
        loadExisting()
    }, [])

    const handleResponse = (id: string, value: 'yes' | 'no') => {
        setAssessmentResp((prev) => ({ ...prev, [id]: value }))
        if (currentStep !== null && currentStep < ASSESSMENT_ITEMS.length - 1) {
            setTimeout(() => setCurrentStep((s) => (s ?? 0) + 1), 280)
        } else {
            setTimeout(() => setCurrentStep(ASSESSMENT_ITEMS.length), 280)
        }
    }

    const handleSave = async () => {
        setIsSaving(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
            setIsSaving(false)
            return
        }
        const yesCount = Object.values(assessmentResp).filter(
            (r) => r === 'yes'
        ).length
        const adjustmentPerc = parseFloat(
            ((yesCount / ASSESSMENT_ITEMS.length) * 0.1).toFixed(4)
        )
        await supabase.from('property_valuations').upsert(
            {
                user_id: user.id,
                ratings: { assessmentResp, adjustmentPercent: adjustmentPerc },
            },
            { onConflict: 'user_id' }
        )
        setIsSaving(false)
        setIsSaved(true)
    }

    const yesCount = Object.values(assessmentResp).filter(
        (r) => r === 'yes'
    ).length
    const answeredCount = Object.values(assessmentResp).filter(Boolean).length
    const score =
        answeredCount === 0
            ? 0
            : Math.round((yesCount / ASSESSMENT_ITEMS.length) * 10 * 10) / 10
    const completion = Math.round(
        (answeredCount / ASSESSMENT_ITEMS.length) * 100
    )

    const getScoreLabel = (s: number) => {
        if (s >= 8) return 'Excellent'
        if (s >= 6) return 'Good'
        if (s >= 4) return 'Fair'
        return 'Needs Attention'
    }
    const getScoreStyle = (s: number) => {
        if (s >= 8) return styles.pos
        if (s >= 4) return styles.mid
        return styles.neg
    }

    const currentItem =
        currentStep !== null && currentStep < ASSESSMENT_ITEMS.length
            ? ASSESSMENT_ITEMS[currentStep]
            : null

    return (
        <div className={styles.conditionPage}>
            <div>
                <h1 className={styles.conditionHeader}>
                    Condition Assessment
                </h1>
                <p className={styles.muted}>
                    Assess your property's condition to understand its impact on
                    market value
                </p>
            </div>

            <div className={styles.noticeBanner}>
                <AlertTriangle size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
                <div>
                    <p className={styles.noticeTitle}>Self-Assessment Tool</p>
                    <p className={styles.muted}>
                        This is a self-assessment tool. For accurate condition
                        reports, consider hiring a professional surveyor.
                    </p>
                </div>
            </div>

            {/* Overview stats — always visible */}
            {currentStep === null && (
                <>
                    <div className={styles.scoreOverview}>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>
                                Condition Score
                            </p>
                            <p className={`${styles.scoreCellValue} ${answeredCount > 0 ? getScoreStyle(score) : ''}`}>
                                {answeredCount > 0 ? `${score}/10` : '—'}
                            </p>
                            {answeredCount > 0 && (
                                <p className={`${styles.scoreLabel} ${getScoreStyle(score)}`}>
                                    {getScoreLabel(score)}
                                </p>
                            )}
                        </div>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>Progress</p>
                            <p className={styles.scoreCellValue}>
                                {completion}%
                            </p>
                            <p className={styles.muted}>
                                {answeredCount} of {ASSESSMENT_ITEMS.length}{' '}
                                answered
                            </p>
                        </div>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>
                                Value Impact
                            </p>
                            <p className={`${styles.scoreCellValue} ${answeredCount > 0 ? styles.pos : ''}`}>
                                {answeredCount > 0
                                    ? `+${((yesCount / ASSESSMENT_ITEMS.length) * 10).toFixed(1)}%`
                                    : '—'}
                            </p>
                            <p className={styles.muted}>Estimated adjustment</p>
                        </div>
                    </div>
                    <button
                        className={styles.startButton}
                        onClick={() => {
                            setAssessmentResp({})
                            setIsSaved(false)
                            setCurrentStep(0)
                        }}
                    >
                        <ClipboardList size={18} />
                        {answeredCount > 0
                            ? 'Retake Assessment'
                            : 'Start Assessment'}
                    </button>
                </>
            )}

            {/* Story flow — one question at a time */}
            {currentItem && currentStep !== null && (
                <div className={styles.storyCard}>
                    <div className={styles.progressRow}>
                        <span className={styles.progressLabel}>
                            Question {currentStep + 1} of{' '}
                            {ASSESSMENT_ITEMS.length}
                        </span>
                        <span className={styles.categoryPill}>
                            {currentItem.category}
                        </span>
                    </div>
                    <div className={styles.progressTrack}>
                        <div
                            className={styles.progressFill}
                            style={{
                                width: `${Math.round((currentStep / ASSESSMENT_ITEMS.length) * 100)}%`,
                            }}
                        />
                    </div>
                    <p className={styles.questionText}>{currentItem.question}</p>
                    <div className={styles.responseButtons}>
                        <button
                            className={`${styles.yesButton} ${assessmentResp[currentItem.id] === 'yes' ? styles.yesButtonAct : ''}`}
                            onClick={() =>
                                handleResponse(currentItem.id, 'yes')
                            }
                        >
                            <Check size={20} />
                            Yes
                        </button>
                        <button
                            className={`${styles.noButton} ${assessmentResp[currentItem.id] === 'no' ? styles.noButtonAct : ''}`}
                            onClick={() => handleResponse(currentItem.id, 'no')}
                        >
                            <X size={20} />
                            No
                        </button>
                    </div>
                    {currentStep > 0 && (
                        <button
                            className={styles.backButton}
                            onClick={() => setCurrentStep(currentStep - 1)}
                        >
                            <ChevronLeft size={15} />
                            Back
                        </button>
                    )}
                </div>
            )}

            {/* Results screen */}
            {currentStep === ASSESSMENT_ITEMS.length && (
                <div className={styles.resultsSection}>
                    <div className={styles.scoreOverview}>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>
                                Condition Score
                            </p>
                            <p className={`${styles.scoreCellValue} ${getScoreStyle(score)}`}>
                                {score}/10
                            </p>
                            <p className={`${styles.scoreLabel} ${getScoreStyle(score)}`}>
                                {getScoreLabel(score)}
                            </p>
                        </div>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>Completed</p>
                            <p className={styles.scoreCellValue}>
                                {ASSESSMENT_ITEMS.length}/
                                {ASSESSMENT_ITEMS.length}
                            </p>
                            <p className={styles.muted}>All answered</p>
                        </div>
                        <div className={styles.scoreCell}>
                            <p className={styles.scoreCellLabel}>
                                Value Impact
                            </p>
                            <p className={`${styles.scoreCellValue} ${styles.pos}`}>
                                +
                                {(
                                    (yesCount / ASSESSMENT_ITEMS.length) *
                                    10
                                ).toFixed(1)}
                                %
                            </p>
                            <p className={styles.muted}>Estimated adjustment</p>
                        </div>
                    </div>
                    <div className={styles.summaryCard}>
                        <p className={styles.summaryText}>
                            Your property has a condition score of{' '}
                            <strong className={getScoreStyle(score)}>
                                {score}/10
                            </strong>
                            , rated{' '}
                            <strong className={getScoreStyle(score)}>
                                {getScoreLabel(score)}
                            </strong>
                            .{' '}
                            {score >= 7
                                ? 'Your property is in excellent condition and positively adjusts your valuation.'
                                : score >= 5
                                  ? 'Good condition with some areas for improvement.'
                                  : 'Several areas could be improved to increase your property value.'}
                        </p>
                    </div>
                    <div className={styles.actionRow}>
                        <button
                            className={styles.retakeButton}
                            onClick={() => {
                                setAssessmentResp({})
                                setCurrentStep(0)
                                setIsSaved(false)
                            }}
                        >
                            Retake
                        </button>
                        <button
                            className={styles.saveButton}
                            onClick={handleSave}
                            disabled={isSaving || isSaved}
                        >
                            {isSaved
                                ? 'Saved!'
                                : isSaving
                                  ? 'Saving...'
                                  : 'Save Assessment'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
