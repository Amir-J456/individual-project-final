import { Calculator, ClipboardList, FolderOpen, TrendingUp } from 'lucide-react'
import { NavActions } from './overview.models'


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
