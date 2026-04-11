import { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'HomePal',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: `(function(){var t=localStorage.getItem('theme')||'dark';document.documentElement.setAttribute('data-theme',t);})();` }} />
            </head>
            <body>{children}</body>
        </html>
    )
}
