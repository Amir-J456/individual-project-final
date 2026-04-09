export const Valuation_URL = (postcode: string, propertyType: string) =>
    `https://landregistry.data.gov.uk/data/ppi/transaction-record.json?propertyAddress.postcode=${encodeURIComponent(postcode)}&propertyType.prefLabel=${encodeURIComponent(propertyType)}&_pageSize=50&_sort=-transactionDate`
