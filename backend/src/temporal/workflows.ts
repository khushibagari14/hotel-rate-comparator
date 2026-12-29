import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities';

const { ping } = proxyActivities<typeof activities>({ startToCloseTimeout: '5 seconds' });

/** Temporary workflow that proves the worker setup. Replaced by the hotel search workflow. */
export async function pingWorkflow(): Promise<string> {
  return ping();
}
