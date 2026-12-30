import { runDigest } from '../src/lib/server/digest/digest';

// The project has no Node type definitions
declare const process: { env: Record<string, string | undefined> };

// On the 5th of each month at 00:00 UTC (09:00 in Japan), on the published deploy only. Not on the
// 1st: search figures for the last days of a month arrive a few days late.
// https://docs.netlify.com/build/functions/scheduled-functions/
export const config = { schedule: '0 0 5 * *' };

export default (): Promise<void> => runDigest(process.env);
