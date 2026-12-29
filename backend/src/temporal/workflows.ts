import {
  ApplicationFailure,
  CancellationScope,
  CancelledFailure,
  log,
  proxyActivities,
} from '@temporalio/workflow';
import type { SupplierId } from '../suppliers/data';
import type * as activities from './activities';
import { selectCheapest } from './select-cheapest';
import {
  ALL_SUPPLIERS_FAILED,
  type HotelOffer,
  type HotelSearchInput,
  type HotelSearchResult,
} from './types';

/** Supplier A comes first, which makes it win ties. */
const SUPPLIERS: readonly SupplierId[] = ['A', 'B'];

/** Total time a supplier gets, including retries. */
const SUPPLIER_TIME_LIMIT = '5 seconds';

const { fetchSupplierHotels } = proxyActivities<typeof activities>({
  // Only a safety net: SUPPLIER_TIME_LIMIT cancels the activity first.
  startToCloseTimeout: '10 seconds',
  heartbeatTimeout: '2 seconds',
  retry: { initialInterval: '200 milliseconds', backoffCoefficient: 2, maximumAttempts: 3 },
});

async function fetchOffers(supplier: SupplierId, input: HotelSearchInput): Promise<HotelOffer[]> {
  const { city, checkIn, checkOut, behaviors } = input;
  const hotels = await CancellationScope.withTimeout(SUPPLIER_TIME_LIMIT, () =>
    fetchSupplierHotels({ supplier, city, checkIn, checkOut, behavior: behaviors?.[supplier] }),
  );
  return hotels.map((hotel) => ({ ...hotel, supplier }));
}

/** Asks both suppliers in parallel and returns the cheapest hotel. */
export async function searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
  const results = await Promise.allSettled(
    SUPPLIERS.map((supplier) => fetchOffers(supplier, input)),
  );

  // allSettled also swallows a cancellation of the whole search, so pass it on.
  if (CancellationScope.current().consideredCancelled) {
    throw new CancelledFailure('Hotel search cancelled');
  }

  const offers: HotelOffer[] = [];
  const unavailableSuppliers: SupplierId[] = [];
  results.forEach((result, index) => {
    const supplier = SUPPLIERS[index]!;
    if (result.status === 'fulfilled') {
      offers.push(...result.value);
    } else {
      unavailableSuppliers.push(supplier);
      log.warn('Supplier left out of the search', { supplier, reason: String(result.reason) });
    }
  });

  if (unavailableSuppliers.length === SUPPLIERS.length) {
    throw ApplicationFailure.nonRetryable(
      'No supplier could be reached. Please try again.',
      ALL_SUPPLIERS_FAILED,
    );
  }

  const hotel = selectCheapest(offers);
  return hotel
    ? { status: 'found', hotel, unavailableSuppliers }
    : { status: 'no-hotels', message: 'No hotels found', unavailableSuppliers };
}
