import { describe, expect, it } from 'vitest';
import { validateSearch } from '../src/api/validate-search';

const now = new Date(2027, 0, 10, 12);
const valid = { city: 'Delhi', checkIn: '2027-01-10', checkOut: '2027-01-12' };

describe('validateSearch', () => {
  it('accepts a valid search and trims the city', () => {
    expect(validateSearch({ ...valid, city: '  Delhi ' }, now)).toEqual({ ok: true, input: valid });
  });

  it('accepts supplier behaviors', () => {
    const search = { ...valid, behaviors: { A: 'error' } };
    expect(validateSearch(search, now)).toEqual({ ok: true, input: search });
  });

  it.each([
    ['a missing body', undefined, 'Enter a city.'],
    ['a blank city', { ...valid, city: '  ' }, 'Enter a city.'],
    ['a very long city', { ...valid, city: 'x'.repeat(101) }, 'City must be 100 characters or fewer.'],
    ['a missing check-in', { ...valid, checkIn: '' }, 'Enter a valid check-in date.'],
    ['a date that does not exist', { ...valid, checkOut: '2027-02-30' }, 'Enter a valid check-out date.'],
    ['a past check-in', { ...valid, checkIn: '2027-01-09' }, 'Check-in date cannot be in the past.'],
    [
      'a check-out on the check-in day',
      { ...valid, checkOut: '2027-01-10' },
      'Check-out date must be after the check-in date.',
    ],
    [
      'an unknown behavior',
      { ...valid, behaviors: { A: 'explode' } },
      'behaviors may set A and B to one of: normal, delay, timeout, empty, error.',
    ],
  ])('rejects %s', (_name, body, error) => {
    expect(validateSearch(body, now)).toEqual({ ok: false, error });
  });
});
