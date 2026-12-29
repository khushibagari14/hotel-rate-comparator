import { NativeConnection, Worker } from '@temporalio/worker';
import { config } from '../config';
import * as activities from './activities';

async function main(): Promise<void> {
  const connection = await NativeConnection.connect({ address: config.temporalAddress });
  try {
    const worker = await Worker.create({
      connection,
      namespace: config.temporalNamespace,
      taskQueue: config.taskQueue,
      workflowsPath: require.resolve('./workflows'),
      activities,
    });
    console.log(`Worker listening on task queue "${config.taskQueue}"`);
    await worker.run();
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error('Worker failed:', error);
  process.exit(1);
});
