'use client'
import { supabase } from '@/app/lib/supabase'
import { LayoutDashboard, LogOut, Settings, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { navBarItems } from './sideBarNav.models'
import styles from './sideBarNav.module.css'

export default function SideBarNav() {
    const paths = usePathname()
    const [email, setEmail] = useState('')
    const [memberSince, setMemberSince] = useState('')
    const [docCount, setDocCount] = useState(0)
    const [conditionScore, setConditionScore] = useState<number | null>(null)

    useEffect(() => {
        supabase.auth.getUser().then(async ({ data: { user } }) => {
            if (!user) return
            setEmail(user.email ?? '')
            if (user.created_at) {
                setMemberSince(
                    new Date(user.created_at).toLocaleDateString('en-GB', {
                        month: 'short',
                        year: 'numeric',
                    })
                )
            }
            const [{ count }, { data: valuation }] = await Promise.all([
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
            setDocCount(count ?? 0)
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
                }
            }
        })
    }, [])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        window.location.href = '/login'
    }

    const displayName = email.split('@')[0]

    return (
        <aside className={styles.aside}>
            <div>
                <div className={styles.logo}>
                    <div className={styles.iconLogo}>
                        <LayoutDashboard size={22} color="white" />
                    </div>
                    <span className={styles.logoText}>HomePal</span>
                </div>
                <nav className={styles.nav}>
                    <h1 className={styles.menuText}>Main Menu</h1>
                    {navBarItems.map((item) => {
                        const Icon = item.icon
                        const isActive = paths === item.path
                        return (
                            <Link
                                key={item.path}
                                href={item.path}
                                className={`${styles.link} ${isActive ? styles.linkActive : ''}`}
                            >
                                <Icon className={styles.icon} />
                                <span className={styles.label}>
                                    {item.navName}
                                </span>
                            </Link>
                        )
                    })}
                </nav>
                <div className={styles.quickStatsSection}>
                    <p className={styles.quickStatsLabel}>Quick Stats</p>
                    <div className={styles.quickStatsBox}>
                        <div className={styles.quickStatRow}>
                            <span>Documents</span>
                            <span className={styles.quickStatValue}>
                                {docCount}
                            </span>
                        </div>
                        <div className={styles.quickStatRow}>
                            <span>Condition</span>
                            {conditionScore !== null ? (
                                <span className={styles.quickStatValue}>
                                    {conditionScore}/10
                                </span>
                            ) : (
                                <Link
                                    href="/condition"
                                    className={styles.quickStatLink}
                                >
                                    Assess now
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <div className={styles.bottomSection}>
                <Link
                    href="/settings"
                    className={`${styles.bottomButton} ${paths === '/settings' ? styles.bottomButtonActive : ''}`}
                >
                    <Settings size={18} />
                    <span>Settings</span>
                </Link>
                <div className={styles.userProfile}>
                    <div className={styles.userAvatar}>
                        <User size={14} color="white" />
                    </div>
                    <div className={styles.userInfo}>
                        <span className={styles.userName}>{displayName}</span>
                        <span className={styles.userEmailText}>
                            {memberSince ? `Since ${memberSince}` : email}
                        </span>
                    </div>
                    <button
                        onClick={handleSignOut}
                        className={styles.logoutButton}
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </aside>
    )
}
