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
    'Your goals',
    'Thanks, you are all set!',
]

export const GOALS = [
    {
        id: 'sell',
        label: "I'm looking to sell soon",
        description:
            'Get valuation estimates and market insights to price competitively',
    },
    {
        id: 'track',
        label: "Track my property's value",
        description:
            'Monitor your investment and stay informed on local market trends',
    },
    {
        id: 'documents',
        label: 'Manage my documents',
        description:
            'Keep deeds, certificates, and important files organised in one place',
    },
    {
        id: 'condition',
        label: "Assess my property's condition",
        description:
            'Identify improvements that can increase value and buyer confidence',
    },
]
