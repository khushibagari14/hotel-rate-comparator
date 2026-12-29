import type { Client } from '@temporalio/client';
import express, { type ErrorRequestHandler, type Express } from 'express';
import { searchHotelsRouter } from './api/search-hotels';
import { supplierRouter } from './suppliers/router';

/** Answers with JSON when a request body cannot be read. */
const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error?.status >= 400 && error?.status < 500 ? error.status : 500;
  if (status === 500) console.error('Request failed:', error);
  res.status(status).json({ error: status === 500 ? 'Something went wrong.' : 'Invalid request.' });
};

export function createApp(client: Client): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use(supplierRouter);
  app.use(searchHotelsRouter(client));
  app.use(handleError);

  return app;
}
