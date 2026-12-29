import { cancellationSignal, heartbeat } from '@temporalio/activity';
import { ApplicationFailure } from '@temporalio/common';
import { config } from '../config';
import type { SupplierHotel } from '../suppliers/data';
import type { SupplierRequest } from './types';

const HEARTBEAT_INTERVAL_MS = 500;

function isHotelList(value: unknown): value is SupplierHotel[] {
  return (
    Array.isArray(value) &&
    value.every(
      (hotel) =>
        typeof hotel?.hotelId === 'string' &&
        typeof hotel.name === 'string' &&
        Number.isFinite(hotel.price),
    )
  );
}

/** Asks one supplier for its hotels. Temporal retries it when it throws. */
export async function fetchSupplierHotels(request: SupplierRequest): Promise<SupplierHotel[]> {
  const { supplier, city, checkIn, checkOut, behavior } = request;
  const url = new URL(`/supplier${supplier}/hotels`, config.supplierBaseUrl);
  url.search = new URLSearchParams({
    city,
    checkIn,
    checkOut,
    ...(behavior && { behavior }),
  }).toString();

  // An activity only learns that it was cancelled through its heartbeats.
  const heartbeats = setInterval(() => heartbeat(), HEARTBEAT_INTERVAL_MS);
  try {
    const response = await fetch(url, { signal: cancellationSignal() });
    if (!response.ok) {
      const message = `Supplier ${supplier} returned HTTP ${response.status}`;
      // A rejected request will be rejected again, so only retry server errors.
      if (response.status < 500) throw ApplicationFailure.nonRetryable(message, 'SupplierRejected');
      throw ApplicationFailure.retryable(message, 'SupplierError');
    }

    const hotels: unknown = await response.json();
    if (!isHotelList(hotels)) {
      throw ApplicationFailure.nonRetryable(
        `Supplier ${supplier} returned an unexpected response`,
        'SupplierInvalidResponse',
      );
    }
    return hotels;
  } finally {
    clearInterval(heartbeats);
  }
}
