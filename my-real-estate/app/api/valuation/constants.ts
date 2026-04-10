export const Valuation_URL = (postcode: string, propertyType?: string) => {
    const base = `https://landregistry.data.gov.uk/data/ppi/transaction-record.json?propertyAddress.postcode=${encodeURIComponent(postcode)}&_pageSize=500&_sort=-transactionDate`
    return propertyType
        ? `${base}&propertyType.prefLabel=${encodeURIComponent(propertyType)}`
        : base
}
