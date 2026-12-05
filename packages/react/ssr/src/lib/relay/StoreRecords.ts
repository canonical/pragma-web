import type { RecordSource } from "relay-runtime";

/**
 * A Relay store's records as plain JSON: what `readRecords` takes on the
 * server and `createEnvironment` starts from in the browser.
 */
export type StoreRecords = NonNullable<
  Parameters<typeof RecordSource.create>[0]
>;
