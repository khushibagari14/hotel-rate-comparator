import { randomUUID } from 'node:crypto';
import { Context } from '@temporalio/activity';
import { WorkflowFailedError } from '@temporalio/client';
import { ApplicationFailure, CancelledFailure } from '@temporalio/common';
import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { SupplierHotel, SupplierId } from '../src/suppliers/data';
import { ALL_SUPPLIERS_FAILED, type SupplierRequest } from '../src/temporal/types';
import type { searchHotels } from '../src/temporal/workflows';
import { workflowsPath } from './helpers';

type Supplier = () => Promise<SupplierHotel[]>;

const taskQueue = 'workflow-tests';
const input = { city: 'Delhi', checkIn: '2027-01-10', checkOut: '2027-01-12' };

let env: TestWorkflowEnvironment;
let worker: Worker;
let running: Promise<void>;
let suppliers: Record<SupplierId, Supplier>;

beforeAll(async () => {
  env = await TestWorkflowEnvironment.createLocal();
  worker = await Worker.create({
    connection: env.nativeConnection,
    taskQueue,
    workflowsPath,
    activities: {
      fetchSupplierHotels: ({ supplier }: SupplierRequest) => suppliers[supplier](),
    },
  });
  running = worker.run();
});

afterAll(async () => {
  worker?.shutdown();
  await running;
  await env?.teardown();
});

const hotel = (hotelId: string, price: number): SupplierHotel => ({ hotelId, name: hotelId, price });
const returns = (...hotels: SupplierHotel[]) => vi.fn<Supplier>(async () => hotels);
const fails = () =>
  vi.fn<Supplier>(async () => {
    throw ApplicationFailure.retryable('Supplier is down');
  });

/** Never answers, and calls `onCancelled` when Temporal cancels it. */
const hangs = (onCancelled: () => void) =>
  vi.fn<Supplier>(async () => {
    const context = Context.current();
    const heartbeats = setInterval(() => context.heartbeat(), 200);
    try {
      return await context.cancelled;
    } catch (error) {
      onCancelled();
      throw error;
    } finally {
      clearInterval(heartbeats);
    }
  });

function start(a: Supplier, b: Supplier) {
  suppliers = { A: a, B: b };
  return env.client.workflow.start<typeof searchHotels>('searchHotels', {
    taskQueue,
    workflowId: randomUUID(),
    args: [input],
  });
}

const search = async (a: Supplier, b: Supplier) => (await start(a, b)).result();

describe('basic scenarios', () => {
  it("1. Supplier A cheaper: returns A's result", async () => {
    expect(await search(returns(hotel('a', 100)), returns(hotel('b', 120)))).toEqual({
      status: 'found',
      hotel: { ...hotel('a', 100), supplier: 'A' },
      unavailableSuppliers: [],
    });
  });

  it("2. Supplier B cheaper: returns B's result", async () => {
    expect(await search(returns(hotel('a', 120)), returns(hotel('b', 100)))).toEqual({
      status: 'found',
      hotel: { ...hotel('b', 100), supplier: 'B' },
      unavailableSuppliers: [],
    });
  });

  it('3. Both return the same rate: picks Supplier A', async () => {
    expect(await search(returns(hotel('a', 100)), returns(hotel('b', 100)))).toMatchObject({
      status: 'found',
      hotel: { supplier: 'A' },
    });
  });

  it("4. Supplier A fails, B succeeds: returns B's result", async () => {
    const a = fails();
    expect(await search(a, returns(hotel('b', 100)))).toEqual({
      status: 'found',
      hotel: { ...hotel('b', 100), supplier: 'B' },
      unavailableSuppliers: ['A'],
    });
    expect(a).toHaveBeenCalledTimes(3);
  });

  it('5. Both fail: returns an error', async () => {
    const error = await search(fails(), fails()).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(WorkflowFailedError);
    expect((error as WorkflowFailedError).cause).toMatchObject({ type: ALL_SUPPLIERS_FAILED });
  });

  it('6. One returns empty: uses the available result', async () => {
    expect(await search(returns(), returns(hotel('b', 100)))).toEqual({
      status: 'found',
      hotel: { ...hotel('b', 100), supplier: 'B' },
      unavailableSuppliers: [],
    });
  });

  it('7. Both return empty: returns "No hotels found"', async () => {
    expect(await search(returns(), returns())).toEqual({
      status: 'no-hotels',
      message: 'No hotels found',
      unavailableSuppliers: [],
    });
  });
});

describe('advanced scenarios', () => {
  it('8. One supplier takes over 5s: cancels it and uses the other result', async () => {
    const onCancelled = vi.fn();
    const startedAt = Date.now();
    expect(await search(hangs(onCancelled), returns(hotel('b', 100)))).toEqual({
      status: 'found',
      hotel: { ...hotel('b', 100), supplier: 'B' },
      unavailableSuppliers: ['A'],
    });
    const seconds = (Date.now() - startedAt) / 1_000;
    expect(seconds).toBeGreaterThan(4.5);
    expect(seconds).toBeLessThan(8);
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalledOnce(), 5_000);
  });

  it('9. Supplier A fails twice before success: still succeeds', async () => {
    const a = returns(hotel('a', 100));
    const down = async () => {
      throw ApplicationFailure.retryable('Supplier is down');
    };
    a.mockImplementationOnce(down).mockImplementationOnce(down);
    expect(await search(a, returns(hotel('b', 120)))).toEqual({
      status: 'found',
      hotel: { ...hotel('a', 100), supplier: 'A' },
      unavailableSuppliers: [],
    });
    expect(a).toHaveBeenCalledTimes(3);
  });

  it('10. User cancels mid-way: stops the workflow and both supplier calls', async () => {
    const onCancelled = vi.fn();
    const a = hangs(onCancelled);
    const b = hangs(onCancelled);
    const handle = await start(a, b);
    // Both calls being open at once also shows that they run in parallel.
    await vi.waitFor(() => {
      expect(a).toHaveBeenCalledOnce();
      expect(b).toHaveBeenCalledOnce();
    }, 5_000);

    await handle.cancel();

    const error = await handle.result().catch((reason: unknown) => reason);
    expect((error as WorkflowFailedError).cause).toBeInstanceOf(CancelledFailure);
    expect((await handle.describe()).status.name).toBe('CANCELLED');
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalledTimes(2), 5_000);
  });
});

describe('choices the assessment leaves open', () => {
  it('returns "No hotels found" when one supplier fails and the other is empty', async () => {
    expect(await search(fails(), returns())).toEqual({
      status: 'no-hotels',
      message: 'No hotels found',
      unavailableSuppliers: ['A'],
    });
  });
});
