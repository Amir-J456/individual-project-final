'use client'
import { PROPERTY_TYPES } from '@/app/(auth)/onboarding/constants'
import { supabase } from '@/app/lib/supabase'
import { AlertTriangle, Save, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import styles from './settings.module.css'

export default function Settings() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [memberSince, setMemberSince] = useState('')
    const [theme, setTheme] = useState<'dark' | 'light'>('dark')

    useEffect(() => {
        const saved = localStorage.getItem('theme') as 'dark' | 'light' | null
        setTheme(saved ?? 'dark')
    }, [])

    const toggleTheme = () => {
        const next = theme === 'dark' ? 'light' : 'dark'
        document.documentElement.setAttribute('data-theme', next)
        localStorage.setItem('theme', next)
        setTheme(next)
    }
    const [isSaving, setIsSaving] = useState(false)
    const [saveError, setSaveError] = useState('')
    const [saveSuccess, setSaveSuccess] = useState(false)
    const [confirmRemove, setConfirmRemove] = useState(false)
    const [isRemoving, setIsRemoving] = useState(false)
    const [fields, setFields] = useState({
        address: '',
        postcode: '',
        bedrooms: '',
        property_type: '',
    })

    useEffect(() => {
        const load = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) return
            setEmail(user.email ?? '')
            if (user.created_at) {
                setMemberSince(
                    new Date(user.created_at).toLocaleDateString('en-GB', {
                        month: 'long',
                        year: 'numeric',
                    })
                )
            }
            const { data: property } = await supabase
                .from('user_property')
                .select('address, postcode, bedrooms, property_type')
                .eq('user_id', user.id)
                .maybeSingle()
            if (property) {
                setFields({
                    address: property.address ?? '',
                    postcode: property.postcode ?? '',
                    bedrooms: String(property.bedrooms ?? ''),
                    property_type: property.property_type ?? '',
                })
            }
        }
        load()
    }, [])

    const handleSave = async () => {
        setIsSaving(true)
        setSaveError('')
        setSaveSuccess(false)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { error } = await supabase
            .from('user_property')
            .update({
                address: fields.address,
                postcode: fields.postcode.toUpperCase(),
                bedrooms: Number(fields.bedrooms),
                property_type: fields.property_type,
            })
            .eq('user_id', user.id)
        setIsSaving(false)
        if (error) {
            setSaveError(error.message)
        } else {
            setSaveSuccess(true)
            setTimeout(() => setSaveSuccess(false), 3000)
        }
    }

    const handleRemoveProperty = async () => {
        setIsRemoving(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { data: property } = await supabase
            .from('user_property')
            .select('postcode')
            .eq('user_id', user.id)
            .maybeSingle()
        await Promise.all([
            supabase.from('user_property').delete().eq('user_id', user.id),
            supabase
                .from('property_valuations')
                .delete()
                .eq('user_id', user.id),
            supabase.from('property_docs').delete().eq('user_id', user.id),
            property?.postcode
                ? supabase
                      .from('property_market_info')
                      .delete()
                      .eq('postcode', property.postcode)
                : Promise.resolve(),
        ])
        router.push('/onboarding')
        router.refresh()
    }

    return (
        <div className={styles.settingsPage}>
            <div>
                <h1 className={styles.settingsHeader}>Settings</h1>
                <p className={styles.muted}>Manage your account and property</p>
            </div>

            <div className={styles.settingsSection}>
                <div className={styles.sectionHeader}>
                    <User size={18} color="var(--color-accent)" />
                    <span>Account</span>
                </div>
                <div className={styles.infoGrid}>
                    <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Email</span>
                        <span className={styles.infoValue}>{email}</span>
                    </div>
                    <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Member since</span>
                        <span className={styles.infoValue}>{memberSince}</span>
                    </div>
                    <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Theme</span>
                        <button
                            className={styles.themeToggle}
                            onClick={toggleTheme}
                        >
                            {theme === 'dark'
                                ? 'Switch to Light'
                                : 'Switch to Dark'}
                        </button>
                    </div>
                </div>
            </div>

            <div className={styles.settingsSection}>
                <div className={styles.sectionHeader}>
                    <span>Property Details</span>
                </div>
                <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Address</label>
                        <input
                            className={styles.input}
                            value={fields.address}
                            onChange={(e) =>
                                setFields({
                                    ...fields,
                                    address: e.target.value,
                                })
                            }
                            placeholder="e.g. 64 Zoo Lane"
                        />
                    </div>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Postcode</label>
                        <input
                            className={styles.input}
                            value={fields.postcode}
                            onChange={(e) =>
                                setFields({
                                    ...fields,
                                    postcode: e.target.value.toUpperCase(),
                                })
                            }
                            placeholder="e.g. AB1 2CD"
                        />
                    </div>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Bedrooms</label>
                        <select
                            className={styles.input}
                            value={fields.bedrooms}
                            onChange={(e) =>
                                setFields({
                                    ...fields,
                                    bedrooms: e.target.value,
                                })
                            }
                        >
                            <option value="">Select</option>
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>
                            Property Type
                        </label>
                        <div className={styles.typeGrid}>
                            {PROPERTY_TYPES.map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() =>
                                        setFields({
                                            ...fields,
                                            property_type: type,
                                        })
                                    }
                                    className={`${styles.typeButton} ${fields.property_type === type ? styles.typeButtonActive : ''}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                {saveError && <p className={styles.error}>{saveError}</p>}
                {saveSuccess && (
                    <p className={styles.success}>Changes saved successfully</p>
                )}
                <button
                    className={styles.saveButton}
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <span className={styles.spinner} />
                    ) : (
                        <>
                            <Save size={15} />
                            Save Changes
                        </>
                    )}
                </button>
            </div>

            <div
                className={`${styles.settingsSection} ${styles.dangerSection}`}
            >
                <div className={styles.sectionHeader}>
                    <AlertTriangle size={18} color="var(--color-error)" />
                    <span className={styles.dangerTitle}>Remove Property</span>
                </div>
                <p className={styles.muted}>
                    This will permanently remove your property, documents, and
                    valuation data. You can re-register through onboarding.
                </p>
                {!confirmRemove ? (
                    <button
                        className={styles.removeButton}
                        onClick={() => setConfirmRemove(true)}
                    >
                        Remove Property
                    </button>
                ) : (
                    <div className={styles.confirmBox}>
                        <p className={styles.confirmText}>
                            Are you sure? This cannot be undone.
                        </p>
                        <div className={styles.confirmButtons}>
                            <button
                                className={styles.cancelButton}
                                onClick={() => setConfirmRemove(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className={styles.removeButton}
                                onClick={handleRemoveProperty}
                                disabled={isRemoving}
                            >
                                {isRemoving ? (
                                    <span className={styles.spinner} />
                                ) : (
                                    'Yes, remove it'
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
