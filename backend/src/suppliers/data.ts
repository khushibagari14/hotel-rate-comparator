export interface SupplierHotel {
  hotelId: string;
  name: string;
  /** Price per night. */
  price: number;
}

export type SupplierId = 'A' | 'B';

/**
 * Sample hotels by lower-case city. Prices are fixed so results are predictable:
 * Supplier A is cheapest in Delhi, Supplier B in Mumbai, and they tie in Goa.
 */
export const supplierHotels: Record<SupplierId, ReadonlyMap<string, SupplierHotel[]>> = {
  A: new Map([
    [
      'delhi',
      [
        { hotelId: 'A-DEL-1', name: 'Capital Grand', price: 4200 },
        { hotelId: 'A-DEL-2', name: 'Lotus Residency', price: 5600 },
      ],
    ],
    [
      'mumbai',
      [
        { hotelId: 'A-BOM-1', name: 'Harbour View', price: 7200 },
        { hotelId: 'A-BOM-2', name: 'Marine Plaza', price: 8900 },
      ],
    ],
    [
      'goa',
      [
        { hotelId: 'A-GOI-1', name: 'Palm Beach Resort', price: 5000 },
        { hotelId: 'A-GOI-2', name: 'Sunset Cove', price: 6400 },
      ],
    ],
  ]),
  B: new Map([
    [
      'delhi',
      [
        { hotelId: 'B-DEL-1', name: 'Capital Grand', price: 4750 },
        { hotelId: 'B-DEL-2', name: 'Garden Court', price: 5100 },
      ],
    ],
    [
      'mumbai',
      [
        { hotelId: 'B-BOM-1', name: 'Harbour View', price: 6500 },
        { hotelId: 'B-BOM-2', name: 'City Lights Inn', price: 7000 },
      ],
    ],
    [
      'goa',
      [
        { hotelId: 'B-GOI-1', name: 'Palm Beach Resort', price: 5000 },
        { hotelId: 'B-GOI-2', name: 'Coconut Bay', price: 5800 },
      ],
    ],
  ]),
};
