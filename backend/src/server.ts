import { Client, Connection } from '@temporalio/client';
import { createApp } from './app';
import { config } from './config';

// Lazy, so the backend can start before Temporal does.
const connection = Connection.lazy({ address: config.temporalAddress });
const client = new Client({ connection, namespace: config.temporalNamespace });

createApp(client).listen(config.port, (error?: Error) => {
  if (error) {
    console.error('Backend failed to start:', error.message);
    process.exit(1);
  }
  console.log(`Backend listening on http://localhost:${config.port}`);
});
