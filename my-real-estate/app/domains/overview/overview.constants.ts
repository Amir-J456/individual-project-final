import { Calculator, ClipboardList, FolderOpen, TrendingUp } from 'lucide-react'
import { NavActions, NavBarStats } from './overview.models'

export const stats: NavBarStats[] = [
    {
        label: 'Estimated Value',
        value: '£425,000',
        change: '+2.3%',
        trend: 'up',
    },
    {
        label: 'Market Average',
        value: '£398,000',
        change: '+1.8%',
        trend: 'up',
    },
    {
        label: 'Documents',
        value: '0',
        change: 'None uploaded',
        trend: 'stable',
    },
    {
        label: 'Condition Score',
        value: '—',
        change: 'Not assessed',
        trend: 'stable',
    },
]

export const actions: NavActions[] = [
    {
        title: 'Valuation',
        subtitle: 'Get an updated estimate of your property value',
        icon: Calculator,
        redirect: '/valuation',
    },
    {
        title: 'Condition',
        subtitle: 'Assess your property condition and its impact on value',
        icon: ClipboardList,
        redirect: '/condition',
    },
    {
        title: 'Documents',
        subtitle: 'Store and organise your property documents',
        icon: FolderOpen,
        redirect: '/documents',
    },
    {
        title: 'Market',
        subtitle: 'View local market trends and price comparisons',
        icon: TrendingUp,
        redirect: '/market',
    },
]
