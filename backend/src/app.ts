import express, { type Express } from 'express';
import { supplierRouter } from './suppliers/router';

export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use(supplierRouter);

  return app;
}
