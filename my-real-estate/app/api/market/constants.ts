const getHpimonthCalc = () => {
    const hpiDate = new Date()
    hpiDate.setMonth(hpiDate.getMonth() - 3)
    const hpiY = hpiDate.getFullYear()
    const hpiMonthNew = String(hpiDate.getMonth() + 1).padStart(2, '0')
    return `${hpiY}-${hpiMonthNew}`
}

export const Price_Paid_URL = (postcode: string) =>
    `https://landregistry.data.gov.uk/data/ppi/address.json?postcode=${encodeURIComponent(postcode)}&_pageSize=10`
export const ukHpi_Url = (month: string) =>
    `https://landregistry.data.gov.uk/data/ukhpi/month/${month}.json`

export const hpiMonth = getHpimonthCalc()

export const getMarketTrend = (hpiData: Record<string, unknown>): number => {
    const currentHpi = hpiData?.['ukhpi:housePriceIndex'] as number
    const previousHpi = hpiData?.['ukhpi:housePriceIndexSA'] as number
    if (!currentHpi || !previousHpi) {
        return 0
    }
    return parseFloat(((currentHpi - previousHpi) / previousHpi).toFixed(4))
}
