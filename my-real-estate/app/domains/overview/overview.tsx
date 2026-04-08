'use client'
import { supabase } from '@/app/lib/supabase'
import { CirclePlus, Home, TrendingDown, TrendingUp } from 'lucide-react'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { actions, stats } from './overview.constants'
import styles from './overview.module.css'
export function Overview() {
    const [propertyFields, setPropertyFields] = useState<{
        address: string
        postcode: string
        property_type: string
        bedrooms: number
    } | null>(null)
    const [isEditing, setIsEditing] = useState(false)
    const [editFields, setEditFields] = useState({
        address: '',
        postcode: '',
        property_type: '',
        bedrooms: '',
    })
    const [isSaving, setIsSaving] = useState(false)
    useEffect(() => {
        const getPropertyData = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) return
            const { data: propertyInfo } = await supabase
                .from('user_property')
                .select('address, postcode, property_type, bedrooms')
                .eq('user_id', user.id)
                .maybeSingle()
            if (propertyInfo) setPropertyFields(propertyInfo)
        }
        getPropertyData()
    }, [])
    const handleEdit = () => {
        setEditFields({
            address: propertyFields?.address || '',
            postcode: propertyFields?.postcode || '',
            property_type: propertyFields?.property_type || '',
            bedrooms: propertyFields?.bedrooms.toString() || '',
        })
        setIsEditing(true)
    }
    const handleSave = async () => {
        setIsSaving(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { error } = await supabase
            .from('user_property')
            .update({
                address: editFields.address,
                postcode: editFields.postcode,
                property_type: editFields.property_type,
                bedrooms: Number(editFields.bedrooms),
            })
            .eq('user_id', user.id)
        if (!error) {
            setPropertyFields({
                address: editFields.address,
                postcode: editFields.postcode,
                property_type: editFields.property_type,
                bedrooms: Number(editFields.bedrooms),
            })
            setIsEditing(false)
        }
        setIsSaving(false)
    }
    return (
        <div className={styles.overviewPage}>
            <div>
                <h1 className={styles.overviewTitle}>Overview</h1>
                <p className={styles.muted}> Summary of your property</p>
            </div>

            {propertyFields ? (
                <div className={styles.overviewBackground}>
                    <div className={styles.overviewRows}>
                        <Home size={18} color="var(--color-accent)" />
                        <span>Your Property</span>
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
                {stats.map((propStat) => (
                    <div
                        key={propStat.label}
                        className={styles.overviewBackground}
                    >
                        <p className={styles.muted}>{propStat.label}</p>
                        <p>{propStat.value}</p>
                        <p
                            className={`${styles.analyticsBoard} ${
                                propStat.trend === 'up'
                                    ? styles.trendUpStyle
                                    : propStat.trend === 'down'
                                      ? styles.trendDownStyle
                                      : styles.muted
                            }`}
                        >
                            {propStat.trend === 'up' && (
                                <TrendingUp size={12} />
                            )}
                            {propStat.trend === 'down' && (
                                <TrendingDown size={12} />
                            )}
                            {propStat.change}
                        </p>
                    </div>
                ))}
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
                                    <ActionIcon
                                        size={20}
                                        color="var(--color-accent)"
                                    />
                                </div>
                                <div>
                                    <p>{action.title}</p>
                                    <p className={styles.muted}>
                                        {action.subtitle}
                                    </p>
                                </div>
                            </Link>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
