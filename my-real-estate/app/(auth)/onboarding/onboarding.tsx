'use client'
import { supabase } from '@/app/lib/supabase'
import { ChevronLeft, ChevronRight, LayoutDashboard } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import styles from '../../styles/auth.module.css'
import { DOMAIN_FEATURES, PROPERTY_TYPES } from './constants'

export default function Onboarding() {
    const router = useRouter()
    const [onBoardingStep, setOnboardingStep] = useState(0)
    const [error, setError] = useState('')
    const [isloading, setIsLoading] = useState(false)
    const [subAttempt, setSubAttempt] = useState(false)
    const [onboardingFields, setOnboardingFields] = useState({
        address: '',
        postcode: '',
        bedrooms: '',
        property_type: '',
    })

    const handleSubmit = async () => {
        setIsLoading(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        console.log(user)
        if (!user) return
        const { error: networkError } = await supabase
            .from('user_property')
            .insert({
                user_id: user.id,
                address: onboardingFields.address,
                postcode: onboardingFields.postcode,
                bedrooms: Number(onboardingFields.bedrooms),
                property_type: onboardingFields.property_type,
            })
        console.log(networkError)
        setIsLoading(false)
        if (networkError) {
            setError(networkError.message)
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
                        <h2>Set up complete!</h2>
                        <p>Summary down below of your property details:</p>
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
                        {error && <p className={styles.onError}>{error}</p>}
                        <div>
                            <button
                                className={styles.backButton}
                                onClick={() => setOnboardingStep(1)}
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
                                    'Complete'
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
