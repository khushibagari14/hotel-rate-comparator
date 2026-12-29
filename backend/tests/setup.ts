import { DefaultLogger, Runtime } from '@temporalio/worker';

// Suppliers fail on purpose in these tests, so hide the warnings that causes.
Runtime.install({ logger: new DefaultLogger('ERROR') });
