import type { SupplierId } from '../suppliers/data';
import { supplierBehaviors, type SupplierBehavior } from '../suppliers/router';
import type { HotelSearchInput } from '../temporal/types';

const MAX_CITY_LENGTH = 100;
const SUPPLIER_IDS: readonly SupplierId[] = ['A', 'B'];

export type ValidationResult =
  | { ok: true; input: HotelSearchInput }
  | { ok: false; error: string };

/** Accepts real calendar dates as YYYY-MM-DD, so not 2027-02-30. */
function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function isBehaviors(value: unknown): value is Partial<Record<SupplierId, SupplierBehavior>> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([supplier, behavior]) =>
        SUPPLIER_IDS.includes(supplier as SupplierId) && supplierBehaviors.includes(behavior),
    )
  );
}

export function validateSearch(body: unknown, now: Date = new Date()): ValidationResult {
  const { city, checkIn, checkOut, behaviors } = (body ?? {}) as Record<string, unknown>;
  const invalid = (error: string): ValidationResult => ({ ok: false, error });

  if (typeof city !== 'string' || !city.trim()) return invalid('Enter a city.');
  if (city.trim().length > MAX_CITY_LENGTH) {
    return invalid(`City must be ${MAX_CITY_LENGTH} characters or fewer.`);
  }
  if (!isIsoDate(checkIn)) return invalid('Enter a valid check-in date.');
  if (!isIsoDate(checkOut)) return invalid('Enter a valid check-out date.');
  // ISO dates sort in calendar order, so comparing the strings is enough.
  if (checkIn < toIsoDate(now)) return invalid('Check-in date cannot be in the past.');
  if (checkOut <= checkIn) return invalid('Check-out date must be after the check-in date.');
  if (behaviors !== undefined && !isBehaviors(behaviors)) {
    return invalid(`behaviors may set A and B to one of: ${supplierBehaviors.join(', ')}.`);
  }

  return { ok: true, input: { city: city.trim(), checkIn, checkOut, ...(behaviors && { behaviors }) } };
}
