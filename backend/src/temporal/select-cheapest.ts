import type { HotelOffer } from './types';

/** Returns the lowest price. On a tie the earliest offer wins, so list Supplier A first. */
export function selectCheapest(offers: readonly HotelOffer[]): HotelOffer | undefined {
  let cheapest: HotelOffer | undefined;
  for (const offer of offers) {
    if (!cheapest || offer.price < cheapest.price) cheapest = offer;
  }
  return cheapest;
}
