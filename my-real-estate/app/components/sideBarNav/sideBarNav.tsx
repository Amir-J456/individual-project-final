'use client'
import { LayoutDashboard } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navBarItems } from './sideBarNav.models'
import styles from './sideBarNav.module.css'

export default function SideBarNav() {
    const paths = usePathname()

    return (
        <aside className={styles.aside}>
            <div className={styles.logo}>
                <div className={styles.iconLogo}>
                    <LayoutDashboard size={20} color="white" />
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
                            <span className={styles.label}>{item.navName}</span>
                        </Link>
                    )
                })}
            </nav>
        </aside>
    )
}
