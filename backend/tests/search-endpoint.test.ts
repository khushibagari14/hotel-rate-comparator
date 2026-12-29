import type { Server } from 'node:http';
import { Client, Connection, type WorkflowHandle } from '@temporalio/client';
import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { config } from '../src/config';
import * as activities from '../src/temporal/activities';
import { close, listen, workflowsPath } from './helpers';

// These tests use the real endpoint, workflow, activities and mock suppliers together.
const search = { city: 'Delhi', checkIn: '2099-01-10', checkOut: '2099-01-12' };

let env: TestWorkflowEnvironment;
let worker: Worker;
let running: Promise<void>;
let server: Server;
let url: string;

function post(body: unknown, init?: RequestInit, baseUrl = url) {
  return fetch(`${baseUrl}/api/search-hotels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });
}

beforeAll(async () => {
  env = await TestWorkflowEnvironment.createLocal();
  ({ server, url } = await listen(createApp(env.client)));
  config.supplierBaseUrl = url;
  worker = await Worker.create({
    connection: env.nativeConnection,
    taskQueue: config.taskQueue,
    workflowsPath,
    activities,
  });
  running = worker.run();
});

afterAll(async () => {
  await close(server);
  worker?.shutdown();
  await running;
  await env?.teardown();
});

describe('POST /api/search-hotels', () => {
  it.each([
    ['Delhi', 'A', 4200],
    ['Mumbai', 'B', 6500],
    ['Goa', 'A', 5000],
  ])('returns the cheapest hotel in %s', async (city, supplier, price) => {
    const response = await post({ ...search, city });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: 'found',
      hotel: { name: expect.any(String), supplier, price },
      unavailableSuppliers: [],
    });
  });

  it('says when there are no hotels', async () => {
    const response = await post({ ...search, city: 'Paris' });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'no-hotels', message: 'No hotels found' });
  });

  it('leaves out a supplier that is too slow', async () => {
    const response = await post({ ...search, behaviors: { A: 'timeout' } });
    expect(await response.json()).toMatchObject({
      hotel: { supplier: 'B', price: 4750 },
      unavailableSuppliers: ['A'],
    });
  });

  it('returns 502 when both suppliers fail', async () => {
    const response = await post({ ...search, behaviors: { A: 'error', B: 'error' } });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: 'No supplier could be reached. Please try again.',
    });
  });

  it('returns 400 for invalid input', async () => {
    const response = await post({ ...search, city: '' });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Enter a city.' });
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await post('{oops');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid request.' });
  });

  it('cancels the workflow when the caller disconnects', async () => {
    const start = vi.spyOn(env.client.workflow, 'start');
    try {
      const controller = new AbortController();
      const response = post(
        { ...search, behaviors: { A: 'timeout', B: 'timeout' } },
        { signal: controller.signal },
      );
      const aborted = expect(response).rejects.toThrow(/abort/i);
      await vi.waitFor(() => expect(start).toHaveBeenCalledOnce(), 5_000);
      const handle = (await start.mock.results[0]!.value) as WorkflowHandle;

      controller.abort();

      await aborted;
      await vi.waitFor(
        async () => expect((await handle.describe()).status.name).toBe('CANCELLED'),
        4_000,
      );
    } finally {
      start.mockRestore();
    }
  });

  it('returns 503 when Temporal cannot be reached', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Nothing listens on port 1.
    const connection = Connection.lazy({ address: 'localhost:1' });
    const offline = await listen(createApp(new Client({ connection })));
    try {
      const response = await post(search, undefined, offline.url);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        error: 'The search service is unavailable. Please try again.',
      });
    } finally {
      await close(offline.server);
      await connection.close();
      logged.mockRestore();
    }
  });
});
