import type { SupplierHotel, SupplierId } from '../suppliers/data';
import type { SupplierBehavior } from '../suppliers/router';

export interface HotelSearchInput {
  city: string;
  /** ISO date, YYYY-MM-DD. */
  checkIn: string;
  /** ISO date, YYYY-MM-DD. */
  checkOut: string;
  /** Asks the mock suppliers to misbehave, for demos. */
  behaviors?: Partial<Record<SupplierId, SupplierBehavior>>;
}

export interface SupplierRequest {
  supplier: SupplierId;
  city: string;
  checkIn: string;
  checkOut: string;
  behavior?: SupplierBehavior;
}

export interface HotelOffer extends SupplierHotel {
  supplier: SupplierId;
}

export type HotelSearchResult = (
  | { status: 'found'; hotel: HotelOffer }
  | { status: 'no-hotels'; message: string }
) & {
  /** Suppliers that failed or took too long, so were left out. */
  unavailableSuppliers: SupplierId[];
};

/** Failure type of a search in which no supplier answered. */
export const ALL_SUPPLIERS_FAILED = 'AllSuppliersFailed';
