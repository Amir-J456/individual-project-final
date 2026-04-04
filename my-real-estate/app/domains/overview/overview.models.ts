import { LucideIcon } from 'lucide-react'

export interface NavBarStats {
    trend: 'up' | 'down' | 'stable'
    label: string
    value: string
    change: string
}

export interface NavActions {
    title: string
    subtitle: string
    icon: LucideIcon
    redirect: string
}
