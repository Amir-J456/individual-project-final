const getHpimonthCalc = () => {
    const hpiDate = new Date()
    //HmM land registery data for house price index is 3 months behind, hence the -3.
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
    //checks annual percentages, if not found then it will fallback onto monthly percentages for the market trend percentage.
    const annualChange = hpiData?.['ukhpi:percentageAnnualChange'] as number
    if (annualChange != null && !isNaN(Number(annualChange))) {
        return parseFloat((Number(annualChange) / 100).toFixed(4))
    }
    const monthlyChange = hpiData?.['ukhpi:percentageChange'] as number
    if (monthlyChange != null && !isNaN(Number(monthlyChange))) {
        return parseFloat((Number(monthlyChange) / 100).toFixed(4))
    }
    return 0
}
