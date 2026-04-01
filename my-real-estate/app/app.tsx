'use client'
import styles from './app.module.css'
import SideBarNav from './components/sideBarNav/sideBarNav'

export default function App({ children }: { children: React.ReactNode }) {
    //main app component that renders the components and pages
    return (
        <div className={styles.container}>
            <SideBarNav />
            <main className={styles.main}>{children}</main>
        </div>
    )
}
