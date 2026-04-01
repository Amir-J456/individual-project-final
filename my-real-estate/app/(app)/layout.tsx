import App from '../app'

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return <App>{children}</App>
}
