import type { RecordSource } from "relay-runtime";

/** A Relay store's records as plain JSON, as `readRecords` returns them. */
export type StoreRecords = NonNullable<
  Parameters<typeof RecordSource.create>[0]
>;
