'use client'
import styles from './app.module.css'
import SideBarNav from './components/sideBarNav/sideBarNav'

export default function App({ children }: { children: React.ReactNode }) {
    return (
        <div className={styles.container}>
            <SideBarNav />
            <main className={styles.main}>{children}</main>
        </div>
    )
}
