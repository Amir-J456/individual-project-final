import { Calculator, ClipboardList, FolderOpen, TrendingUp } from 'lucide-react'

export const PROPERTY_TYPES = [
    'Detached',
    'Terraced',
    'Bungalow',
    'Flat',
    'Semi-Detached',
]
export const DOMAIN_FEATURES = [
    {
        icon: Calculator,
        title: 'Valuation',
        subTitle: 'property prices are estimated via local data',
    },
    {
        icon: ClipboardList,
        title: 'Condition evaluation',
        subTitle: 'Checklist to help assess an estimation of your property',
    },
    {
        icon: FolderOpen,
        title: 'Document Storage',
        subTitle: 'Securely store property related documents here',
    },
    {
        icon: TrendingUp,
        title: 'Market analytics',
        subTitle: 'Local property market trends can be viewed here',
    },
]
export const ONBOARDING_FLOW = [
    'Welcome',
    'Your property details',
    'Thanks, you are all set!',
]
