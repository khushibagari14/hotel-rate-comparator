import { describe, expect, it } from 'vitest';
import { selectCheapest } from '../src/temporal/select-cheapest';
import type { HotelOffer } from '../src/temporal/types';

function offer(supplier: 'A' | 'B', price: number): HotelOffer {
  return { hotelId: `${supplier}-${price}`, name: 'Hotel', price, supplier };
}

describe('selectCheapest', () => {
  it('picks Supplier A when it is cheaper', () => {
    expect(selectCheapest([offer('A', 100), offer('B', 120)])).toEqual(offer('A', 100));
  });

  it('picks Supplier B when it is cheaper', () => {
    expect(selectCheapest([offer('A', 120), offer('B', 100)])).toEqual(offer('B', 100));
  });

  it('picks the first offer on a tie', () => {
    expect(selectCheapest([offer('A', 100), offer('B', 100)])).toEqual(offer('A', 100));
  });

  it('looks at every hotel, not just the first one from each supplier', () => {
    const offers = [offer('A', 300), offer('A', 90), offer('B', 200), offer('B', 95)];
    expect(selectCheapest(offers)).toEqual(offer('A', 90));
  });

  it('returns nothing when there are no offers', () => {
    expect(selectCheapest([])).toBeUndefined();
  });
});
