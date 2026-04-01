'use client'

import { supabase } from '@/app/lib/supabase'
import { useRouter } from 'next/router'
import { useState } from 'react'
import styles from '../../styles/auth.module.css'

export default function onboardingPage() {
    const router = useRouter()
    const [error, setError] = useState('')
    const [onboardingFields, setOnboardingFields] = useState({
        address: '',
        postcode: '',
        bedrooms: '',
        bathrooms: '',
        property_type: '',
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { error: networkError } = await supabase
            .from('user_property')
            .insert({
                user_id: user.id,
                address: onboardingFields.address,
                postcode: onboardingFields.postcode,
                bedrooms: Number(onboardingFields.bedrooms),
                bathrooms: Number(onboardingFields.bathrooms),
                property: onboardingFields.property_type,
            })
        if (networkError) {
            setError(networkError.message)
        }
        router.push('/')
    }
    return (
        <div className={styles.signInPage}>
            <div className={styles.loginArea}></div>
        </div>
    )
}
