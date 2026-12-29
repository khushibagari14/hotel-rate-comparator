import { Router, type Request, type Response } from 'express';
import { supplierHotels, type SupplierId } from './data';

export const supplierBehaviors = ['normal', 'delay', 'timeout', 'empty', 'error'] as const;
export type SupplierBehavior = (typeof supplierBehaviors)[number];

/** Slow, but still within the 5 seconds a search allows a supplier. */
const DELAY_MS = 2_000;
/** Far longer than any caller should wait. */
const TIMEOUT_MS = 30_000;

function isBehavior(value: unknown): value is SupplierBehavior {
  return supplierBehaviors.includes(value as SupplierBehavior);
}

/** The `behavior` query parameter wins over the supplier's environment variable. */
function requestedBehavior(supplier: SupplierId, req: Request): unknown {
  return req.query.behavior ?? (process.env[`SUPPLIER_${supplier}_BEHAVIOR`] || 'normal');
}

/** Waits, and resolves to false if the caller disconnects first. */
function waitWhileConnected(res: Response, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const onClose = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      res.off('close', onClose);
      resolve(true);
    }, ms);
    res.once('close', onClose);
  });
}

function hotelsHandler(supplier: SupplierId) {
  return async (req: Request, res: Response): Promise<void> => {
    const city = typeof req.query.city === 'string' ? req.query.city.trim().toLowerCase() : '';
    if (!city) {
      res.status(400).json({ error: 'city is required' });
      return;
    }

    const behavior = requestedBehavior(supplier, req);
    if (!isBehavior(behavior)) {
      res.status(400).json({ error: `behavior must be one of: ${supplierBehaviors.join(', ')}` });
      return;
    }

    if (behavior === 'error') {
      res.status(500).json({ error: `Supplier ${supplier} is unavailable` });
      return;
    }
    if (behavior === 'empty') {
      res.json([]);
      return;
    }
    if (behavior === 'delay' || behavior === 'timeout') {
      const connected = await waitWhileConnected(res, behavior === 'delay' ? DELAY_MS : TIMEOUT_MS);
      if (!connected) return;
    }

    res.json(supplierHotels[supplier].get(city) ?? []);
  };
}

export const supplierRouter = Router();
supplierRouter.get('/supplierA/hotels', hotelsHandler('A'));
supplierRouter.get('/supplierB/hotels', hotelsHandler('B'));
