import {
    Calculator,
    ClipboardList,
    FolderOpen,
    LayoutDashboard,
    LucideIcon,
    TrendingUp,
} from 'lucide-react'

export interface NavBarItem {
    path: string
    navName: string
    icon: LucideIcon
}
export const navBarItems = [
    { path: '/', navName: 'Dashboard', icon: LayoutDashboard },
    { path: '/valuation', navName: 'Valuation', icon: Calculator },
    { path: '/condition', navName: 'Condition', icon: ClipboardList },
    { path: '/documents', navName: 'Documents', icon: FolderOpen },
    { path: '/market', navName: 'Market', icon: TrendingUp },
]
