export interface TransactionData {
    pricePaid: number
    transactionDate: string
    propertyType?: { prefLabel: string }
}

export interface PropertyTypeInfo {
    type: string
    averagePrice: number
    count: number
}
export interface MonthlyMarketTrend {
    month: string
    averagePrice: number
    volume: number
}
export interface YearlyMarketTrend {
    year: string
    averagePrice: number
    volume: number
}
