export interface TransactionData {
    pricePaid: number
    transactionDate: string
    propertyType?: { prefLabel: string }
    address?: { paon: string; street: string }
}

export interface PropertyTypeInfo {
    type: string
    averagePrice: number
    count: number
}
export interface YearlyMarketTrend {
    year: string
    averagePrice: number
    volume: number
}
