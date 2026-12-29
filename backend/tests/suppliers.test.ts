import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supplierRouter } from '../src/suppliers/router';
import { close, listen } from './helpers';

let server: Server;
let url: string;

beforeAll(async () => {
  ({ server, url } = await listen(express().use(supplierRouter)));
});
afterAll(() => close(server));

describe.each(['A', 'B'])('mock Supplier %s', (supplier) => {
  const get = (query: string, init?: RequestInit) =>
    fetch(`${url}/supplier${supplier}/hotels?${query}`, init);

  it('returns hotels with an id, name and price', async () => {
    const response = await get('city=DELHI');
    expect(response.status).toBe(200);
    const hotels = await response.json();
    expect(hotels).toHaveLength(2);
    for (const hotel of hotels as unknown[]) {
      expect(hotel).toEqual({
        hotelId: expect.any(String),
        name: expect.any(String),
        price: expect.any(Number),
      });
    }
  });

  it('returns an empty list for an unknown city', async () => {
    expect(await (await get('city=Paris')).json()).toEqual([]);
  });

  it('simulates an empty response', async () => {
    expect(await (await get('city=Delhi&behavior=empty')).json()).toEqual([]);
  });

  it('simulates a server error', async () => {
    expect((await get('city=Delhi&behavior=error')).status).toBe(500);
  });

  it('simulates a delay', async () => {
    const start = Date.now();
    const response = await get('city=Delhi&behavior=delay');
    expect(await response.json()).toHaveLength(2);
    expect(Date.now() - start).toBeGreaterThanOrEqual(1_900);
  });

  it('simulates a timeout', async () => {
    const request = get('city=Delhi&behavior=timeout', { signal: AbortSignal.timeout(3_000) });
    await expect(request).rejects.toThrow(/timeout/i);
  });

  it.each(['', 'city=Delhi&behavior=explode'])('rejects the bad request "%s"', async (query) => {
    expect((await get(query)).status).toBe(400);
  });
});
