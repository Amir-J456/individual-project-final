export interface PropertyDetails {
    address: string
    postcode: string
    property_type: string
    bedrooms: number
}

export interface ValuationRecord {
    basePrice: number
    marketTrendPercentage: number
    conditionAdjustment: number
    estimatedValue: number
}
export interface AssessmentItem {
    id: string
    category: string
    question: string
}

export const ASSESSMENT_ITEMS = [
    {
        id: 'roof',
        category: 'Structure',
        question:
            'Roof in good condition? (this can be missing tiles, leakage etc.)',
    },
    {
        id: 'walls',
        category: 'Structure',
        question: 'Walls do not have structural issues or visible cracks?',
    },
    {
        id: 'damp',
        category: 'Structure',
        question: 'No signs of damp or mold?',
    },
    {
        id: 'windows',
        category: 'Fittings',
        question: 'Double glazed windows installed?',
    },
    {
        id: 'heating',
        category: 'Systems',
        question: 'Central heating system is in functional condition?',
    },
    {
        id: 'insulation',
        category: 'Systems',
        question: 'Well installed loft and wall insulation',
    },
    {
        id: 'electrical',
        category: 'Systems',
        question: 'Electrical wiring is up to modern standards',
    },
    {
        id: 'kitchen',
        category: 'Interior',
        question: 'Kitchen has been renovated/maintained in the last decade?',
    },
    {
        id: 'bathroom',
        category: 'Interior',
        question: 'Bathroom(s) in good condition?',
    },
    {
        id: 'garden',
        category: 'Exterior',
        question: 'Garden is in good condition and maintained well?',
    },
    {
        id: 'parking',
        category: 'Exterior',
        question: 'Curb parking available?',
    },
    {
        id: 'plumbing',
        category: 'Systems',
        question: 'Plumbing is in good condition? No leaks?',
    },
]
