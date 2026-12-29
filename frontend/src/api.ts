export type SupplierId = 'A' | 'B';

export const supplierBehaviors = ['normal', 'delay', 'timeout', 'empty', 'error'] as const;
export type SupplierBehavior = (typeof supplierBehaviors)[number];

export interface SearchRequest {
  city: string;
  checkIn: string;
  checkOut: string;
  behaviors: Record<SupplierId, SupplierBehavior>;
}

export interface Hotel {
  hotelId: string;
  name: string;
  price: number;
  supplier: SupplierId;
}

export type SearchResult = (
  | { status: 'found'; hotel: Hotel }
  | { status: 'no-hotels'; message: string }
) & { unavailableSuppliers: SupplierId[] };

const UNREACHABLE = 'Could not reach the server. Please try again.';

/** Aborting the signal cancels the search on the backend too. */
export async function searchHotels(
  request: SearchRequest,
  signal: AbortSignal,
): Promise<SearchResult> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch('/api/search-hotels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
    body = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(UNREACHABLE);
  }

  if (!response.ok) {
    const message = (body as { error?: unknown } | null)?.error;
    throw new Error(typeof message === 'string' ? message : UNREACHABLE);
  }
  return body as SearchResult;
}
