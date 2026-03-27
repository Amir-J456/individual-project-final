//File for type and interface definitions

export interface Property {
    address: string;
    postcode: string;
    estimatedValue: number;
    bedrooms: number;
    houseType: string;
}
export interface SoldPropertyPrice {
    address: string;
    price: number;
    dateSold: string;
    houseType: string;
}
