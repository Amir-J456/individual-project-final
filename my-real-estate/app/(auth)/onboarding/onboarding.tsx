'use client'
import { supabase } from '@/app/lib/supabase'
import { Check, ChevronLeft, ChevronRight, LayoutDashboard } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import styles from '../../styles/auth.module.css'
import { DOMAIN_FEATURES, GOALS, PROPERTY_TYPES } from './constants'

export default function Onboarding() {
    const router = useRouter()
    const [onBoardingStep, setOnboardingStep] = useState(0)
    const [error, setError] = useState('')
    const [isloading, setIsLoading] = useState(false)
    const [subAttempt, setSubAttempt] = useState(false)
    const [selectedGoals, setSelectedGoals] = useState<string[]>([])
    const [onboardingFields, setOnboardingFields] = useState({
        address: '',
        postcode: '',
        bedrooms: '',
        property_type: '',
    })

    const toggleGoal = (id: string) => {
        setSelectedGoals((prev) =>
            prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
        )
    }

    const handleSubmit = async () => {
        setIsLoading(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { error: networkError } = await supabase
            .from('user_property')
            .upsert(
                {
                    user_id: user.id,
                    address: onboardingFields.address,
                    postcode: onboardingFields.postcode,
                    bedrooms: Number(onboardingFields.bedrooms),
                    property_type: onboardingFields.property_type,
                },
                { onConflict: 'user_id' }
            )
        setIsLoading(false)
        if (networkError) {
            setError(networkError.message)
            return
        }
        router.push('/')
    }

    const hasEmptyFieldsCheck = () => {
        setSubAttempt(true)
        if (
            !onboardingFields.address ||
            !onboardingFields.postcode ||
            !onboardingFields.bedrooms ||
            !onboardingFields.property_type
        )
            return
        setSubAttempt(false)
        setOnboardingStep(2)
    }

    return (
        <div className={styles.signInPage}>
            <div className={styles.onBoardingArea}>
                <div className={styles.loginText}>
                    <div className={styles.logoIcon}>
                        <LayoutDashboard size={26} color="white" />
                    </div>
                    <h1 className={styles.loginTitle}>Welcome to HomePal</h1>
                    <p className={styles.subTitle}>
                        Your personal property management hub
                    </p>
                </div>

                {onBoardingStep === 0 && (
                    <div className={styles.inputFormBox}>
                        <div className={styles.featuresBox}>
                            {DOMAIN_FEATURES.map((features) => {
                                const FeatureIcon = features.icon
                                return (
                                    <div
                                        key={features.title}
                                        className={styles.featuresArea}
                                    >
                                        <div
                                            className={
                                                styles.featuresIconStyling
                                            }
                                        >
                                            <FeatureIcon
                                                size={18}
                                                color="var(--color-accent)"
                                            />
                                        </div>
                                        <p>{features.title}</p>
                                        <p className={styles.subTitle}>
                                            {features.subTitle}
                                        </p>
                                    </div>
                                )
                            })}
                        </div>
                        <button
                            className={styles.signInButton}
                            onClick={() => setOnboardingStep(1)}
                        >
                            Get started
                            <ChevronRight size={16} />
                        </button>
                    </div>
                )}

                {onBoardingStep === 1 && (
                    <div className={styles.inputFormBox}>
                        <div className={styles.signInFieldBox}>
                            <div className={styles.fieldStyles}>
                                <label className={styles.loginLabel}>
                                    Property Address
                                </label>
                                <input
                                    type="text"
                                    className={`${styles.inputField} ${styles.inputFieldOnboarding} ${!onboardingFields.address && subAttempt ? styles.inputError : ''}`}
                                    placeholder="e.g. 64 Zoo Lane"
                                    value={onboardingFields.address}
                                    onChange={(e) =>
                                        setOnboardingFields({
                                            ...onboardingFields,
                                            address: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div className={styles.fieldStyles}>
                                <label className={styles.loginLabel}>
                                    Postcode
                                </label>
                                <input
                                    type="text"
                                    className={`${styles.inputField} ${styles.inputFieldOnboarding} ${!onboardingFields.postcode && subAttempt ? styles.inputError : ''}`}
                                    placeholder="e.g. AB1 2CD"
                                    value={onboardingFields.postcode}
                                    onChange={(e) =>
                                        setOnboardingFields({
                                            ...onboardingFields,
                                            postcode:
                                                e.target.value.toUpperCase(),
                                        })
                                    }
                                />
                            </div>
                            <div className={styles.fieldStyles}>
                                <label className={styles.loginLabel}>
                                    Property Type
                                </label>
                                <div
                                    className={`${styles.propertyTypeBox} ${!onboardingFields.property_type && subAttempt ? styles.inputError : ''}`}
                                >
                                    {PROPERTY_TYPES.map((type) => (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() =>
                                                setOnboardingFields({
                                                    ...onboardingFields,
                                                    property_type: type,
                                                })
                                            }
                                            className={`${styles.propertyTypeButton} ${onboardingFields.property_type === type ? styles.propertyTypeButtonActive : ''}`}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                                {subAttempt &&
                                    !onboardingFields.property_type && (
                                        <p className={styles.onError}>
                                            Please select a property type
                                        </p>
                                    )}
                            </div>
                            <div className={styles.fieldStyles}>
                                <label className={styles.loginLabel}>
                                    Bedrooms
                                </label>
                                <select
                                    className={`${styles.inputField} ${styles.inputFieldOnboarding} ${!onboardingFields.bedrooms && subAttempt ? styles.inputError : ''}`}
                                    value={onboardingFields.bedrooms}
                                    onChange={(e) =>
                                        setOnboardingFields({
                                            ...onboardingFields,
                                            bedrooms: e.target.value,
                                        })
                                    }
                                >
                                    <option value="">Select</option>
                                    {[1, 2, 3, 4, 5, 6].map((number) => (
                                        <option key={number} value={number}>
                                            {number}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        {error && <p className={styles.onError}>{error}</p>}
                        <div className={styles.propertyRowButtons}>
                            <button
                                className={styles.backButton}
                                onClick={() => setOnboardingStep(0)}
                            >
                                <ChevronLeft size={16} />
                                Back
                            </button>
                            <button
                                className={styles.signInButton}
                                onClick={hasEmptyFieldsCheck}
                            >
                                Continue
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}

                {onBoardingStep === 2 && (
                    <div className={styles.inputFormBox}>
                        <div className={styles.signInFieldBox}>
                            <div>
                                <p className={styles.loginLabel}>
                                    What are your goals?
                                </p>
                                <p className={styles.subTitle}>
                                    Select all that apply
                                </p>
                            </div>
                            <div className={styles.goalsBox}>
                                {GOALS.map((goal) => {
                                    const selected = selectedGoals.includes(
                                        goal.id
                                    )
                                    return (
                                        <button
                                            key={goal.id}
                                            type="button"
                                            onClick={() => toggleGoal(goal.id)}
                                            className={`${styles.goalButton} ${selected ? styles.goalButtonActive : ''}`}
                                        >
                                            <div className={styles.goalText}>
                                                <p className={styles.goalLabel}>
                                                    {goal.label}
                                                </p>
                                                <p className={styles.subTitle}>
                                                    {goal.description}
                                                </p>
                                            </div>
                                            <div
                                                className={`${styles.goalCheck} ${selected ? styles.goalCheckActive : ''}`}
                                            >
                                                {selected && (
                                                    <Check
                                                        size={12}
                                                        color="white"
                                                    />
                                                )}
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                        <div className={styles.propertyRowButtons}>
                            <button
                                className={styles.backButton}
                                onClick={() => setOnboardingStep(1)}
                            >
                                <ChevronLeft size={16} />
                                Back
                            </button>
                            <button
                                className={styles.signInButton}
                                onClick={() => setOnboardingStep(3)}
                            >
                                {selectedGoals.length === 0
                                    ? 'Skip'
                                    : `Continue (${selectedGoals.length})`}
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}

                {onBoardingStep === 3 && (
                    <div className={styles.inputFormBox}>
                        <h2>You're all set!</h2>
                        <p className={styles.subTitle}>
                            Here's a summary of your property:
                        </p>
                        <div className={styles.summaryBox}>
                            <div>
                                <p className={styles.loginLabel}>Address</p>
                                <p>{onboardingFields.address}</p>
                            </div>
                            <div>
                                <p className={styles.loginLabel}>Postcode</p>
                                <p>{onboardingFields.postcode}</p>
                            </div>
                            <div>
                                <p className={styles.loginLabel}>Bedrooms</p>
                                <p>{onboardingFields.bedrooms}</p>
                            </div>
                            <div>
                                <p className={styles.loginLabel}>
                                    Property Type
                                </p>
                                <p>{onboardingFields.property_type}</p>
                            </div>
                        </div>
                        {selectedGoals.length > 0 && (
                            <div className={styles.goalPills}>
                                {selectedGoals.map((id) => {
                                    const goal = GOALS.find((g) => g.id === id)
                                    return (
                                        <span
                                            key={id}
                                            className={styles.goalPill}
                                        >
                                            {goal?.label}
                                        </span>
                                    )
                                })}
                            </div>
                        )}
                        {error && <p className={styles.onError}>{error}</p>}
                        <div className={styles.propertyRowButtons}>
                            <button
                                className={styles.backButton}
                                onClick={() => setOnboardingStep(2)}
                            >
                                <ChevronLeft size={16} />
                                Back
                            </button>
                            <button
                                className={styles.signInButton}
                                disabled={isloading}
                                onClick={handleSubmit}
                            >
                                {isloading ? (
                                    <span className={styles.loadingSpinAnim} />
                                ) : (
                                    'Go to Dashboard'
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
