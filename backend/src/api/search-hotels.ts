import { randomUUID } from 'node:crypto';
import { WorkflowFailedError, type Client, type WorkflowHandle } from '@temporalio/client';
import { ApplicationFailure, CancelledFailure, TimeoutFailure } from '@temporalio/common';
import { Router } from 'express';
import { config } from '../config';
import { ALL_SUPPLIERS_FAILED } from '../temporal/types';
import type { searchHotels } from '../temporal/workflows';
import { validateSearch } from './validate-search';

/** Suppliers get 5 seconds, so a search this slow means that no worker is running. */
const SEARCH_TIMEOUT = '15 seconds';
const TEMPORAL_START_TIMEOUT_MS = 5_000;

function toErrorResponse(error: unknown): { status: number; error: string } {
  if (error instanceof WorkflowFailedError) {
    const { cause } = error;
    if (cause instanceof ApplicationFailure && cause.type === ALL_SUPPLIERS_FAILED) {
      return { status: 502, error: cause.message };
    }
    if (cause instanceof TimeoutFailure) {
      return { status: 504, error: 'The search took too long. Please try again.' };
    }
    if (cause instanceof CancelledFailure) {
      return { status: 409, error: 'The search was cancelled.' };
    }
  }
  return { status: 500, error: 'Something went wrong. Please try again.' };
}

export function searchHotelsRouter(client: Client): Router {
  const router = Router();

  router.post('/api/search-hotels', async (req, res) => {
    const validation = validateSearch(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    // A caller that disconnects before the answer has cancelled the search.
    let handle: WorkflowHandle<typeof searchHotels> | undefined;
    let disconnected = false;
    const cancelSearch = () => {
      handle?.cancel().catch((error: unknown) => console.error('Could not cancel search:', error));
    };
    res.once('close', () => {
      if (res.writableFinished) return;
      disconnected = true;
      cancelSearch();
    });

    try {
      handle = await client.connection.withDeadline(Date.now() + TEMPORAL_START_TIMEOUT_MS, () =>
        client.workflow.start<typeof searchHotels>('searchHotels', {
          workflowId: `hotel-search-${randomUUID()}`,
          taskQueue: config.taskQueue,
          args: [validation.input],
          workflowExecutionTimeout: SEARCH_TIMEOUT,
        }),
      );
    } catch (error) {
      console.error('Could not start search:', error);
      res.status(503).json({ error: 'The search service is unavailable. Please try again.' });
      return;
    }
    // The caller may have left while the workflow was starting.
    if (disconnected) cancelSearch();

    try {
      res.json(await handle.result());
    } catch (error) {
      if (disconnected) return;
      const response = toErrorResponse(error);
      if (response.status === 500) console.error('Search failed:', error);
      res.status(response.status).json({ error: response.error });
    }
  });

  return router;
}
