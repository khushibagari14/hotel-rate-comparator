const port = Number(process.env.PORT ?? 3001);

export const config = {
  port,
  supplierBaseUrl: process.env.SUPPLIER_BASE_URL ?? `http://localhost:${port}`,
  temporalAddress: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',
  temporalNamespace: process.env.TEMPORAL_NAMESPACE ?? 'default',
  taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? 'hotel-search',
};
